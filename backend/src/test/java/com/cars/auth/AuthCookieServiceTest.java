package com.cars.auth;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/** Cookie attributes for every app.cookie.* combination (FLOW.md §4). */
class AuthCookieServiceTest {

    private static AuthCookieService service(String domain, boolean secure, String sameSite) {
        AuthCookieService s = new AuthCookieService();
        ReflectionTestUtils.setField(s, "cookieDomain", domain);
        ReflectionTestUtils.setField(s, "cookieSecure", secure);
        ReflectionTestUtils.setField(s, "cookieSameSite", sameSite);
        ReflectionTestUtils.setField(s, "jwtExpirationMs", 900_000L);
        ReflectionTestUtils.setField(s, "refreshExpirationMs", 2_592_000_000L);
        return s;
    }

    private static List<String> written(AuthCookieService s) {
        MockHttpServletResponse response = new MockHttpServletResponse();
        s.setSessionCookies(response, "access-value", "refresh-value");
        return response.getHeaders("Set-Cookie");
    }

    @Test
    void defaults_httpOnly_lax_notSecure_accessAtRoot_refreshNarrowedToApiAuth() {
        List<String> cookies = written(service("", false, "Lax"));
        assertTrue(cookies.get(0).startsWith("ACCESS_TOKEN=access-value; Path=/; Max-Age=900;"), cookies.get(0));
        assertTrue(cookies.get(0).contains("HttpOnly") && cookies.get(0).contains("SameSite=Lax"));
        assertTrue(!cookies.get(0).contains("Secure") && !cookies.get(0).contains("Domain="));
        assertTrue(cookies.get(1).startsWith("REFRESH_TOKEN=refresh-value; Path=/api/auth; Max-Age=2592000"));
        assertTrue(cookies.get(1).contains("HttpOnly"));
    }

    @Test
    void sameSiteNone_onlyWithSecure_otherwiseFallsBackToLax() {
        assertTrue(written(service("", true, "None")).get(0).contains("SameSite=None"));
        assertTrue(written(service("", true, "None")).get(0).contains("Secure"));
        assertTrue(written(service("", false, "none")).get(0).contains("SameSite=Lax"),
                "browsers reject SameSite=None without Secure");
        assertTrue(written(service("", false, "STRICT")).get(0).contains("SameSite=Strict"));
        assertTrue(written(service("", false, "")).get(0).contains("SameSite=Lax"));
        assertTrue(written(service("", false, "bogus")).get(0).contains("SameSite=Lax"));
    }

    @Test
    void domain_isAppliedTrimmed() {
        assertTrue(written(service("  .avtoline.az ", true, "Lax")).get(0).contains("Domain=.avtoline.az"));
    }

    @Test
    void clear_expiresBothOnTheSamePaths() {
        MockHttpServletResponse response = new MockHttpServletResponse();
        service("", false, "Lax").clearSessionCookies(response);
        List<String> cookies = response.getHeaders("Set-Cookie");
        assertTrue(cookies.get(0).startsWith("ACCESS_TOKEN=; Path=/; Max-Age=0"));
        assertTrue(cookies.get(1).startsWith("REFRESH_TOKEN=; Path=/api/auth; Max-Age=0"));
    }

    @Test
    void read_blankOrMissingCookie_isNull() {
        AuthCookieService s = service("", false, "Lax");
        MockHttpServletRequest none = new MockHttpServletRequest();
        assertNull(s.readAccessToken(none));
        MockHttpServletRequest blank = new MockHttpServletRequest();
        blank.setCookies(new Cookie("ACCESS_TOKEN", " "), new Cookie("REFRESH_TOKEN", "r"));
        assertNull(s.readAccessToken(blank));
        assertEquals("r", s.readRefreshToken(blank));
    }
}
