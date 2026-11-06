package com.cars.config;

import com.cars.auth.JwtAuthFilter;
import jakarta.servlet.DispatcherType;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.method.configuration.EnableMethodSecurity;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.security.web.csrf.CookieCsrfTokenRepository;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;
import org.springframework.security.web.csrf.CsrfTokenRequestHandler;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.util.StringUtils;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.Arrays;
import java.util.List;
import java.util.function.Supplier;

@Configuration
@EnableWebSecurity
@EnableMethodSecurity
@RequiredArgsConstructor
public class SecurityConfig {

    private final JwtAuthFilter jwtAuthFilter;
    private final JsonAuthenticationEntryPoint authenticationEntryPoint;
    private final JsonAccessDeniedHandler accessDeniedHandler;
    private final Environment environment;

    @Value("${app.cors.allowed-origins}")
    private String allowedOrigins;

    @Value("${app.cors.allowed-origin-patterns:}")
    private String allowedOriginPatterns;

    @Value("${app.cookie.domain:}")
    private String cookieDomain;

    @Value("${app.cookie.secure:false}")
    private boolean cookieSecure;

    @Value("${app.cookie.same-site:Lax}")
    private String cookieSameSite;

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity http) throws Exception {
        boolean prod = Arrays.asList(environment.getActiveProfiles()).contains("prod");

        // SameSite=None requires Secure; otherwise ResponseCookie throws on every request
        // (CSRF cookie write) and Spring Security masks the failure as 401 via /error.
        String effectiveSameSite = normalizeSameSite(cookieSameSite, cookieSecure);

        CookieCsrfTokenRepository csrfRepo = CookieCsrfTokenRepository.withHttpOnlyFalse();
        csrfRepo.setCookieCustomizer(cookie -> {
            cookie.path("/");
            cookie.secure(cookieSecure);
            cookie.sameSite(effectiveSameSite);
            if (StringUtils.hasText(cookieDomain)) {
                cookie.domain(cookieDomain.trim());
            }
        });

        // Plain SPA CSRF (no XOR masking): cookie value == X-XSRF-TOKEN header value.
        // Axios/fetch read XSRF-TOKEN cookie and echo it — XOR/BREACH masking breaks that.
        http
            .csrf(csrf -> csrf
                    .csrfTokenRepository(csrfRepo)
                    .csrfTokenRequestHandler(new SpaCsrfTokenRequestHandler())
                    // Low-stakes fire-and-forget view counter — anonymous visitors may not
                    // have a CSRF cookie yet on a cold first visit; not worth the fragility.
                    // Telegram/WhatsApp call their webhooks directly — no session/CSRF cookie at all.
                    // The public customs calculator is a stateless read (nothing is written for the
                    // caller) and is usually a cold visitor's first API call, before any cookie.
                    .ignoringRequestMatchers("/ws/**", "/api/cars/*/view", "/api/telegram/webhook",
                            "/api/whatsapp/webhook", "/api/mobile/**", "/api/customs/calculate")
            )
            .cors(cors -> cors.configurationSource(corsConfigurationSource()))
            .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .exceptionHandling(ex -> ex
                    .authenticationEntryPoint(authenticationEntryPoint)
                    .accessDeniedHandler(accessDeniedHandler)
            )
            .headers(headers -> {
                headers.contentTypeOptions(Customizer.withDefaults());
                headers.frameOptions(frame -> frame.deny());
                headers.referrerPolicy(referrer -> referrer.policy(
                        ReferrerPolicyHeaderWriter.ReferrerPolicy.STRICT_ORIGIN_WHEN_CROSS_ORIGIN
                ));
                if (prod || cookieSecure) {
                    headers.httpStrictTransportSecurity(hsts -> hsts
                            .includeSubDomains(true)
                            .maxAgeInSeconds(31_536_000)
                    );
                } else {
                    headers.httpStrictTransportSecurity(hsts -> hsts.disable());
                }
            })
            .authorizeHttpRequests(auth -> {
                // Spring Security 6: ERROR/FORWARD re-authorize; without this, real failures become 401.
                auth.dispatcherTypeMatchers(DispatcherType.ERROR, DispatcherType.FORWARD).permitAll();
                auth.requestMatchers("/error").permitAll();
                auth.requestMatchers("/api/auth/csrf", "/api/auth/login", "/api/auth/otp/**",
                                "/api/auth/forgot-password", "/api/auth/reset-password/**",
                                "/api/auth/admin/setup-status", "/api/auth/admin/register")
                        .permitAll();
                auth.requestMatchers("/api/auth/logout", "/api/auth/refresh").permitAll();
                auth.requestMatchers("/api/auth/me", "/api/auth/ws-ticket", "/api/auth/logout-all").authenticated();
                // Fail closed: adding a new auth endpoint must include an explicit access rule.
                auth.requestMatchers("/api/auth/**").denyAll();
                auth.requestMatchers("/api/mobile/v1/auth/otp/send", "/api/mobile/v1/auth/otp/verify",
                                "/api/mobile/v1/auth/refresh", "/api/mobile/v1/auth/logout",
                                "/api/mobile/v1/app-config")
                        .permitAll();
                auth.requestMatchers(HttpMethod.GET, "/api/mobile/v1/catalog/**").permitAll();
                // view beacon — public like the web's POST /api/cars/*/view
                auth.requestMatchers(HttpMethod.POST, "/api/mobile/v1/catalog/listings/*/view").permitAll();
                auth.requestMatchers(HttpMethod.GET, "/api/mobile/v1/search/**").permitAll();
                auth.requestMatchers("/api/mobile/v1/auth/me", "/api/mobile/v1/auth/logout-all")
                        .authenticated();
                auth.requestMatchers("/api/mobile/v1/devices", "/api/mobile/v1/devices/**")
                        .authenticated();
                // Same as /api/media: a not-yet-signed-in app user uploads scoped to an anonymous
                // draftId — MediaService enforces the scoping, kinds (IMAGE/VIDEO) and rate limits.
                auth.requestMatchers("/api/mobile/v1/media/draft", "/api/mobile/v1/media/presign",
                                "/api/mobile/v1/media/confirm", "/api/mobile/v1/media/photos",
                                "/api/mobile/v1/media/discard")
                        .permitAll();
                auth.requestMatchers("/api/mobile/v1/media/**").authenticated();
                auth.requestMatchers("/api/mobile/v1/favorites", "/api/mobile/v1/favorites/**")
                        .authenticated();
                auth.requestMatchers("/api/mobile/v1/inquiries", "/api/mobile/v1/inquiries/**")
                        .authenticated();
                auth.requestMatchers("/api/mobile/v1/account", "/api/mobile/v1/account/**")
                        .authenticated();
                auth.requestMatchers("/api/mobile/v1/notifications", "/api/mobile/v1/notifications/**")
                        .authenticated();
                auth.requestMatchers("/api/mobile/v1/listings", "/api/mobile/v1/listings/**")
                        .authenticated();
                // Read-only GET stays open to DEALER too — needed to show their own past
                // application's outcome. Submitting a *new* one (POST) is BUYER-only: business
                // type is exclusive, an existing DEALER can't add/switch in place (see
                // MobileDealerController javadoc).
                auth.requestMatchers(HttpMethod.GET, "/api/mobile/v1/dealer/me/business-application")
                        .hasAnyRole("BUYER", "DEALER");
                auth.requestMatchers(HttpMethod.POST, "/api/mobile/v1/dealer/me/business-application")
                        .hasRole("BUYER");
                auth.requestMatchers("/api/mobile/v1/dealer/me/salon", "/api/mobile/v1/dealer/me/salon/**")
                        .hasRole("DEALER");
                // Public dealer profile — reached by tapping a listing's dealer card, before
                // the buyer necessarily ever signs in. Same visibility as web's /avtosalonlar/[slug].
                auth.requestMatchers(HttpMethod.GET, "/api/mobile/v1/dealer/profile/*").permitAll();
                // Public dealer directory — same visibility as web's /avtosalonlar listing page.
                auth.requestMatchers(HttpMethod.GET, "/api/mobile/v1/dealer").permitAll();
                // Public dealer listings grid — same visibility as web's own dealer page.
                auth.requestMatchers(HttpMethod.GET, "/api/mobile/v1/dealer/*/listings").permitAll();
                auth.requestMatchers(HttpMethod.GET, "/api/mobile/v1/dealer/*/makes").permitAll();
                auth.requestMatchers("/api/mobile/v1/dashboard/**").hasRole("DEALER");
                // The invitee is usually not a dealer yet (BUYER until they accept) — any signed-in user.
                auth.requestMatchers("/api/mobile/v1/team/invitations", "/api/mobile/v1/team/invitations/**").authenticated();
                // Fail closed: every future mobile endpoint needs an explicit rule.
                auth.requestMatchers("/api/mobile/**").denyAll();
                auth.requestMatchers(HttpMethod.GET, "/api/cars", "/api/cars/**").permitAll();
                auth.requestMatchers(HttpMethod.POST, "/api/cars/*/view").permitAll();
                auth.requestMatchers("/api/telegram/webhook").permitAll();
                auth.requestMatchers("/api/whatsapp/webhook").permitAll();
                auth.requestMatchers(HttpMethod.GET, "/api/cities", "/api/cities/**").permitAll();
                auth.requestMatchers(HttpMethod.GET, "/api/vehicle/**").permitAll();
                auth.requestMatchers("/api/dealers/me/business-application").hasAnyRole("BUYER", "DEALER");
                auth.requestMatchers("/api/dealers/me/**").hasRole("DEALER");
                auth.requestMatchers(HttpMethod.GET, "/api/dealers/**").permitAll();
                auth.requestMatchers(HttpMethod.GET, "/api/seo/**").permitAll();
                auth.requestMatchers(HttpMethod.GET, "/api/search/**").permitAll();
                auth.requestMatchers(HttpMethod.GET, "/api/content/**").permitAll();
                // Anonymous calculator page; per-IP throttled in CustomsDutyController.
                auth.requestMatchers(HttpMethod.POST, "/api/customs/calculate").permitAll();
                auth.requestMatchers(HttpMethod.POST, "/api/customs/preview").hasAnyRole("DEALER", "ADMIN");
                auth.requestMatchers(HttpMethod.GET, "/media/files/**").permitAll();
                auth.requestMatchers(HttpMethod.HEAD, "/media/files/**").permitAll();
                auth.requestMatchers("/api/dashboard/**").hasRole("DEALER");
                auth.requestMatchers("/api/account/**").hasAnyRole("BUYER", "DEALER", "ADMIN");
                // Presign/confirm/draft are open to anonymous guests filling out create-listing
                // before the publish-time OTP step — MediaService itself enforces the real
                // scoping (userId- or draftId-prefixed storage keys, IP rate limiting on draft
                // minting) rather than a role check here. See MediaPresignController.
                auth.requestMatchers("/api/media/draft", "/api/media/presign", "/api/media/confirm", "/api/media/photos", "/api/media/discard").permitAll();
                auth.requestMatchers(HttpMethod.PUT, "/api/media/local/**").permitAll();
                if (prod) {
                    auth.requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").denyAll();
                } else {
                    auth.requestMatchers("/v3/api-docs/**", "/swagger-ui/**", "/swagger-ui.html").permitAll();
                }
                auth.requestMatchers("/ws/**").permitAll();
                auth.requestMatchers("/api/admin/**").hasRole("ADMIN");
                // Load balancer / EB health checks hit this without credentials. /info is build
                // metadata (git commit, branch, build time) — not sensitive, useful to confirm
                // what's actually deployed. Everything else under /actuator is already off by
                // the exposure list in application.properties; deny it here too in prod as
                // defense in depth. The /api/actuator/* pair is PublicHealthController — same
                // data, reachable through the public domain's /api proxy, which the plain
                // /actuator/* path (below) isn't.
                auth.requestMatchers("/actuator/health", "/actuator/health/**", "/actuator/info").permitAll();
                auth.requestMatchers("/api/actuator/health", "/api/actuator/info").permitAll();
                if (prod) {
                    auth.requestMatchers("/actuator/**").denyAll();
                }
                auth.anyRequest().authenticated();
            })
            .addFilterBefore(jwtAuthFilter, UsernamePasswordAuthenticationFilter.class);

        return http.build();
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource() {
        CorsConfiguration config = new CorsConfiguration();
        config.setAllowedOrigins(
                Arrays.stream(allowedOrigins.split(","))
                        .map(String::trim)
                        .filter(s -> !s.isEmpty())
                        .toList()
        );
        if (allowedOriginPatterns != null && !allowedOriginPatterns.isBlank()) {
            config.setAllowedOriginPatterns(
                    Arrays.stream(allowedOriginPatterns.split(","))
                            .map(String::trim)
                            .filter(s -> !s.isEmpty())
                            .toList()
            );
        }
        config.setAllowedMethods(List.of("GET", "POST", "PUT", "DELETE", "PATCH", "OPTIONS"));
        config.setAllowedHeaders(List.of("*"));
        config.setExposedHeaders(List.of("X-XSRF-TOKEN"));
        config.setAllowCredentials(true);
        config.setMaxAge(3600L);

        UrlBasedCorsConfigurationSource source = new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/api/**", config);
        return source;
    }

    private static String normalizeSameSite(String sameSite, boolean secure) {
        if (sameSite == null || sameSite.isBlank()) return "Lax";
        String s = sameSite.trim();
        if ("none".equalsIgnoreCase(s)) {
            // Browser + Spring ResponseCookie require Secure when SameSite=None.
            return secure ? "None" : "Lax";
        }
        if ("strict".equalsIgnoreCase(s)) return "Strict";
        return "Lax";
    }

    /**
     * Cookie double-submit CSRF for SPAs: force cookie write on every request and resolve
     * the raw cookie/header value (no XOR masking).
     */
    static final class SpaCsrfTokenRequestHandler implements CsrfTokenRequestHandler {
        private final CsrfTokenRequestAttributeHandler delegate = new CsrfTokenRequestAttributeHandler();

        SpaCsrfTokenRequestHandler() {
            // Ensure CookieCsrfTokenRepository loads/writes on every request for SPAs.
            delegate.setCsrfRequestAttributeName(null);
        }

        @Override
        public void handle(HttpServletRequest request, HttpServletResponse response, Supplier<CsrfToken> csrfToken) {
            delegate.handle(request, response, csrfToken);
            csrfToken.get();
        }

        @Override
        public String resolveCsrfTokenValue(HttpServletRequest request, CsrfToken csrfToken) {
            return delegate.resolveCsrfTokenValue(request, csrfToken);
        }
    }
}
