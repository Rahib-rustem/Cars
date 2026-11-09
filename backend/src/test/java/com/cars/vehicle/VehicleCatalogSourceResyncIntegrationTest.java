package com.cars.vehicle;

import com.fasterxml.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.doReturn;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.spy;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;

/**
 * The startup JSON → DB catalog resync against real Postgres, on a tiny fixture make of its own
 * (legacy ids 990xxx, never used by the real catalog) — every rule of scripts/resync-catalog-db.py:
 * insert, correct, never overwrite an admin edit, never re-insert an admin delete, K2, moving a
 * modification, a dry run that writes nothing, and the once-per-JSON-version startup gate.
 */
@SpringBootTest
class VehicleCatalogSourceResyncIntegrationTest {

    private static final String MAKE = "990001";
    private static final String MODEL = "990010";

    @Autowired private JdbcTemplate jdbc;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private PlatformTransactionManager transactionManager;

    private VehicleCatalogSourceResync resync;

    @BeforeEach
    void setUp() {
        cleanup();
        resync = new VehicleCatalogSourceResync(jdbc, objectMapper);
        jdbc.update("INSERT INTO vehicle_makes (legacy_source_id, name) VALUES (?, 'Fixture Make')", MAKE);
        jdbc.update("INSERT INTO vehicle_categories (legacy_source_id, name) VALUES ('990100', 'Fixture Sedan')");
        jdbc.update("INSERT INTO vehicle_reference_options (legacy_source_id, option_type, name) "
                + "VALUES ('990200', 'FUEL_TYPE', 'Fixture Benzin')");
    }

    @AfterEach
    void cleanup() {
        jdbc.update("DELETE FROM vehicle_makes WHERE legacy_source_id = ?", MAKE);  // cascades models → generations → mods
        jdbc.update("DELETE FROM vehicle_catalog_deletions WHERE legacy_source_id LIKE '990%'");
        jdbc.update("DELETE FROM vehicle_categories WHERE legacy_source_id = '990100'");
        jdbc.update("DELETE FROM vehicle_reference_options WHERE legacy_source_id = '990200'");
        jdbc.update("DELETE FROM vehicle_catalog_source_syncs WHERE report LIKE '%Fixture%'");
    }

    // ── fixture JSON ──────────────────────────────────────────────────────────────────────────

    private static String mod(String id, String hp) {
        return """
                {"id": "%s", "optionName": "1.6 MT", "generationName": "I", "categoryId": "990100",
                 "categoryName": "Sedan", "fuelTypeId": "990200", "fuelTypeName": "Benzin",
                 "engineCapacityLiters": 1.6, "engineVolumeCc": 1591, "powerHp": %s, "seats": 5,
                 "offeredYears": [2008, 2009]}""".formatted(id, hp);
    }

    private static String gen(String id, String name, String years, int from, int to, String... mods) {
        return """
                {"id": "%s", "name": "%s", "yearsLabel": "%s", "yearFrom": %d, "yearTo": %d,
                 "offeredYears": [%d], "nameByCategory": {"990100": "%s"},
                 "categories": [{"id": "990100", "name": "Sedan", "modifications": [%s]}]}"""
                .formatted(id, name, years, from, to, from, name, String.join(",", mods));
    }

    private VehicleCatalogSourceResync.Sources sources(String modelName, String... gens) {
        String catalog = """
                {"makes": [{"id": "%s", "name": "Fixture Make", "models": [{"id": "%s", "name": "%s"}]}]}"""
                .formatted(MAKE, MODEL, modelName);
        String shard = """
                {"makeId": "%s", "makeName": "Fixture Make", "models": [{"modelId": "%s", "modelName": "%s",
                 "generations": [%s]}]}""".formatted(MAKE, MODEL, modelName, String.join(",", gens));
        TreeMap<Integer, byte[]> shards = new TreeMap<>();
        shards.put(Integer.parseInt(MAKE), shard.getBytes(StandardCharsets.UTF_8));
        return new VehicleCatalogSourceResync.Sources(catalog.getBytes(StandardCharsets.UTF_8), shards);
    }

