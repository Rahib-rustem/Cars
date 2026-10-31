package com.cars.media;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.util.List;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * import-url's download (UPLOAD-INVENTORY INV-003): the name is resolved once, by the guard, and
 * the connection goes to the address the guard approved. A local server stands in for the remote
 * host; "images.test" exists only in the test's lookup, so reaching the server at all proves the
 * connection used the guard's answer, not a second, system DNS lookup.
 */
class RemoteImageFetcherTest {

    private static final byte[] IMAGE = {(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, 1, 2, 3};

    private HttpServer server;
    private final AtomicInteger hits = new AtomicInteger();
    private final AtomicInteger lookups = new AtomicInteger();

    @BeforeEach
    void startServer() throws Exception {
        server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.createContext("/a.jpg", ex -> {
            hits.incrementAndGet();
            ex.sendResponseHeaders(200, IMAGE.length);
            ex.getResponseBody().write(IMAGE);
            ex.close();
        });
        server.createContext("/big.jpg", ex -> {
            hits.incrementAndGet();
            ex.sendResponseHeaders(200, 0); // chunked: no Content-Length to refuse early
            for (int i = 0; i < 20; i++) ex.getResponseBody().write(new byte[1024]);
            ex.close();
        });
        server.createContext("/to-metadata", ex -> {
            hits.incrementAndGet();
            ex.getResponseHeaders().add("Location", "http://169.254.169.254/latest/meta-data");
            ex.sendResponseHeaders(302, -1);
            ex.close();
        });
        server.createContext("/to-internal-name", ex -> {
            hits.incrementAndGet();
            ex.getResponseHeaders().add("Location", "http://internal.test:" + port() + "/a.jpg");
            ex.sendResponseHeaders(302, -1);
            ex.close();
        });
        server.start();
    }

    @AfterEach
    void stopServer() {
        server.stop(0);
    }

    private int port() {
        return server.getAddress().getPort();
    }

    /** "images.test" and "internal.test" → loopback; anything else unknown. */
    private RemoteImageFetcher.GuardedDnsResolver.Lookup testDns() {
        return host -> {
            lookups.incrementAndGet();
            if (host.equals("images.test") || host.equals("internal.test")) {
                return new InetAddress[] {InetAddress.getLoopbackAddress()};
            }
            throw new UnknownHostException(host);
        };
    }

    /** The real address policy. */
    private RemoteImageFetcher guarded() {
        return new RemoteImageFetcher(new RemoteImageFetcher.GuardedDnsResolver(testDns(), RemoteImageFetcher::isForbiddenAddress));
    }

    /** Loopback allowed for "images.test" only — stands in for a public host in these tests. */
    private RemoteImageFetcher allowingImagesTest() {
        RemoteImageFetcher.GuardedDnsResolver resolver = new RemoteImageFetcher.GuardedDnsResolver(
                testDns(), address -> false) {
            @Override
            public InetAddress[] resolve(String host) throws UnknownHostException {
                if (host.equals("internal.test")) {
                    lookups.incrementAndGet();
                    throw new RemoteImageFetcher.ForbiddenAddressException(host);
                }
                return super.resolve(host);
            }
        };
        return new RemoteImageFetcher(resolver);
    }

    private URI url(String host, String path) {
        return URI.create("http://" + host + ":" + port() + path);
    }

    @Test
    void aNameThatResolvesToAPrivateAddress_isRefusedAtConnect_theServerIsNeverReached() {
        ApiException refused = assertThrows(ApiException.class,
                () -> guarded().fetch(url("images.test", "/a.jpg"), 1024));
        assertEquals(ErrorCode.MEDIA_URL_FORBIDDEN_HOST, refused.getErrorCode());
        assertEquals(0, hits.get());
    }

    @Test
    void theConnectionGoesToTheAddressTheGuardApproved_resolvedOnce() {
        byte[] body = allowingImagesTest().fetch(url("images.test", "/a.jpg"), 1024);
        assertArrayEquals(IMAGE, body);
        assertEquals(1, hits.get());
        assertEquals(1, lookups.get(), "one resolution, by the guard — no second lookup to rebind");
    }

    @Test
    void aRedirectToTheMetadataAddress_isRefused() {
        ApiException refused = assertThrows(ApiException.class,
                () -> allowingImagesTest().fetch(url("images.test", "/to-metadata"), 1024));
        assertEquals(ErrorCode.MEDIA_URL_FORBIDDEN_HOST, refused.getErrorCode());
    }

    @Test
    void aRedirectToANameThatResolvesPrivate_isRefusedByTheSameGuard() {
        ApiException refused = assertThrows(ApiException.class,
                () -> allowingImagesTest().fetch(url("images.test", "/to-internal-name"), 1024));
        assertEquals(ErrorCode.MEDIA_URL_FORBIDDEN_HOST, refused.getErrorCode());
        assertEquals(1, hits.get(), "only the redirecting hop was served");
    }

    @Test
    void aBodyPastTheLimit_isCutOff() {
        ApiException refused = assertThrows(ApiException.class,
                () -> allowingImagesTest().fetch(url("images.test", "/big.jpg"), 10 * 1024));
        assertEquals(ErrorCode.MEDIA_IMAGE_TOO_LARGE, refused.getErrorCode());
    }

    @Test
    void aMissingFile_isAFetchFailure() {
        ApiException refused = assertThrows(ApiException.class,
                () -> allowingImagesTest().fetch(url("images.test", "/nope.jpg"), 1024));
        assertEquals(ErrorCode.MEDIA_URL_FETCH_FAILED, refused.getErrorCode());
    }

    @Test
    void internalNamesAndLiterals_areRefusedBeforeAnyLookup() {
        for (String u : List.of("http://localhost/a.jpg", "http://127.0.0.1/a.jpg", "http://[::1]/a.jpg",
                "http://169.254.169.254/x", "http://10.1.2.3/x", "http://172.20.0.1/x", "http://192.168.1.1/x",
                "http://metadata.google.internal/x", "http://printer.local/x", "http://app.localhost/x")) {
            ApiException refused = assertThrows(ApiException.class, () -> guarded().fetch(URI.create(u), 1024), u);
            assertEquals(ErrorCode.MEDIA_URL_FORBIDDEN_HOST, refused.getErrorCode(), u);
        }
        assertEquals(0, lookups.get());
    }

    @Test
    void addressPolicy() throws Exception {
        for (String a : List.of("127.0.0.1", "10.0.0.1", "172.16.0.1", "192.168.0.1", "169.254.169.254",
                "100.64.0.1", "0.0.0.0", "0.1.2.3", "224.0.0.1", "::1", "fe80::1", "fd00::1", "fc00::1")) {
            assertTrue(RemoteImageFetcher.isForbiddenAddress(InetAddress.getByName(a)), a);
        }
        for (String a : List.of("93.184.216.34", "8.8.8.8", "100.128.0.1", "2606:4700::1111")) {
            assertFalse(RemoteImageFetcher.isForbiddenAddress(InetAddress.getByName(a)), a);
        }
    }

    @Test
    void onlyHttpAndHttpsWithAHost() {
        for (String u : List.of("ftp://example.com/a.jpg", "file:///etc/passwd", "not a url", "", "http:///a.jpg")) {
            ApiException refused = assertThrows(ApiException.class, () -> RemoteImageFetcher.parsePublicHttpUrl(u), u);
            assertEquals(ErrorCode.MEDIA_URL_INVALID, refused.getErrorCode(), u);
        }
    }
}
