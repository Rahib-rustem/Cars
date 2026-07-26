package com.cars.common;

import jakarta.servlet.http.HttpServletRequest;

/**
 * Client IP for rate limits. Prefer container/proxy {@link HttpServletRequest#getRemoteAddr()}
 * when Spring ForwardedHeaderFilter is configured with trusted proxies.
 * Only fall back to X-Forwarded-For when remote addr is a private/local hop (typical local/dev).
 */
public final class ClientIp {

    private ClientIp() {}

    public static String from(HttpServletRequest request) {
        if (request == null) {
            return "";
        }
        String remote = request.getRemoteAddr();
        if (remote != null && !remote.isBlank() && !isPrivateOrLocal(remote)) {
            return remote.trim();
        }
        String forwarded = request.getHeader("X-Forwarded-For");
        if (forwarded != null && !forwarded.isBlank()) {
            return forwarded.split(",")[0].trim();
        }
        return remote == null ? "" : remote.trim();
    }

    static boolean isPrivateOrLocal(String ip) {
        String h = ip.trim().toLowerCase();
        if (h.equals("localhost") || h.equals("127.0.0.1") || h.equals("::1") || h.equals("0:0:0:0:0:0:0:1")) {
            return true;
        }
        if (h.startsWith("10.") || h.startsWith("192.168.") || h.startsWith("169.254.")) {
            return true;
        }
        return h.matches("172\\.(1[6-9]|2[0-9]|3[0-1])\\..*");
    }
}