    private VehicleCatalogSourceResync.Result apply(VehicleCatalogSourceResync.Sources s) {
        return new TransactionTemplate(transactionManager).execute(tx -> {
            try {
                return resync.run(s, true);
            } catch (java.io.IOException e) {
                throw new java.io.UncheckedIOException(e);
            }
        });
    }

    private VehicleCatalogSourceResync.Sources base() {
        return sources("Fixture Model", gen("32", "I", "2008 – 2013", 2008, 2013, mod("990301", "124"), mod("990302", "140")));
    }

    private Map<String, Object> genRow(String name) {
        return jdbc.queryForMap("SELECT g.* FROM vehicle_generations g JOIN vehicle_models m ON m.id = g.model_id "
                + "WHERE m.legacy_source_id = ? AND g.name = ?", MODEL, name);
    }

    private Map<String, Object> modRow(String id) {
        return jdbc.queryForMap("SELECT * FROM vehicle_modifications WHERE legacy_source_id = ?", id);
    }

    // ── rules ─────────────────────────────────────────────────────────────────────────────────

    @Test
    void insertsMissingModelGenerationAndModifications_thenSecondRunWritesNothing() {
        var first = apply(base());
        assertEquals(1, first.counts().get("model+"));
        assertEquals(1, first.counts().get("gen+"));
        assertEquals(2, first.counts().get("mod+"));
        var g = genRow("I");
        assertEquals("2008 – 2013", g.get("years_label"));
        assertNotNull(g.get("source_synced_at"));
        assertEquals("[2008]", String.valueOf(g.get("offered_years")).replace(" ", ""));
        var m = modRow("990302");
        assertEquals(140, m.get("power_hp"));
        assertEquals(g.get("id"), m.get("generation_id"));
        assertNotNull(m.get("category_id"));
        assertNotNull(m.get("fuel_type_option_id"));

        var second = apply(base());
        assertEquals(0, second.writes(), second.report());
    }

    @Test
    void correctsDifferingFields_fromTheJson() {
        apply(base());
        var r = apply(sources("Fixture Model 2",
                gen("32", "I", "2008 – 2012", 2008, 2012, mod("990301", "124"), mod("990302", "150"))));
        assertEquals(1, r.counts().get("model~"));
        assertEquals(1, r.counts().get("gen~"));
        assertEquals(1, r.counts().get("mod~"));
        assertEquals("Fixture Model 2", jdbc.queryForObject(
                "SELECT name FROM vehicle_models WHERE legacy_source_id = ?", String.class, MODEL));
        assertEquals(2012, genRow("I").get("year_to"));
        assertEquals(150, modRow("990302").get("power_hp"));
        assertTrue(r.report().contains("at gücü '140' → '150'"), r.report());
    }

    @Test
    void adminEditedRow_isNeverOverwritten() {
        apply(base());
        jdbc.update("UPDATE vehicle_modifications SET power_hp = 999, updated_at = source_synced_at + interval '1 hour' "
                + "WHERE legacy_source_id = '990302'");
        var r = apply(sources("Fixture Model",
                gen("32", "I", "2008 – 2013", 2008, 2013, mod("990301", "124"), mod("990302", "150"))));
        assertEquals(1, r.counts().get("edited"));
        assertEquals(0, r.counts().get("mod~"));
        assertEquals(999, modRow("990302").get("power_hp"));
    }

    @Test
    void adminDeletedModification_notYetExported_isNotReinserted() {
        jdbc.update("INSERT INTO vehicle_catalog_deletions (entity, legacy_source_id) VALUES ('MODIFICATION', '990302')");
        var r = apply(base());
        assertEquals(1, r.counts().get("mod+"));
        assertEquals(0, jdbc.queryForObject(
                "SELECT count(*) FROM vehicle_modifications WHERE legacy_source_id = '990302'", Integer.class));
    }

