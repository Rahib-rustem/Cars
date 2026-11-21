package com.cars.vehicle;

import com.cars.vehicle.catalog.VehicleCatalogAdminService;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.ClassPathResource;
import org.springframework.core.io.Resource;
import org.springframework.core.io.support.PathMatchingResourcePatternResolver;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.sql.Timestamp;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.Iterator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.TreeMap;
import java.util.TreeSet;
import java.util.function.BiPredicate;
import java.util.regex.Pattern;

/**
 * Brings the DB-backed vehicle catalog in line with the classpath JSON (models, generations,
 * modifications) — the same rules as scripts/resync-catalog-db.py, now inside the backend so a
 * deployed jar carries its catalog fixes to that environment's DB (2026-11-09: prod kept serving
 * the old catalog after a deploy because only the dev DB had ever been resynced).
 * <ul>
 *   <li>inserts missing models, generations and modifications;</li>
 *   <li>updates differing fields — the JSON is the source-verified truth; a value the JSON empties
 *       (a spec written as null, a jsonb list/map it no longer has) is emptied in the DB too;</li>
 *   <li>deletes a generation or modification only the DB has when the JSON covers its model, it came
 *       from the source (not an admin-added "a…" row), nobody edited it in the admin catalog, no
 *       listing references it and — for a generation — no modification is left under it; every
 *       other DB-only row stays and is listed in the report (before 2026-11-21: never deleted, so
 *       a generation the source renamed or dropped stayed on the site next to its replacement);</li>
 *   <li>never overwrites a row hand-edited in the admin catalog (updated_at later than its last
 *       sync, V104), nor re-inserts a row an admin deleted and the JSON still has (V107);</li>
 *   <li>K2: the source reuses one generation id for two generations of a model — JSON generations
 *       are matched to DB rows per source id (name + years, then name, then in order), a leftover
 *       one gets its own public_id (V105).</li>
 * </ul>
 * {@link #run} only reads unless {@code apply} is set; the caller owns the transaction.
 */
@Component
@RequiredArgsConstructor
public class VehicleCatalogSourceResync {

    /** Bump when the resync rules change, so every environment resyncs once with the new rules. */
    static final String RULES_VERSION = "2";

    private static final String CATALOG_PATH = "data/vehicle-catalog.json";
    private static final String SHARDS_PATTERN = "classpath*:data/vehicle-generations/*.json";
    private static final Pattern SHARD_NAME = Pattern.compile("(\\d+)\\.json");

    private static final List<String> GEN_FIELDS = List.of("name", "years_label", "year_from", "year_to",
            "photo_url", "thumbnail_url", "offered_years", "years_label_by_category", "name_by_category",
            "shared_modifications");
    private static final List<String> MOD_FIELDS = List.of("category_id", "option_name", "generation_name_snapshot",
            "fuel_type_option_id", "gear_option_id", "transmission_option_id", "engine_capacity_liters",
            "engine_volume_cc", "power_hp", "seats", "doors", "photo_url", "thumbnail_url", "seats_options",
            "offered_years");
    private static final Set<String> JSONB_FIELDS =
            Set.of("offered_years", "years_label_by_category", "name_by_category", "seats_options",
                    "shared_modifications");
    /** Specs the JSON writes as an explicit null when the source gives none (an absent key is not a value). */
    private static final Map<String, String> NULLABLE_SPECS = Map.of("engine_capacity_liters", "engineCapacityLiters",
            "engine_volume_cc", "engineVolumeCc", "power_hp", "powerHp", "seats", "seats", "doors", "doors");
    private static final Set<String> PHOTO_FIELDS = Set.of("photo_url", "thumbnail_url");
    private static final Set<String> REF_FIELDS =
            Set.of("category_id", "fuel_type_option_id", "gear_option_id", "transmission_option_id");
    private static final Map<String, String> FIELD_AZ = Map.ofEntries(
            Map.entry("name", "ad"), Map.entry("years_label", "illər"), Map.entry("year_from", "ilk il"),
            Map.entry("year_to", "son il"), Map.entry("photo_url", "şəkil"), Map.entry("thumbnail_url", "kiçik şəkil"),
            Map.entry("category_id", "ban"), Map.entry("option_name", "variant adı"),
            Map.entry("generation_name_snapshot", "nəsil adı (mod)"), Map.entry("fuel_type_option_id", "yanacaq"),
            Map.entry("gear_option_id", "ötürücü"), Map.entry("transmission_option_id", "qutu"),
            Map.entry("engine_capacity_liters", "litr"), Map.entry("engine_volume_cc", "cc"),
            Map.entry("power_hp", "at gücü"), Map.entry("seats", "yer"), Map.entry("doors", "qapı"),
            Map.entry("offered_years", "formada göstərildiyi illər"), Map.entry("seats_options", "yer variantları"),
            Map.entry("years_label_by_category", "bana görə illər"), Map.entry("name_by_category", "bana görə ad"),
            Map.entry("shared_modifications", "bacı nəsillə ortaq modifikasiyalar"));

