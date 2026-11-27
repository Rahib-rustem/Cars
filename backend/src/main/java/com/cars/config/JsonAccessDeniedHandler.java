package com.cars.config;

import com.cars.common.ErrorCode;
import com.cars.common.ErrorResponseWriter;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.web.access.AccessDeniedHandler;
import org.springframework.security.web.csrf.CsrfException;
import org.springframework.security.web.csrf.MissingCsrfTokenException;
import org.springframework.stereotype.Component;

import java.io.IOException;
import java.util.Arrays;

/**
 * 403 answers for Spring Security refusals.
 *
 * <p>Before 2026-11-26 (R3) every refusal — a stale CSRF token included — answered the same silent
 * {@code auth.forbidden}: nothing was logged, and a user whose page had only gone stale read
 * "you do not have permission". A CSRF refusal now answers {@code auth.csrf_invalid} and both kinds
 * are logged with method, path and the reason (no token values).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class JsonAccessDeniedHandler implements AccessDeniedHandler {

    static final String CSRF_COOKIE = "XSRF-TOKEN";
    static final String CSRF_HEADER = "X-XSRF-TOKEN";

    private final ErrorResponseWriter errorResponseWriter;

    @Override
    public void handle(
            HttpServletRequest request,
            HttpServletResponse response,
            AccessDeniedException accessDeniedException
    ) throws IOException {
        if (accessDeniedException instanceof CsrfException) {
            log.warn("CSRF refused {} {} — {} (header {}, cookie {})",
                    request.getMethod(), request.getRequestURI(),
                    accessDeniedException instanceof MissingCsrfTokenException ? "no token" : "token mismatch",
                    present(request.getHeader(CSRF_HEADER)), hasCookie(request) ? "present" : "absent");
            errorResponseWriter.write(response, HttpServletResponse.SC_FORBIDDEN, ErrorCode.AUTH_CSRF_INVALID);
            return;
        }
        log.info("Access denied {} {}: {}", request.getMethod(), request.getRequestURI(),
                accessDeniedException.getMessage());
        errorResponseWriter.write(response, HttpServletResponse.SC_FORBIDDEN, ErrorCode.AUTH_FORBIDDEN);
    }

    private static String present(String value) {
        return value == null || value.isBlank() ? "absent" : "present";
    }

    private static boolean hasCookie(HttpServletRequest request) {
        Cookie[] cookies = request.getCookies();
        return cookies != null && Arrays.stream(cookies).anyMatch(c -> CSRF_COOKIE.equals(c.getName()));
    }
}