    @Test
    void k2_secondGenerationWithTheSameSourceId_getsItsOwnPublicId() {
        var r = apply(sources("Fixture Model",
                gen("32", "I", "2008 – 2013", 2008, 2013, mod("990301", "124")),
                gen("32", "I (China)", "2017 – 2022", 2017, 2022, mod("990303", "128"))));
        assertEquals(1, r.counts().get("k2"));
        assertEquals(2, r.counts().get("gen+"));
        assertNull(genRow("I").get("public_id"));
        assertEquals("32-2017", genRow("I (China)").get("public_id"));
        assertEquals(genRow("I (China)").get("id"), modRow("990303").get("generation_id"));
    }

    @Test
    void modificationMovedToAnotherGeneration_followsTheJson() {
        apply(base());
        var r = apply(sources("Fixture Model",
                gen("32", "I", "2008 – 2013", 2008, 2013, mod("990301", "124")),
                gen("33", "II", "2014 – 2018", 2014, 2018, mod("990302", "140"))));
        assertEquals(1, r.counts().get("gen+"));
        assertEquals(1, r.counts().get("mod~"));
        assertEquals(genRow("II").get("id"), modRow("990302").get("generation_id"));
    }

    @Test
    void dryRun_writesNothing() throws Exception {
        var r = resync.run(base(), false);
        assertEquals(1, r.counts().get("model+"));
        assertEquals(2, r.counts().get("mod+"));
        assertEquals(0, jdbc.queryForObject(
                "SELECT count(*) FROM vehicle_models WHERE legacy_source_id = ?", Integer.class, MODEL));
    }

    // ── startup gate ──────────────────────────────────────────────────────────────────────────

    @Test
    void startup_appliesOncePerJsonVersion_andRefreshesTheCache() throws Exception {
        var spied = spy(resync);
        doReturn(base()).when(spied).loadSources();
        var relay = mock(VehicleCatalogChangeRelay.class);
        var startup = new VehicleCatalogStartupResync(spied, jdbc, transactionManager, relay, objectMapper);
        ReflectionTestUtils.setField(startup, "enabled", true);

        assertEquals(VehicleCatalogStartupResync.Outcome.APPLIED, startup.runOnce());
        assertEquals(VehicleCatalogStartupResync.Outcome.UNCHANGED, startup.runOnce());
        verify(relay, times(1)).publish();
        List<String> reports = jdbc.queryForList(
                "SELECT report FROM vehicle_catalog_source_syncs WHERE fingerprint = ?", String.class,
                spied.fingerprint(base()));
        assertEquals(1, reports.size());
        assertTrue(reports.get(0).contains("➕ model Fixture Model"), reports.get(0));

        doReturn(sources("Fixture Model",
                gen("32", "I", "2008 – 2013", 2008, 2013, mod("990301", "124"), mod("990302", "150"))))
                .when(spied).loadSources();
        assertEquals(VehicleCatalogStartupResync.Outcome.APPLIED, startup.runOnce());
        assertEquals(150, modRow("990302").get("power_hp"));
    }

    @Test
    void startup_failure_rollsBackEverything_andIsRetriedNextStart() throws Exception {
        var spied = spy(resync);
        // A modification pointing at a generation that cannot be inserted (name longer than the column)
        doReturn(sources("Fixture Model", gen("32", "I".repeat(200), "2008 – 2013", 2008, 2013, mod("990301", "124"))))
                .when(spied).loadSources();
        var relay = mock(VehicleCatalogChangeRelay.class);
        var startup = new VehicleCatalogStartupResync(spied, jdbc, transactionManager, relay, objectMapper);

        assertNull(startup.runOnce());
        assertEquals(0, jdbc.queryForObject(
                "SELECT count(*) FROM vehicle_models WHERE legacy_source_id = ?", Integer.class, MODEL));
        verify(relay, never()).publish();

        doReturn(base()).when(spied).loadSources();
        assertEquals(VehicleCatalogStartupResync.Outcome.APPLIED, startup.runOnce());
    }
}