    /** The jsonb shape of V121's shared_modifications for an entity write (null → none). */
    static List<Map<String, Object>> sharedModificationsColumn(List<VehicleSharedModificationEntry> shared) {
        if (shared == null || shared.isEmpty()) {
            return null;
        }
        List<Map<String, Object>> out = new ArrayList<>();
        for (VehicleSharedModificationEntry e : shared) {
            Map<String, Object> m = new LinkedHashMap<>();
            m.put("id", e.getId());
            m.put("offeredYears", e.getOfferedYears());
            out.add(m);
        }
        return out;
    }

    private final JdbcTemplate jdbc;
    private final ObjectMapper objectMapper;

    /** The classpath JSON this jar ships: the catalog file and each make's generations shard. */
    public record Sources(byte[] catalog, TreeMap<Integer, byte[]> shards) {
    }

    public record Result(Map<String, Integer> counts, String report, int writes) {
    }

    public Sources loadSources() throws IOException {
        byte[] catalog;
        try (InputStream in = new ClassPathResource(CATALOG_PATH).getInputStream()) {
            catalog = in.readAllBytes();
        }
        TreeMap<Integer, byte[]> shards = new TreeMap<>();
        for (Resource r : new PathMatchingResourcePatternResolver().getResources(SHARDS_PATTERN)) {
            var m = SHARD_NAME.matcher(Objects.requireNonNullElse(r.getFilename(), ""));
            if (!m.matches()) {
                continue;
            }
            try (InputStream in = r.getInputStream()) {
                shards.put(Integer.parseInt(m.group(1)), in.readAllBytes());
            }
        }
        return new Sources(catalog, shards);
    }

