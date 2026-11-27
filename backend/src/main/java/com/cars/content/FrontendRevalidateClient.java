package com.cars.content;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

/**
 * The HTTP call to the public site's /api/revalidate, off the caller's thread and bounded.
 * Before 2026-11-26 FrontendRevalidateService posted synchronously with a timeout-less
 * RestTemplate inside the caller's transaction: an admin approve/reject waited for the whole
 * Next revalidation (17–36 s seen on the e2e stand) and would hang with the frontend.
 */
@Slf4j
@Component
public class FrontendRevalidateClient {

    private final RestTemplate rest;

    public FrontendRevalidateClient(
            @Value("${app.frontend.revalidate-connect-timeout-ms:2000}") int connectTimeoutMs,
            @Value("${app.frontend.revalidate-read-timeout-ms:10000}") int readTimeoutMs) {
        SimpleClientHttpRequestFactory factory = new SimpleClientHttpRequestFactory();
        factory.setConnectTimeout(connectTimeoutMs);
        factory.setReadTimeout(readTimeoutMs);
        this.rest = new RestTemplate(factory);
    }

    /**
     * Posts one revalidate request. Failures are logged with their cause and never reach the
     * caller — the 60 s page fallback still refreshes the page.
     *
     * @param url    full /api/revalidate URL with its path/tag query parameters
     * @param secret the shared revalidate secret (Bearer)
     * @example client.post("https://avtoline.az/api/revalidate?path=/elanlar&tag=cars", secret)
     */
    @Async("revalidateExecutor")
    public void post(String url, String secret) {
        long started = System.currentTimeMillis();
        try {
            HttpHeaders headers = new HttpHeaders();
            headers.setContentType(MediaType.APPLICATION_JSON);
            headers.set("Authorization", "Bearer " + secret);
            rest.postForEntity(url, new HttpEntity<>("{}", headers), Map.class);
            log.info("Triggered frontend revalidate {} in {} ms", url, System.currentTimeMillis() - started);
        } catch (Exception e) {
            log.warn("Frontend revalidate failed after {} ms ({}): {}",
                    System.currentTimeMillis() - started, url, e.toString());
        }
    }
}
