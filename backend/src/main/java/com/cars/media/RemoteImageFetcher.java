package com.cars.media;

import com.cars.common.ApiErrors;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import lombok.extern.slf4j.Slf4j;
import org.apache.hc.client5.http.DnsResolver;
import org.apache.hc.client5.http.classic.methods.HttpGet;
import org.apache.hc.client5.http.config.ConnectionConfig;
import org.apache.hc.client5.http.config.RequestConfig;
import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;
import org.apache.hc.client5.http.impl.classic.HttpClients;
import org.apache.hc.client5.http.impl.io.PoolingHttpClientConnectionManagerBuilder;
import org.apache.hc.core5.http.Header;
import org.apache.hc.core5.http.HttpEntity;
import org.apache.hc.core5.util.Timeout;
import org.springframework.stereotype.Component;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.util.Locale;
import java.util.function.Predicate;

/**
 * Downloads an image a user pointed at (POST /api/media/import-url) without letting that URL reach
 * our own network (SSRF).
 *
 * <p>The host is resolved exactly once, by {@link GuardedDnsResolver}, and the connection goes to
 * the address that check approved. Before 2026-10-31 the check resolved the name itself and the
 * HTTP client resolved it again to connect — a name answering a public address first and
 * 169.254.169.254 second (DNS rebinding) got through (UPLOAD-INVENTORY INV-003). Redirects are
 * followed by hand so every hop passes the same name check and the same resolver.
 */
@Component
@Slf4j
public class RemoteImageFetcher {

    private static final int MAX_HOPS = 4;
    private static final String USER_AGENT = "Avtoline-MediaImport/1.0";

    private final GuardedDnsResolver resolver;

    public RemoteImageFetcher() {
        this(new GuardedDnsResolver(InetAddress::getAllByName, RemoteImageFetcher::isForbiddenAddress));
    }

    RemoteImageFetcher(GuardedDnsResolver resolver) {
        this.resolver = resolver;
    }

