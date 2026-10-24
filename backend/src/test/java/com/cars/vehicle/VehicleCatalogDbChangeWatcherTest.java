package com.cars.vehicle;

import org.junit.jupiter.api.Test;
import org.springframework.jdbc.core.JdbcTemplate;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class VehicleCatalogDbChangeWatcherTest {

    private final JdbcTemplate jdbc = mock(JdbcTemplate.class);
    private final VehicleCatalogService service = mock(VehicleCatalogService.class);
    private final VehicleCatalogDbChangeWatcher watcher = new VehicleCatalogDbChangeWatcher(jdbc, service);

    @Test
    void firstCheck_onlyRecords_noReload() {
        when(jdbc.queryForObject(anyString(), eq(String.class))).thenReturn("a");
        watcher.checkForChanges();
        verify(service, never()).refreshCache();
    }

    @Test
    void unchangedTables_noReload() {
        when(jdbc.queryForObject(anyString(), eq(String.class))).thenReturn("a", "a", "a");
        watcher.checkForChanges();
        watcher.checkForChanges();
        watcher.checkForChanges();
        verify(service, never()).refreshCache();
    }

    @Test
    void outOfBandWrite_reloadsOnce() {
        when(jdbc.queryForObject(anyString(), eq(String.class))).thenReturn("a", "b", "b");
        watcher.checkForChanges();
        watcher.checkForChanges();
        watcher.checkForChanges();
        verify(service, times(1)).refreshCache();
    }

    @Test
    void dbError_keepsCache_andRecoversLater() {
        when(jdbc.queryForObject(anyString(), eq(String.class)))
                .thenReturn("a")
                .thenThrow(new RuntimeException("db down"))
                .thenReturn("b");
        watcher.checkForChanges();
        watcher.checkForChanges();
        verify(service, never()).refreshCache();
        watcher.checkForChanges();
        verify(service, times(1)).refreshCache();
    }
}
