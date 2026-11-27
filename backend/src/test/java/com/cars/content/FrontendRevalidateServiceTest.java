package com.cars.content;

import com.cars.common.SlugService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.core.task.TaskRejectedException;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;
import org.springframework.transaction.support.TransactionSynchronizationUtils;

import java.net.ServerSocket;
import java.net.Socket;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;

/**
 * R2 (2026-11-26): an admin approve/reject waited for the public site's revalidation inside its
 * transaction, with no timeout. The call now leaves only after commit, on its own executor,
 * bounded by connect/read timeouts.
 */
class FrontendRevalidateServiceTest {

    private final FrontendRevalidateClient client = mock(FrontendRevalidateClient.class);
    private FrontendRevalidateService service;

    @BeforeEach
    void setUp() {
        service = new FrontendRevalidateService(new SlugService(null, null), client);
        ReflectionTestUtils.setField(service, "frontendUrl", "http://site.test");
        ReflectionTestUtils.setField(service, "revalidateSecret", "s3cret");
    }

    @AfterEach
    void clearSynchronization() {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.clearSynchronization();
        }
    }

    /** What AbstractPlatformTransactionManager does on commit: afterCommit, then afterCompletion. */
    private static void commit() {
        TransactionSynchronizationUtils.triggerAfterCommit();
        List<TransactionSynchronization> syncs = TransactionSynchronizationManager.getSynchronizations();
        TransactionSynchronizationManager.clearSynchronization();
        TransactionSynchronizationUtils.invokeAfterCompletion(syncs, TransactionSynchronization.STATUS_COMMITTED);
    }

    private static void rollback() {
        List<TransactionSynchronization> syncs = TransactionSynchronizationManager.getSynchronizations();
        TransactionSynchronizationManager.clearSynchronization();
        TransactionSynchronizationUtils.invokeAfterCompletion(syncs, TransactionSynchronization.STATUS_ROLLED_BACK);
    }

    @Test
    void withoutTransaction_dispatchesAtOnce() {
        service.revalidate(List.of("/elanlar"), List.of("cars"));

        verify(client).post("http://site.test/api/revalidate?path=/elanlar&tag=cars", "s3cret");
    }

    @Test
    void insideTransaction_waitsForCommit() {
        TransactionSynchronizationManager.initSynchronization();

        service.revalidateCarListing("toyota-camry-2019-7", "Toyota", "Camry", "Bakı");
        verifyNoInteractions(client);

        commit();
        verify(client).post(contains("path=/elanlar/toyota-camry-2019-7"), eq("s3cret"));
    }

    @Test
    void rolledBackTransaction_revalidatesNothing() {
        TransactionSynchronizationManager.initSynchronization();

        service.revalidatePath("/elanlar");
        rollback();

        verifyNoInteractions(client);
    }

    @Test
    void calledFromAnotherAfterCommit_stillDispatches() {
        // CarService#revalidateExpired runs inside an afterCommit; a synchronization registered
        // there never gets its own afterCommit — it must still go out.
        TransactionSynchronizationManager.initSynchronization();
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                service.revalidatePath("/elanlar");
            }
        });

        commit();

        verify(client).post(contains("path=/elanlar"), eq("s3cret"));
    }

    @Test
    void fullExecutorQueue_isLoggedNotThrown() {
        doThrow(new TaskRejectedException("queue full")).when(client).post(anyString(), anyString());

        assertDoesNotThrow(() -> service.revalidatePath("/elanlar"));
    }

    @Test
    void emptySecret_skipsWithoutCalling() {
        ReflectionTestUtils.setField(service, "revalidateSecret", "");

        service.revalidatePath("/elanlar");

        verifyNoInteractions(client);
    }

    @Test
    void unresponsiveSite_isCutOffByReadTimeout() throws Exception {
        // accepts the connection, never answers — before the fix this blocked forever
        try (ServerSocket silent = new ServerSocket(0)) {
            Thread acceptor = new Thread(() -> {
                try (Socket ignored = silent.accept()) {
                    Thread.sleep(5_000);
                } catch (Exception ignoredToo) {
                    // closed by the test
                }
            });
            acceptor.setDaemon(true);
            acceptor.start();

            FrontendRevalidateClient real = new FrontendRevalidateClient(500, 300);
            long started = System.currentTimeMillis();
            assertDoesNotThrow(() -> real.post("http://127.0.0.1:" + silent.getLocalPort() + "/api/revalidate", "s"));
            assertThat(System.currentTimeMillis() - started).isLessThan(3_000);
        }
    }
}
