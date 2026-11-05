package com.cars.common;

import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** The key every auth rate limit uses (OTP per IP, login per IP) — FLOW.md §5, §8. */
class ClientIpTest {

    private static MockHttpServletRequest request(String remote, String forwarded) {
        MockHttpServletRequest r = new MockHttpServletRequest();
        r.setRemoteAddr(remote);
        if (forwarded != null) r.addHeader("X-Forwarded-For", forwarded);
        return r;
    }

    @Test
    void publicPeer_wins_overAnyForwardedHeader() {
        assertEquals("81.21.1.1", ClientIp.from(request("81.21.1.1", "1.2.3.4")),
                "a client talking to us directly cannot pick its own rate-limit key");
    }

    @Test
    void privatePeer_takesTheFirstForwardedAddress() {
        assertEquals("1.2.3.4", ClientIp.from(request("10.0.0.5", "1.2.3.4, 10.0.0.9")));
        assertEquals("1.2.3.4", ClientIp.from(request("127.0.0.1", " 1.2.3.4 ")));
        assertEquals("1.2.3.4", ClientIp.from(request("172.20.0.3", "1.2.3.4")));
    }

    @Test
    void privatePeer_withoutHeader_isThePeer() {
        assertEquals("192.168.1.10", ClientIp.from(request("192.168.1.10", null)));
        assertEquals("", ClientIp.from(null));
    }

    @Test
    void privateRanges() {
        for (String ip : new String[]{"localhost", "127.0.0.1", "::1", "0:0:0:0:0:0:0:1", "10.1.2.3",
                "192.168.0.1", "169.254.1.1", "172.16.0.1", "172.31.255.255"}) {
            assertTrue(ClientIp.isPrivateOrLocal(ip), ip);
        }
        for (String ip : new String[]{"172.15.0.1", "172.32.0.1", "8.8.8.8", "100.64.0.1"}) {
            assertFalse(ClientIp.isPrivateOrLocal(ip), ip);
        }
    }
}