    /** SHA-256 over the rules version, the catalog file and every shard (by make id). */
    public String fingerprint(Sources sources) {
        try {
            MessageDigest sha = MessageDigest.getInstance("SHA-256");
            sha.update(("rules:" + RULES_VERSION + "\n").getBytes(StandardCharsets.UTF_8));
            sha.update(sources.catalog());
            for (var e : sources.shards().entrySet()) {
                sha.update(("\nshard:" + e.getKey() + "\n").getBytes(StandardCharsets.UTF_8));
                sha.update(e.getValue());
            }
            return "sha256:" + HexFormat.of().formatHex(sha.digest());
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
    }

    public Result run(Sources sources, boolean apply) throws IOException {
        return new Pass(apply).run(sources);
    }

    /** One resync: DB state read up front, then JSON walked make by make. */
    private final class Pass {
        private final boolean apply;
        private final Map<String, Integer> counts = new LinkedHashMap<>();
        private final Map<String, List<String>> plan = new TreeMap<>();
        private final Map<String, List<String>> later = new TreeMap<>();
        private int writes;

        Pass(boolean apply) {
            this.apply = apply;
            for (String k : List.of("model+", "model~", "gen+", "gen~", "mod+", "mod~", "gen-", "mod-", "edited", "k2",
                    "dupmod", "only_db_gen", "only_db_mod", "unresolved")) {
                counts.put(k, 0);
            }
        }

        Result run(Sources sources) throws IOException {
            JsonNode catalog = objectMapper.readTree(sources.catalog());
            Map<String, Map<String, Object>> makesDb = byKey(
                    jdbc.queryForList("SELECT id, legacy_source_id, name FROM vehicle_makes"));
            Map<String, Map<String, Object>> modelsDb = byKey(jdbc.queryForList(
                    "SELECT id, legacy_source_id, make_id, name, created_at, updated_at, source_synced_at FROM vehicle_models"));
            List<Map<String, Object>> gensDbRows = jdbc.queryForList(
                    "SELECT id, model_id, legacy_source_id, public_id, created_at, updated_at, source_synced_at, "
                            + selectList(GEN_FIELDS) + " FROM vehicle_generations ORDER BY id");
            Map<String, List<Map<String, Object>>> gensDbByKey = new HashMap<>();
            for (var r : gensDbRows) {
                gensDbByKey.computeIfAbsent(r.get("model_id") + ":" + r.get("legacy_source_id"), k -> new ArrayList<>())
                        .add(r);
            }
            Map<String, Map<String, Object>> genDbById = new HashMap<>();
            gensDbRows.forEach(r -> genDbById.put(String.valueOf(r.get("id")), r));
            Map<String, Map<String, Object>> modsDb = byKey(jdbc.queryForList(
                    "SELECT id, legacy_source_id, generation_id, " + selectList(MOD_FIELDS)
                            + ", created_at, updated_at, source_synced_at FROM vehicle_modifications"));
            Map<String, Object> catsDb = new HashMap<>();
            jdbc.queryForList("SELECT id, legacy_source_id FROM vehicle_categories")
                    .forEach(r -> catsDb.put(String.valueOf(r.get("legacy_source_id")), r.get("id")));
            Map<String, Object> optsDb = new HashMap<>();
            jdbc.queryForList("SELECT id, option_type, legacy_source_id FROM vehicle_reference_options")
                    .forEach(r -> optsDb.put(r.get("option_type") + ":" + r.get("legacy_source_id"), r.get("id")));

            // Admin deletions not yet exported to the JSON (V107): the JSON still has those rows, and
            // re-inserting them would silently undo the admin's delete.
            Set<String> pendingDeleted = new HashSet<>();
            for (var d : jdbc.queryForList("SELECT entity, legacy_source_id, model_legacy_id, name, years_label "
                    + "FROM vehicle_catalog_deletions WHERE exported_at IS NULL")) {
                switch (String.valueOf(d.get("entity"))) {
                    case "MODEL" -> pendingDeleted.add("MODEL|" + d.get("legacy_source_id"));
                    case "GENERATION" -> pendingDeleted.add("GENERATION|" + d.get("model_legacy_id") + "|"
                            + d.get("legacy_source_id") + "|" + text(d.get("name")) + "|" + text(d.get("years_label")));
                    case "MODIFICATION" -> pendingDeleted.add("MODIFICATION|" + d.get("legacy_source_id"));
                    default -> { }
                }
            }

            Map<String, String> modelNames = new HashMap<>();
            for (JsonNode mk : catalog.path("makes")) {
                mk.path("models").forEach(mo -> modelNames.put(mo.path("id").asText(), mo.path("name").asText()));
                for (JsonNode g : mk.path("modelGroups")) {
                    g.path("models").forEach(mo -> modelNames.put(mo.path("id").asText(), mo.path("name").asText()));
                }
            }

            Set<String> matchedGenIds = new HashSet<>();
            Map<String, String> seenMods = new HashMap<>();
            // Models the JSON covers (only their DB-only rows may be deleted) and where each DB
            // modification ends up — a generation keeps every modification still under it.
            Set<String> coveredModelIds = new HashSet<>();
            Map<String, String> modGeneration = new HashMap<>();
            modsDb.forEach((k, r) -> modGeneration.put(k, String.valueOf(r.get("generation_id"))));

            for (var shardEntry : sources.shards().entrySet()) {
                String makeId = String.valueOf(shardEntry.getKey());
                JsonNode shard = objectMapper.readTree(shardEntry.getValue());
                String makeName = shard.hasNonNull("makeName") ? shard.get("makeName").asText() : makeId;
                if (!makesDb.containsKey(makeId)) {
                    note(later, makeName, "⚠️ marka DB-də yoxdur (id " + makeId + ") — keçildi");
                    bump("unresolved");
                    continue;
                }
                Object makeDbId = makesDb.get(makeId).get("id");

                for (JsonNode m : shard.path("models")) {
                    String mid = m.path("modelId").asText();
                    String name = modelNames.containsKey(mid) ? modelNames.get(mid) : str(m.get("modelName"));
                    if (pendingDeleted.contains("MODEL|" + mid)) {
                        note(later, makeName, "🗑 model " + name + ": adminkada silinib, ixrac gözləyir — əlavə edilmədi");
                        continue;
                    }
                    Map<String, Object> mrow = modelsDb.get(mid);
                    Object modelRef;
                    if (mrow == null) {
                        modelRef = apply ? jdbc.queryForObject("INSERT INTO vehicle_models (legacy_source_id, make_id, "
                                + "name, source_synced_at) VALUES (?, ?, ?, now()) RETURNING id", Long.class,
                                mid, makeDbId, name) : null;
                        written();
                        bump("model+");
                        note(plan, makeName, "➕ model " + name);
                    } else {
                        modelRef = mrow.get("id");
                        coveredModelIds.add(String.valueOf(modelRef));
                        if (name != null && !name.isEmpty() && !name.equals(mrow.get("name"))) {
                            if (edited(mrow)) {
                                bump("edited");
                                note(later, makeName, "✋ model " + mrow.get("name") + ": adminkada dəyişdirilib, '"
                                        + name + "' yazılmadı");
                            } else {
                                if (apply) {
                                    jdbc.update("UPDATE vehicle_models SET name = ?, updated_at = now(), "
                                            + "source_synced_at = now() WHERE id = ?", name, mrow.get("id"));
                                }
                                written();
                                bump("model~");
                                note(plan, makeName, "✏️ model ad: '" + mrow.get("name") + "' → '" + name + "'");
                            }
                        }
                    }

                    for (GenPlan gp : planGenerations(m, mrow, gensDbByKey)) {
                        JsonNode g = gp.json;
                        String gid = g.path("id").asText();
                        String gName = str(g.get("name"));
                        Map<String, Object> grow = gp.row;
                        if (grow == null && pendingDeleted.contains("GENERATION|" + mid + "|" + gid + "|"
                                + text(gName) + "|" + text(str(g.get("yearsLabel"))))) {
                            note(later, makeName, "🗑 " + name + " " + gName
                                    + ": adminkada silinib, ixrac gözləyir — əlavə edilmədi");
                            continue;
                        }
                        Map<String, Object> want = new LinkedHashMap<>();
                        want.put("name", value(g.get("name")));
                        want.put("years_label", value(g.get("yearsLabel")));
                        want.put("year_from", value(g.get("yearFrom")));
                        want.put("year_to", value(g.get("yearTo")));
                        want.put("photo_url", value(g.get("photoUrl")));
                        want.put("thumbnail_url", value(g.get("thumbnailUrl")));
                        want.put("offered_years", value(g.get("offeredYears")));
                        want.put("years_label_by_category", value(g.get("yearsLabelByCategory")));
                        want.put("name_by_category", value(g.get("nameByCategory")));
                        want.put("shared_modifications", value(g.get("sharedModifications")));

                        Object genRef;
                        if (grow == null) {
                            List<Object> args = new ArrayList<>(List.of(gid));
                            args.add(modelRef);
                            GEN_FIELDS.forEach(f -> args.add(param(f, want.get(f))));
                            args.add(gp.publicId);
                            genRef = apply ? jdbc.queryForObject("INSERT INTO vehicle_generations (legacy_source_id, "
                                    + "model_id, " + String.join(", ", GEN_FIELDS) + ", public_id, source_synced_at) "
                                    + "VALUES (?, ?, " + placeholders(GEN_FIELDS) + ", ?, now()) RETURNING id",
                                    Long.class, args.toArray()) : null;
                            written();
                            bump("gen+");
                            note(plan, makeName, "➕ " + name + ": nəsil " + gName + " (" + str(g.get("yearsLabel")) + ")"
                                    + (gp.publicId != null
                                    ? " — öz id-si " + gp.publicId + " (mənbə id " + gid + " təkrarlanır, K2)" : ""));
                        } else {
                            matchedGenIds.add(String.valueOf(grow.get("id")));
                            genRef = grow.get("id");
                            List<String> diff = GEN_FIELDS.stream()
                                    .filter(f -> (want.get(f) != null || clears(f, g)) && !same(grow.get(f), want.get(f)))
                                    .toList();
                            if (!diff.isEmpty()) {
                                if (edited(grow)) {
                                    bump("edited");
                                    note(later, makeName, "✋ " + name + " " + grow.get("name") + ": adminkada dəyişdirilib — "
                                            + String.join(", ", diff.stream().map(FIELD_AZ::get).toList()) + " yazılmadı");
                                } else {
                                    update("vehicle_generations", diff, want, grow.get("id"), null);
                                    bump("gen~");
                                    List<String> what = diff.stream().filter(f -> !PHOTO_FIELDS.contains(f))
                                            .map(f -> FIELD_AZ.get(f) + " '" + shown(grow.get(f)) + "' → '"
                                                    + shown(want.get(f)) + "'").toList();
                                    note(plan, makeName, "✏️ " + name + " " + grow.get("name") + ": " + String.join("; ", what)
                                            + (diff.stream().anyMatch(PHOTO_FIELDS::contains) ? " (+şəkil)" : ""));
                                }
                            }
                        }

                        for (JsonNode c : g.path("categories")) {
                            for (JsonNode mod : c.path("modifications")) {
                                String modId = text(str(mod.get("id")));
                                if (modId.isEmpty()) {
                                    continue;
                                }
                                if (pendingDeleted.contains("MODIFICATION|" + modId)) {
                                    seenMods.put(modId, "silinib");
                                    continue;
                                }
                                if (seenMods.containsKey(modId)) {
                                    bump("dupmod");
                                    note(later, makeName, "🔁 modifikasiya " + modId + " JSON-da iki yerdə ("
                                            + seenMods.get(modId) + " və " + name + ") — birinci saxlanır");
                                    continue;
                                }
                                seenMods.put(modId, name + " " + gName);
                                Object cat = ref(mod, "categoryId", catsDb, "");
                                Object fuel = ref(mod, "fuelTypeId", optsDb, "FUEL_TYPE:");
                                Object gear = ref(mod, "gearId", optsDb, "GEAR:");
                                Object trans = ref(mod, "transmissionId", optsDb, "TRANSMISSION:");
                                List<String> missingRef = new ArrayList<>();
                                if (has(mod, "categoryId") && cat == null) missingRef.add("ban");
                                if (has(mod, "fuelTypeId") && fuel == null) missingRef.add("yanacaq");
                                if (has(mod, "gearId") && gear == null) missingRef.add("ötürücü");
                                if (has(mod, "transmissionId") && trans == null) missingRef.add("qutu");
                                if (!missingRef.isEmpty()) {
                                    bump("unresolved");
                                    note(later, makeName, "⚠️ " + name + " mod " + modId + ": DB-də "
                                            + String.join(", ", missingRef) + " seçimi yoxdur — keçildi");
                                    continue;
                                }
                                Map<String, Object> wantM = new LinkedHashMap<>();
                                wantM.put("category_id", cat);
                                wantM.put("option_name", value(mod.get("optionName")));
                                wantM.put("generation_name_snapshot", value(mod.get("generationName")));
                                wantM.put("fuel_type_option_id", fuel);
                                wantM.put("gear_option_id", gear);
                                wantM.put("transmission_option_id", trans);
                                wantM.put("engine_capacity_liters", value(mod.get("engineCapacityLiters")));
                                wantM.put("engine_volume_cc", value(mod.get("engineVolumeCc")));
                                wantM.put("power_hp", value(mod.get("powerHp")));
                                wantM.put("seats", value(mod.get("seats")));
                                wantM.put("doors", value(mod.get("doors")));
                                wantM.put("photo_url", value(mod.get("photoUrl")));
                                wantM.put("thumbnail_url", value(mod.get("thumbnailUrl")));
                                wantM.put("seats_options", value(mod.get("seatsOptions")));
                                wantM.put("offered_years", value(mod.get("offeredYears")));
                                String label = shown(mod.get("categoryName")) + "/" + shown(mod.get("fuelTypeName")) + "/"
                                        + shown(mod.get("engineVolumeCc")) + "cc/" + shown(mod.get("powerHp")) + "hp";
                                Map<String, Object> mrowM = modsDb.get(modId);
                                if (mrowM == null) {
                                    List<Object> args = new ArrayList<>(List.of(modId));
                                    args.add(genRef);
                                    MOD_FIELDS.forEach(f -> args.add(param(f, wantM.get(f))));
                                    if (apply) {
                                        jdbc.update("INSERT INTO vehicle_modifications (legacy_source_id, generation_id, "
                                                + String.join(", ", MOD_FIELDS) + ", source_synced_at) VALUES (?, ?, "
                                                + placeholders(MOD_FIELDS) + ", now())", args.toArray());
                                    }
                                    written();
                                    bump("mod+");
                                    note(plan, makeName, "➕ " + name + " " + gName + ": modifikasiya " + label);
                                    continue;
                                }
                                List<String> diff = MOD_FIELDS.stream()
                                        .filter(f -> (wantM.get(f) != null || clears(f, mod))
                                                && !same(mrowM.get(f), wantM.get(f))).toList();
                                boolean moved = !Objects.equals(String.valueOf(genRef),
                                        String.valueOf(mrowM.get("generation_id")));
                                if (diff.isEmpty() && !moved) {
                                    continue;
                                }
                                if (edited(mrowM)) {
                                    bump("edited");
                                    note(later, makeName, "✋ " + name + " mod " + modId + ": adminkada dəyişdirilib, yazılmadı");
                                    continue;
                                }
                                update("vehicle_modifications", diff, wantM, mrowM.get("id"), moved ? genRef : null);
                                modGeneration.put(modId, String.valueOf(genRef));
                                bump("mod~");
                                List<String> what = new ArrayList<>();
                                diff.stream().filter(f -> !PHOTO_FIELDS.contains(f) && !REF_FIELDS.contains(f))
                                        .forEach(f -> what.add(FIELD_AZ.get(f) + " '" + shown(mrowM.get(f)) + "' → '"
                                                + shown(wantM.get(f)) + "'"));
                                diff.stream().filter(REF_FIELDS::contains).forEach(f -> what.add(FIELD_AZ.get(f)));
                                if (moved) {
                                    var old = genDbById.getOrDefault(String.valueOf(mrowM.get("generation_id")), Map.of());
                                    what.add("nəsil '" + old.get("name") + "' → '" + gName + "'");
                                }
                                if (diff.stream().anyMatch(PHOTO_FIELDS::contains)) {
                                    what.add("şəkil");
                                }
                                note(plan, makeName, "✏️ " + name + " mod " + modId + " (" + label + "): "
                                        + String.join("; ", what));
                            }
                        }
                    }
                }
            }

            // Rows only the DB has: the source no longer lists them (renamed, split or dropped).
            // Modifications first, so a generation emptied here can go too.
            Map<String, Map<String, Object>> modelsByDbId = new HashMap<>();
            modelsDb.values().forEach(r -> modelsByDbId.put(String.valueOf(r.get("id")), r));
            Map<String, String> makeNames = new HashMap<>();
            makesDb.values().forEach(r -> makeNames.put(String.valueOf(r.get("id")), text(r.get("name"))));
            Set<String> listedMods = new HashSet<>(jdbc.queryForList(
                    "SELECT DISTINCT modification_id FROM cars WHERE modification_id IS NOT NULL", String.class));
            // a listing names its generation by API id (public_id, else source id) inside its make + model
            Set<String> listedGens = new HashSet<>(jdbc.queryForList("SELECT DISTINCT lower(make) || '|' || "
                    + "lower(model) || '|' || generation_id FROM cars WHERE generation_id IS NOT NULL", String.class));
            for (var e : new TreeMap<>(modsDb).entrySet()) {
                if (seenMods.containsKey(e.getKey())) {
                    continue;
                }
                var r = e.getValue();
                var grow = genDbById.getOrDefault(String.valueOf(r.get("generation_id")), Map.of());
                var mrow = modelsByDbId.getOrDefault(String.valueOf(grow.get("model_id")), Map.of());
                String make = makeNames.getOrDefault(String.valueOf(mrow.get("make_id")), "?");
                String keep = keepReason(r, String.valueOf(grow.get("model_id")), coveredModelIds,
                        listedMods.contains(e.getKey()));
                String what = mrow.get("name") + " " + grow.get("name") + " mod " + e.getKey() + " ("
                        + shown(r.get("engine_volume_cc")) + "cc/" + shown(r.get("power_hp")) + "hp)";
                if (keep == null) {
                    if (apply) {
                        jdbc.update("DELETE FROM vehicle_modifications WHERE id = ?", r.get("id"));
                    }
                    written();
                    modGeneration.remove(e.getKey());
                    bump("mod-");
                    note(plan, make, "➖ " + what + ": mənbədə yoxdur — silindi");
                } else {
                    bump("only_db_mod");
                    if (!keep.isEmpty()) {
                        note(later, make, "⏸ " + what + ": mənbədə yoxdur, " + keep + " — saxlanıldı");
                    }
                }
            }
            Set<String> gensWithMods = new HashSet<>(modGeneration.values());
            for (var r : gensDbRows) {
                String id = String.valueOf(r.get("id"));
                if (matchedGenIds.contains(id)) {
                    continue;
                }
                var mrow = modelsByDbId.getOrDefault(String.valueOf(r.get("model_id")), Map.of());
                String make = makeNames.getOrDefault(String.valueOf(mrow.get("make_id")), "?");
                String apiId = text(r.get("public_id") != null ? r.get("public_id") : r.get("legacy_source_id"));
                String keep = keepReason(r, String.valueOf(r.get("model_id")), coveredModelIds,
                        listedGens.contains(make.toLowerCase() + "|" + text(mrow.get("name")).toLowerCase() + "|" + apiId));
                if (keep == null && gensWithMods.contains(id)) {
                    keep = "altında modifikasiya qalıb";
                }
                String what = mrow.get("name") + ": nəsil " + r.get("name") + " (" + r.get("years_label") + ")";
                if (keep == null) {
                    if (apply) {
                        jdbc.update("DELETE FROM vehicle_generations WHERE id = ?", r.get("id"));
                    }
                    written();
                    bump("gen-");
                    note(plan, make, "➖ " + what + ": mənbədə yoxdur — silindi");
                } else {
                    bump("only_db_gen");
                    note(later, keep.isEmpty() ? "— yalnız DB-də olan nəsillər" : make,
                            "⏸ " + what + (keep.isEmpty() ? "" : ": mənbədə yoxdur, " + keep + " — saxlanıldı"));
                }
            }
            return new Result(counts, report(), writes);
        }

        /**
         * Why a DB-only row stays: "" when the JSON does not cover its model (nothing to compare
         * with — not worth a report line), a reason otherwise; null → it may be deleted.
         */
        private String keepReason(Map<String, Object> row, String modelId, Set<String> coveredModelIds, boolean listed) {
            if (!coveredModelIds.contains(modelId)) {
                return "";
            }
            if (text(row.get("legacy_source_id")).startsWith(VehicleCatalogAdminService.ADMIN_ID_PREFIX)) {
                return "adminkada əlavə edilib";
            }
            if (edited(row)) {
                return "adminkada dəyişdirilib";
            }
            return listed ? "elanda istifadə olunur" : null;
        }

        private record GenPlan(JsonNode json, Map<String, Object> row, String publicId) {
        }

        /**
         * K2: match a model's JSON generations to DB rows per source id — name + years first (the
         * source even repeats id AND name across years, V106), then name alone, then whatever is
         * left in order (a rename). A JSON generation left over is inserted, with its own public_id
         * when the source id is already taken in this model ("32-2024", V105).
         */
        private List<GenPlan> planGenerations(JsonNode m, Map<String, Object> mrow,
                                              Map<String, List<Map<String, Object>>> gensDbByKey) {
            Map<String, List<JsonNode>> byGid = new LinkedHashMap<>();
            for (JsonNode g : m.path("generations")) {
                String gid = text(str(g.get("id")));
                if (!gid.isEmpty()) {
                    byGid.computeIfAbsent(gid, k -> new ArrayList<>()).add(g);
                }
            }
            List<GenPlan> out = new ArrayList<>();
            for (var e : byGid.entrySet()) {
                String gid = e.getKey();
                List<JsonNode> jgens = e.getValue();
                List<Map<String, Object>> existing = mrow == null ? List.of()
                        : gensDbByKey.getOrDefault(mrow.get("id") + ":" + gid, List.of());
                List<Map<String, Object>> rows = new ArrayList<>(existing);
                if (jgens.size() > 1) {
                    bump("k2");
                }
                Map<Integer, Map<String, Object>> pairs = new HashMap<>();
                List<BiPredicate<Map<String, Object>, JsonNode>> rules = List.of(
                        (r, g) -> text(r.get("name")).equals(text(str(g.get("name"))))
                                && text(r.get("years_label")).equals(text(str(g.get("yearsLabel")))),
                        (r, g) -> text(r.get("name")).equals(text(str(g.get("name")))));
                for (var rule : rules) {
                    for (int i = 0; i < jgens.size(); i++) {
                        if (pairs.containsKey(i)) {
                            continue;
                        }
                        JsonNode g = jgens.get(i);
                        Iterator<Map<String, Object>> it = rows.iterator();
                        while (it.hasNext()) {
                            var r = it.next();
                            if (rule.test(r, g)) {
                                pairs.put(i, r);
                                it.remove();
                                break;
                            }
                        }
                    }
                }
                for (int i = 0; i < jgens.size(); i++) {
                    if (!pairs.containsKey(i) && !rows.isEmpty()) {
                        pairs.put(i, rows.remove(0));
                    }
                }
                Set<String> taken = new TreeSet<>();
                existing.forEach(r -> taken.add(r.get("public_id") != null
                        ? String.valueOf(r.get("public_id")) : String.valueOf(r.get("legacy_source_id"))));
                for (int i = 0; i < jgens.size(); i++) {
                    JsonNode g = jgens.get(i);
                    if (pairs.containsKey(i)) {
                        out.add(new GenPlan(g, pairs.get(i), null));
                        continue;
                    }
                    String pub = null;
                    if (!taken.contains(gid)) {
                        taken.add(gid);
                    } else {
                        String base = gid + "-" + (has(g, "yearFrom") ? g.get("yearFrom").asText() : "2");
                        pub = base;
                        for (int n = 2; taken.contains(pub); n++) {
                            pub = base + "-" + n;
                        }
                        taken.add(pub);
                    }
                    out.add(new GenPlan(g, null, pub));
                }
            }
            return out;
        }

        private void update(String table, List<String> diff, Map<String, Object> want, Object id, Object newGenerationId) {
            written();
            if (!apply) {
                return;
            }
            List<String> sets = new ArrayList<>();
            List<Object> args = new ArrayList<>();
            for (String f : diff) {
                sets.add(f + " = " + (JSONB_FIELDS.contains(f) ? "CAST(? AS jsonb)" : "?"));
                args.add(param(f, want.get(f)));
            }
            if (newGenerationId != null) {
                sets.add("generation_id = ?");
                args.add(newGenerationId);
            }
            args.add(id);
            jdbc.update("UPDATE " + table + " SET " + String.join(", ", sets)
                    + ", updated_at = now(), source_synced_at = now() WHERE id = ?", args.toArray());
        }

        private String report() {
            String head = "**Əlavə:** " + counts.get("model+") + " model, " + counts.get("gen+") + " nəsil, "
                    + counts.get("mod+") + " modifikasiya · **Düzəliş:** " + counts.get("model~") + " model, "
                    + counts.get("gen~") + " nəsil, " + counts.get("mod~") + " modifikasiya · **Silindi:** "
                    + counts.get("gen-") + " nəsil, " + counts.get("mod-") + " modifikasiya · **Toxunulmadı:** "
                    + "adminkada dəyişdirilmiş " + counts.get("edited") + ", K2 " + counts.get("k2")
                    + ", JSON-da təkrar mod " + counts.get("dupmod") + ", həll olunmayan istinad "
                    + counts.get("unresolved") + " · **Yalnız DB-də (saxlanıldı):** " + counts.get("only_db_gen")
                    + " nəsil, " + counts.get("only_db_mod") + " modifikasiya";
            StringBuilder sb = new StringBuilder(head).append("\n\n➕ əlavə · ✏️ düzəliş · ➖ mənbədə yoxdur, silindi · "
                    + "✋ adminkada əl ilə dəyişdirilib, toxunulmur · 🔁 təkrar id · ⏸ yalnız DB-də, saxlanıldı · ⚠️ keçildi\n");
            Set<String> makes = new TreeSet<>(plan.keySet());
            makes.addAll(later.keySet());
            for (String make : makes) {
                sb.append("\n## ").append(make).append("\n\n");
                plan.getOrDefault(make, List.of()).forEach(l -> sb.append(l).append('\n'));
                later.getOrDefault(make, List.of()).forEach(l -> sb.append(l).append('\n'));
            }
            return sb.toString();
        }

        private void bump(String key) {
            counts.merge(key, 1, Integer::sum);
        }

        private void written() {
            writes++;
        }

        private void note(Map<String, List<String>> bucket, String make, String line) {
            bucket.computeIfAbsent(make, k -> new ArrayList<>()).add(line);
        }
    }

    // ── value helpers ─────────────────────────────────────────────────────────────────────────

    private static Map<String, Map<String, Object>> byKey(List<Map<String, Object>> rows) {
        Map<String, Map<String, Object>> out = new HashMap<>();
        rows.forEach(r -> out.put(String.valueOf(r.get("legacy_source_id")), r));
        return out;
    }

    /** A row changed in the admin catalog after its last sync (or, never synced, after its insert). */
    static boolean edited(Map<String, Object> row) {
        Object updated = row.get("updated_at");
        Object base = row.get("source_synced_at") != null ? row.get("source_synced_at") : row.get("created_at");
        if (!(updated instanceof Timestamp u) || !(base instanceof Timestamp b)) {
            return false;
        }
        return u.toLocalDateTime().truncatedTo(ChronoUnit.SECONDS)
                .isAfter(b.toLocalDateTime().truncatedTo(ChronoUnit.SECONDS));
    }

    /**
     * The JSON empties this field: a spec it writes as null (the source gives none — Ford mod 75354's
     * volume), or a jsonb list/map it no longer has (labels that moved to a split-off variant).
     */
    private static boolean clears(String field, JsonNode json) {
        if (JSONB_FIELDS.contains(field)) {
            return true;
        }
        String key = NULLABLE_SPECS.get(field);
        return key != null && json.has(key) && json.get(key).isNull();
    }

    private static boolean has(JsonNode obj, String key) {
        JsonNode v = obj.get(key);
        return v != null && !v.isNull() && !(v.isTextual() && v.asText().isEmpty());
    }

    private static Object ref(JsonNode mod, String key, Map<String, Object> ids, String prefix) {
        return has(mod, key) ? ids.get(prefix + mod.get(key).asText()) : null;
    }

    private static String str(JsonNode v) {
        return v == null || v.isNull() ? null : v.asText();
    }

    private static String text(Object v) {
        return v == null ? "" : String.valueOf(v);
    }

    /** A JSON value as the DB holds it; an empty list/object counts as none, like the script's {@code or None}. */
    private static Object value(JsonNode v) {
        if (v == null || v.isNull()) {
            return null;
        }
        if (v.isContainerNode()) {
            return v.isEmpty() ? null : v;
        }
        if (v.isIntegralNumber()) {
            return v.intValue();
        }
        if (v.isNumber()) {
            return v.decimalValue();
        }
        return v.asText();
    }

    private Object param(String field, Object v) {
        if (v instanceof JsonNode node) {
            try {
                return objectMapper.writeValueAsString(node);
            } catch (JsonProcessingException e) {
                throw new IllegalStateException("cannot write " + field + " as JSON", e);
            }
        }
        return v;
    }

    /** jsonb columns read as their text, so no driver type is needed to compare them. */
    private static String selectList(List<String> fields) {
        return String.join(", ", fields.stream().map(f -> JSONB_FIELDS.contains(f) ? f + "::text AS " + f : f).toList());
    }

    private static String placeholders(List<String> fields) {
        return String.join(", ", fields.stream().map(f -> JSONB_FIELDS.contains(f) ? "CAST(? AS jsonb)" : "?").toList());
    }

    /** DB and JSON values compared as values: numbers by amount, jsonb by content, '' as none. */
    private boolean same(Object db, Object want) {
        if (want instanceof JsonNode && db instanceof String json) {
            try {
                return Objects.equals(canonical(objectMapper.readTree(json)), canonical(want));
            } catch (JsonProcessingException e) {
                return false;
            }
        }
        return Objects.equals(canonical(db), canonical(want));
    }

    private Object canonical(Object v) {
        if (v instanceof JsonNode n) {
            if (n.isNull() || n.isMissingNode() || (n.isContainerNode() && n.isEmpty())) {
                return null;
            }
            return n.isContainerNode() ? n : canonical(value(n));
        }
        if (v instanceof Number num) {
            return new BigDecimal(num.toString()).stripTrailingZeros().toPlainString();
        }
        if (v == null || v.toString().isEmpty()) {
            return null;
        }
        return v.toString();
    }

    private String shown(Object v) {
        Object c = canonical(v);
        return c == null ? "None" : c.toString();
    }
}
