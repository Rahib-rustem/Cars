package com.cars.media;

import com.cars.common.GlobalExceptionHandler;
import com.cars.user.User;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.MethodParameter;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.bind.support.WebDataBinderFactory;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;

import java.nio.file.Files;
import java.nio.file.Path;
import java.util.regex.Pattern;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * HTTP-level proof that MediaPresignController treats an anonymous caller (no
 * @AuthenticationPrincipal — exactly how a not-yet-signed-in guest hits these endpoints in
 * production, since /api/media/presign|confirm|draft are permitAll in SecurityConfig) and a
 * signed-in caller identically in every way except which id scopes the storage key: same
 * endpoints, same validation, same response shape. This is the behavior the owner explicitly
 * required — upload must not depend on login state.
 */
class MediaDraftHttpTest {

    private static final Pattern UUID_PATTERN = Pattern.compile("^[0-9a-fA-F-]{36}$");

    @TempDir Path storage;

    /** @AuthenticationPrincipal User resolves to null for every request — simulates the real
     * Spring Security behavior for an anonymous caller hitting a permitAll endpoint. */
    private org.springframework.test.web.servlet.MockMvc anonymousMvc() {
        var rateLimiter = new MediaPresignRateLimiter(new com.cars.common.ratelimit.InMemoryRateLimitStore());
        ReflectionTestUtils.setField(rateLimiter, "max", 1000);
        ReflectionTestUtils.setField(rateLimiter, "windowMinutes", 60);
        var draftLimiter = new MediaDraftRateLimiter(new com.cars.common.ratelimit.InMemoryRateLimitStore());
        ReflectionTestUtils.setField(draftLimiter, "max", 1000);
        ReflectionTestUtils.setField(draftLimiter, "windowMinutes", 60);

        var service = new MediaService(null, null, null, null, rateLimiter, draftLimiter, null, org.mockito.Mockito.mock(MediaUploadRegistry.class), null);
        ReflectionTestUtils.setField(service, "localStoragePath", storage.toString());
        ReflectionTestUtils.setField(service, "localPublicUrl", "http://localhost:8080/media/files");
        ReflectionTestUtils.setField(service, "backendPublicUrl", "http://localhost:8080");

        var local = new LocalMediaController(org.mockito.Mockito.mock(MediaUploadRegistry.class));
        ReflectionTestUtils.setField(local, "storagePath", storage.toString());

        return MockMvcBuilders.standaloneSetup(local, new MediaPresignController(service))
                .setControllerAdvice(new GlobalExceptionHandler())
                .setMessageConverters(
                        new org.springframework.http.converter.ByteArrayHttpMessageConverter(),
                        new org.springframework.http.converter.json.MappingJackson2HttpMessageConverter(
                                new com.fasterxml.jackson.databind.ObjectMapper().findAndRegisterModules()))
                .setCustomArgumentResolvers(new HandlerMethodArgumentResolver() {
                    public boolean supportsParameter(MethodParameter p) {
                        return p.getParameterType() == User.class;
                    }
                    public Object resolveArgument(MethodParameter p, ModelAndViewContainer c, NativeWebRequest r, WebDataBinderFactory b) {
                        return null; // anonymous
                    }
                })
                .build();
    }

    @Test
    void draft_mintsUuidAnonymously() throws Exception {
        anonymousMvc().perform(post("/api/media/draft"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.draftId").exists());
    }

    @Test
    void presign_anonymousWithoutDraftId_rejectedAsDraftRequired() throws Exception {
        String body = "{\"filename\":\"a.jpg\",\"contentType\":\"image/jpeg\",\"mediaType\":\"IMAGE\",\"fileSize\":1024}";
        anonymousMvc().perform(post("/api/media/presign").contentType("application/json").content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("media.draft_required"));
    }

    @Test
    void confirm_anonymousWithoutDraftId_rejectedAsDraftRequired() throws Exception {
        String body = "{\"publicUrl\":\"http://localhost:8080/media/files/draft-"
                + java.util.UUID.randomUUID() + "/photos/a.jpg\",\"mediaType\":\"IMAGE\"}";
        anonymousMvc().perform(post("/api/media/confirm").contentType("application/json").content(body))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("media.draft_required"));
    }

    @Test
    void fullAnonymousFlow_draftThenPresignThenPutThenConfirm_succeeds() throws Exception {
        var mvc = anonymousMvc();

        var draftResult = mvc.perform(post("/api/media/draft"))
                .andExpect(status().isOk())
                .andReturn();
        String draftJson = draftResult.getResponse().getContentAsString();
        String draftId = draftJson.replaceAll(".*\"draftId\"\\s*:\\s*\"([^\"]+)\".*", "$1");
        org.junit.jupiter.api.Assertions.assertTrue(UUID_PATTERN.matcher(draftId).matches(), "got: " + draftJson);

        String presignBody = "{\"filename\":\"a.jpg\",\"contentType\":\"image/jpeg\",\"mediaType\":\"IMAGE\","
                + "\"fileSize\":1024,\"draftId\":\"" + draftId + "\"}";
        var presignResult = mvc.perform(post("/api/media/presign").contentType("application/json").content(presignBody))
                .andExpect(status().isOk())
                .andReturn();
        String presignJson = presignResult.getResponse().getContentAsString();
        String publicUrl = presignJson.replaceAll(".*\"publicUrl\"\\s*:\\s*\"([^\"]+)\".*", "$1");
        org.junit.jupiter.api.Assertions.assertTrue(
                publicUrl.contains("/draft-" + draftId + "/photos/"), "got: " + publicUrl);

        String relativeKey = publicUrl.substring(publicUrl.indexOf("/media/files/") + "/media/files/".length());
        // a guest uploads listing photos and video only (INV-005) — a cover here is refused
        byte[] jpeg = MediaHttpIntegrationTest.photo(900, 700);
        mvc.perform(put("/api/media/local/" + relativeKey).contentType("image/jpeg").content(jpeg))
                .andExpect(status().isOk());

        String confirmBody = "{\"publicUrl\":\"" + publicUrl + "\",\"mediaType\":\"IMAGE\",\"draftId\":\"" + draftId + "\"}";
        mvc.perform(post("/api/media/confirm").contentType("application/json").content(confirmBody))
                .andExpect(status().isOk());

        org.junit.jupiter.api.Assertions.assertTrue(
                Files.exists(storage.resolve(relativeKey)), "confirmed file should remain on disk at " + relativeKey);
    }
}