    /** The URL as typed, only http/https with a host — else {@code media.url_invalid}. */
    public static URI parsePublicHttpUrl(String rawUrl) {
        if (rawUrl == null || rawUrl.isBlank()) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_INVALID);
        }
        try {
            URI uri = URI.create(rawUrl.trim());
            String scheme = uri.getScheme() != null ? uri.getScheme().toLowerCase(Locale.ROOT) : "";
            if (!scheme.equals("http") && !scheme.equals("https")) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_INVALID);
            }
            if (uri.getHost() == null || uri.getHost().isBlank()) {
                throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_INVALID);
            }
            return uri;
        } catch (IllegalArgumentException e) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_INVALID);
        }
    }

    /**
     * The body of {@code start} (after at most {@value #MAX_HOPS} redirects), cut off past
     * {@code maxBytes}. Never reaches a private, loopback, link-local or metadata address.
     */
    public byte[] fetch(URI start, long maxBytes) {
        try (CloseableHttpClient client = newClient()) {
            URI current = start;
            for (int hop = 0; hop < MAX_HOPS; hop++) {
                assertNameAllowed(current);
                HttpGet get = new HttpGet(current);
                get.setHeader("User-Agent", USER_AGENT);
                URI target = current;
                Object answer = client.execute(get, response -> {
                    int status = response.getCode();
                    if (status >= 300 && status < 400) {
                        Header location = response.getFirstHeader("Location");
                        if (location == null || location.getValue().isBlank()) {
                            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FETCH_FAILED);
                        }
                        return target.resolve(location.getValue().trim());
                    }
                    if (status < 200 || status >= 300) {
                        log.warn("Image import from {} answered HTTP {}", target.getHost(), status);
                        throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FETCH_FAILED);
                    }
                    HttpEntity entity = response.getEntity();
                    if (entity == null) {
                        throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FETCH_FAILED);
                    }
                    if (entity.getContentLength() > maxBytes) {
                        throw ApiErrors.badRequest(ErrorCode.MEDIA_IMAGE_TOO_LARGE);
                    }
                    return readLimited(entity.getContent(), maxBytes);
                });
                if (answer instanceof byte[] bytes) {
                    return bytes;
                }
                current = (URI) answer;
            }
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FORBIDDEN_HOST);
        } catch (ApiException e) {
            throw e;
        } catch (ForbiddenAddressException e) {
            log.warn("Image import refused: {} resolves to a non-public address", e.getMessage());
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FORBIDDEN_HOST);
        } catch (Exception e) {
            // the real cause stays in the log; the URL's path/query (may hold signed tokens) does not
            log.warn("Image import from {} failed: {}", start.getHost(), e.toString());
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FETCH_FAILED);
        }
    }

    private CloseableHttpClient newClient() {
        return HttpClients.custom()
                .setConnectionManager(PoolingHttpClientConnectionManagerBuilder.create()
                        .setDnsResolver(resolver)
                        .setDefaultConnectionConfig(ConnectionConfig.custom()
                                .setConnectTimeout(Timeout.ofSeconds(10))
                                .setSocketTimeout(Timeout.ofSeconds(25))
                                .build())
                        .build())
                .setDefaultRequestConfig(RequestConfig.custom()
                        .setResponseTimeout(Timeout.ofSeconds(25))
                        .build())
                .disableRedirectHandling()
                .disableAutomaticRetries()
                .disableCookieManagement()
                .build();
    }

    /**
     * Name-level refusals that need no DNS (scheme, obvious internal names and IP literals). The
     * address-level check is {@link GuardedDnsResolver}, at connect time.
     */
    static void assertNameAllowed(URI uri) {
        if (uri == null || uri.getHost() == null || uri.getHost().isBlank()) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_INVALID);
        }
        String scheme = uri.getScheme() == null ? "" : uri.getScheme().toLowerCase(Locale.ROOT);
        if (!scheme.equals("http") && !scheme.equals("https")) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_INVALID);
        }
        String host = uri.getHost().toLowerCase(Locale.ROOT);
        if (host.equals("localhost")
                || host.equals("127.0.0.1")
                || host.equals("0.0.0.0")
                || host.equals("::1")
                || host.equals("[::1]")
                || host.endsWith(".localhost")
                || host.endsWith(".local")
                || host.endsWith(".internal")
                || host.equals("metadata")
                || host.startsWith("169.254.")
                || host.startsWith("10.")
                || host.startsWith("192.168.")
                || host.matches("172\\.(1[6-9]|2[0-9]|3[0-1])\\..*")) {
            throw ApiErrors.badRequest(ErrorCode.MEDIA_URL_FORBIDDEN_HOST);
        }
    }

    /** Loopback, private, link-local (cloud metadata), multicast, any-local, CGNAT, IPv6 ULA. */
    static boolean isForbiddenAddress(InetAddress address) {
        if (address.isAnyLocalAddress()
                || address.isLoopbackAddress()
                || address.isLinkLocalAddress()
                || address.isSiteLocalAddress()
                || address.isMulticastAddress()) {
            return true;
        }
        byte[] raw = address.getAddress();
        if (raw.length == 4) {
            int b0 = raw[0] & 0xff;
            int b1 = raw[1] & 0xff;
            return b0 == 0 || (b0 == 100 && b1 >= 64 && b1 <= 127);
        }
        // fc00::/7 — IPv6 unique local, Java's isSiteLocalAddress only knows the old fec0::/10
        return (raw[0] & 0xfe) == 0xfc;
    }

    private static byte[] readLimited(InputStream in, long maxBytes) throws IOException {
        try (in; ByteArrayOutputStream out = new ByteArrayOutputStream()) {
            byte[] buf = new byte[8192];
            long total = 0;
            int n;
            while ((n = in.read(buf)) >= 0) {
                total += n;
                if (total > maxBytes) {
                    throw ApiErrors.badRequest(ErrorCode.MEDIA_IMAGE_TOO_LARGE);
                }
                out.write(buf, 0, n);
            }
            return out.toByteArray();
        }
    }

    /** Resolves once and refuses the whole name if any of its addresses is not public. */
    static class GuardedDnsResolver implements DnsResolver {
        interface Lookup {
            InetAddress[] resolve(String host) throws UnknownHostException;
        }

        private final Lookup lookup;
        private final Predicate<InetAddress> forbidden;

        GuardedDnsResolver(Lookup lookup, Predicate<InetAddress> forbidden) {
            this.lookup = lookup;
            this.forbidden = forbidden;
        }

        @Override
        public InetAddress[] resolve(String host) throws UnknownHostException {
            InetAddress[] addresses = lookup.resolve(host);
            for (InetAddress address : addresses) {
                if (forbidden.test(address)) {
                    throw new ForbiddenAddressException(host);
                }
            }
            return addresses;
        }

        @Override
        public String resolveCanonicalHostname(String host) {
            return host;
        }
    }

    static final class ForbiddenAddressException extends UnknownHostException {
        ForbiddenAddressException(String host) {
            super(host);
        }
    }
}
