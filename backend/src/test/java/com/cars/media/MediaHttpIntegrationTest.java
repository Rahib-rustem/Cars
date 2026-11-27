package com.cars.media;

import com.cars.auth.JwtUtil;
import com.cars.car.CarCondition;
import com.cars.car.CarResponse;
import com.cars.car.CarService;
import com.cars.car.CreateCarRequest;
import com.cars.car.FuelType;
import com.cars.car.Transmission;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.dealer.Dealer;
import com.cars.dealer.DealerBusinessType;
import com.cars.dealer.DealerRepository;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Disabled;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;
import java.util.concurrent.atomic.AtomicInteger;

import static org.junit.jupiter.api.Assertions.assertArrayEquals;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/**
 * Media over real HTTP: the full Spring Security filter chain (real CSRF cookie, JwtAuthFilter,
 * SecurityConfig rules), real controllers incl. the local PUT endpoint, real PostgreSQL
 * (Testcontainers, test profile), and an isolated storage directory (never ./data/uploads).
 * Case IDs in docs/flows/media/CASES.md point at the test names here.
 *
 * CSRF is the real thing (see AuthHttpIntegrationTest's class comment for why spring-security-
 * test's csrf() post-processor is not used); this class has its own context (marker property +
 * small rate-limit quotas) so its limits are observable over HTTP.
 *
 * Tests named *_BUG are expected-behaviour tests for open security bugs (🐞 in CASES.md,
 * FLOW-HEALTH.md). They were run once with @Disabled deactivated and seen failing; remove the
 * annotation together with the fix.
 */
@SpringBootTest(properties = {
        "media.test.context=http-real-csrf",
        "app.media.draft.ip-max=12",
        "app.media.presign.user-max=8",
        "app.media.video-compress-enabled=false"
})
@AutoConfigureMockMvc
class MediaHttpIntegrationTest {

    private static final Path STORAGE;
    private static final String PUBLIC_PREFIX = "http://localhost:8080/media/files/";
    private static final AtomicInteger IP_COUNTER = new AtomicInteger(1);

    static {
        try {
            STORAGE = Files.createTempDirectory("media-http-it-");
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    @DynamicPropertySource
    static void storage(DynamicPropertyRegistry registry) {
        registry.add("app.media.local.storage-path", STORAGE::toString);
        registry.add("app.media.local.public-url", () -> "http://localhost:8080/media/files");
    }

    @Autowired private MockMvc mockMvc;
    @Autowired private JwtUtil jwtUtil;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private CarService carService;
    @Autowired private MediaService mediaService;
    @Autowired private OrphanedMediaCleanupJob cleanupJob;
    @Autowired private JdbcTemplate jdbcTemplate;
    @Autowired private ObjectMapper objectMapper;
    @Autowired private org.springframework.core.env.Environment environment;

    @MockitoBean
    private com.cars.ai.ListingModerationService listingModerationService;

    private final List<Long> userIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long id : userIds) {
            jdbcTemplate.update("DELETE FROM car_media WHERE car_id IN (SELECT id FROM cars WHERE owner_id = ?)", id);
            jdbcTemplate.update("DELETE FROM cars WHERE owner_id = ?", id);
            jdbcTemplate.update("DELETE FROM business_applications WHERE user_id = ?", id);
            jdbcTemplate.update("DELETE FROM dealers WHERE user_id = ?", id);
            jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", id);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", id);
        }
        userIds.clear();
        ReflectionTestUtils.setField(cleanupJob, "enabled", false);
        ReflectionTestUtils.setField(cleanupJob, "dryRun", true);
        ReflectionTestUtils.setField(cleanupJob, "graceHours", 48);
    }

    // ─── helpers ────────────────────────────────────────────────────────────

    /** Public-looking unique client IP — MockMvc's peer is 127.0.0.1 (private), so ClientIp takes
     * X-Forwarded-For; unique per caller keeps the per-IP draft limiter out of unrelated tests. */
    private static String newIp() {
        return "203.0." + (IP_COUNTER.incrementAndGet() % 250) + "." + ThreadLocalRandom.current().nextInt(1, 250);
    }

    private RequestPostProcessor csrf() throws Exception {
        Cookie token = mockMvc.perform(get("/api/auth/csrf")).andReturn().getResponse().getCookie("XSRF-TOKEN");
        assertNotNull(token, "GET /api/auth/csrf must set XSRF-TOKEN");
        return request -> {
            Cookie[] existing = request.getCookies() == null ? new Cookie[0] : request.getCookies();
            Cookie[] all = Arrays.copyOf(existing, existing.length + 1);
            all[existing.length] = token;
            request.setCookies(all);
            request.addHeader("X-XSRF-TOKEN", token.getValue());
            return request;
        };
    }

    private static RequestPostProcessor ip(String ip) {
        return request -> {
            request.addHeader("X-Forwarded-For", ip);
            return request;
        };
    }

    private User newUser(Role role) {
        User user = userRepository.save(User.builder()
                .email("media-http-" + System.nanoTime() + "@example.com")
                .firstName("Media").lastName("Http")
                .phone("+99455" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .password("")
                .role(role)
                .enabled(true)
                .build());
        userIds.add(user.getId());
        return user;
    }

    private Cookie session(User user) {
        String token = jwtUtil.generateToken(org.springframework.security.core.userdetails.User
                .withUsername(user.getEmail()).password("{noop}")
                .authorities("ROLE_" + user.getRole().name()).build(), user.getId());
        return new Cookie("ACCESS_TOKEN", token);
    }

    private String bearer(User user) {
        return "Bearer " + session(user).getValue();
    }

    private MockHttpServletRequestBuilder json(MockHttpServletRequestBuilder builder, Object body) throws Exception {
        return builder.contentType(MediaType.APPLICATION_JSON).content(objectMapper.writeValueAsString(body));
    }

    private static Map<String, Object> presignBody(String contentType, String mediaType, long size) {
        Map<String, Object> body = new HashMap<>();
        body.put("filename", "file");
        body.put("contentType", contentType);
        body.put("mediaType", mediaType);
        body.put("fileSize", size);
        return body;
    }

    private JsonNode body(MvcResult result) throws Exception {
        return objectMapper.readTree(result.getResponse().getContentAsString());
    }

    private static Path stored(String publicUrl) {
        return STORAGE.resolve(publicUrl.substring(PUBLIC_PREFIX.length()));
    }

    private static String relativeKey(String publicUrl) {
        return publicUrl.substring(PUBLIC_PREFIX.length());
    }

    /** A detailed (not blurry/flat), unique photo — passes MediaImageQualityProbe. */
    static byte[] photo(int width, int height) throws Exception {
        int seed = ThreadLocalRandom.current().nextInt(1, 200);
        BufferedImage img = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        for (int y = 0; y < height; y++) {
            for (int x = 0; x < width; x++) {
                img.setRGB(x, y, ((x * 31 + y * 17 + seed) % 255 << 16) | ((x * 7 + seed) % 255 << 8) | ((y * 13) % 255));
            }
        }
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        ImageIO.write(img, "jpg", out);
        return out.toByteArray();
    }

    private String mintDraft(String ip) throws Exception {
        MvcResult res = mockMvc.perform(post("/api/media/draft").with(csrf()).with(ip(ip)))
                .andExpect(status().isOk()).andReturn();
        return body(res).get("draftId").asText();
    }

    /** presign → local PUT → confirm, as the signed-in browser does it. Returns the public URL. */
    private String uploadAsUser(User user, byte[] bytes, String uploadKey) throws Exception {
        Map<String, Object> req = presignBody("image/jpeg", "IMAGE", bytes.length);
        if (uploadKey != null) req.put("uploadKey", uploadKey);
        JsonNode presigned = body(mockMvc.perform(json(post("/api/media/presign"), req)
                        .cookie(session(user)).with(csrf()))
                .andExpect(status().isOk()).andReturn());
        String publicUrl = presigned.get("publicUrl").asText();
        mockMvc.perform(put("/api/media/local/" + relativeKey(publicUrl))
                        .contentType("image/jpeg").content(bytes).cookie(session(user)).with(csrf()))
                .andExpect(status().isOk());
        mockMvc.perform(json(post("/api/media/confirm"), Map.of("publicUrl", publicUrl, "mediaType", "IMAGE"))
                        .cookie(session(user)).with(csrf()))
                .andExpect(status().isOk());
        return publicUrl;
    }

    /** draft → presign → local PUT → confirm, as an anonymous guest does it. */
    private String uploadAsGuest(String draftId, String ip, byte[] bytes) throws Exception {
        Map<String, Object> req = presignBody("image/jpeg", "IMAGE", bytes.length);
        req.put("draftId", draftId);
        JsonNode presigned = body(mockMvc.perform(json(post("/api/media/presign"), req).with(csrf()).with(ip(ip)))
                .andExpect(status().isOk()).andReturn());
        String publicUrl = presigned.get("publicUrl").asText();
        mockMvc.perform(put("/api/media/local/" + relativeKey(publicUrl))
                        .contentType("image/jpeg").content(bytes).with(csrf()))
                .andExpect(status().isOk());
        mockMvc.perform(json(post("/api/media/confirm"),
                        Map.of("publicUrl", publicUrl, "mediaType", "IMAGE", "draftId", draftId))
                        .with(csrf()).with(ip(ip)))
                .andExpect(status().isOk());
        return publicUrl;
    }

    private CreateCarRequest listing(List<String> imageUrls) {
        CreateCarRequest request = new CreateCarRequest();
        request.setMake("Hyundai");
        request.setModel("Media Test");
        request.setYear(2010 + ThreadLocalRandom.current().nextInt(14));
        request.setPrice(BigDecimal.valueOf(10000 + ThreadLocalRandom.current().nextInt(30000)));
        request.setMileage(ThreadLocalRandom.current().nextInt(1000, 250000));
        request.setColor("Ağ");
        request.setFuelType(FuelType.GASOLINE);
        request.setTransmission(Transmission.AUTOMATIC);
        request.setCondition(CarCondition.USED);
        request.setLocation("Bakı");
        request.setContactName("Media Tester");
        request.setContactPhone("+994551234567");
        request.setImageUrls(imageUrls);
        return request;
    }

    private List<String> threeUserPhotos(User user) throws Exception {
        List<String> urls = new ArrayList<>();
        for (int i = 0; i < 3; i++) urls.add(uploadAsUser(user, photo(900, 700), null));
        return urls;
    }

    // ─── /api/media/photos — the raw photo in one request ──────────────────

    private static Path userPhotos(User user) {
        return STORAGE.resolve(user.getId() + "/photos");
    }

    private static long filesIn(Path dir) throws Exception {
        if (!Files.isDirectory(dir)) return 0;
        try (var files = Files.list(dir)) {
            return files.count();
        }
    }

    @Test
    void photos_signedIn_rawSixteenByNine_isStoredInTheListingPhotoStandard_andAnswersItsSize() throws Exception {
        User user = newUser(Role.BUYER);
        JsonNode answer = body(mockMvc.perform(post("/api/media/photos").contentType("image/jpeg")
                        .content(photo(1920, 1080)).cookie(session(user)).with(csrf()))
                .andExpect(status().isOk()).andReturn());
        String url = answer.get("publicUrl").asText();
        assertTrue(url.startsWith(PUBLIC_PREFIX + user.getId() + "/photos/"), url);
        assertEquals(1024, answer.get("width").asInt());
        assertEquals(576, answer.get("height").asInt());
        BufferedImage storedImage = ImageIO.read(stored(url).toFile());
        assertEquals(1024, storedImage.getWidth());
        assertEquals(576, storedImage.getHeight());
        assertEquals("CONFIRMED", jdbcTemplate.queryForObject(
                "SELECT status FROM media_uploads WHERE storage_key = ?", String.class, relativeKey(url)));
    }

    @Test
    void photos_signedIn_threeUploads_attachToAListing() throws Exception {
        User user = newUser(Role.BUYER);
        List<String> urls = new ArrayList<>();
        for (int i = 0; i < 3; i++) {
            urls.add(body(mockMvc.perform(post("/api/media/photos").contentType("image/jpeg")
                            .content(photo(900, 700)).cookie(session(user)).with(csrf()))
                    .andExpect(status().isOk()).andReturn()).get("publicUrl").asText());
        }
        CarResponse car = carService.createCar(listing(urls), user.getId());
        assertEquals(urls, jdbcTemplate.queryForList(
                "SELECT url FROM car_media WHERE car_id = ? ORDER BY display_order", String.class, car.getId()));
    }

    @Test
    void photos_guest_draftScopedKey_withoutOrWithABadDraftId400() throws Exception {
        String ip = newIp();
        String draftId = mintDraft(ip);
        String url = body(mockMvc.perform(post("/api/media/photos").param("draftId", draftId)
                        .contentType("image/jpeg").content(photo(900, 700)).with(csrf()).with(ip(ip)))
                .andExpect(status().isOk()).andReturn()).get("publicUrl").asText();
        assertTrue(url.startsWith(PUBLIC_PREFIX + "draft-" + draftId + "/photos/"), url);
        assertTrue(Files.exists(stored(url)));

        mockMvc.perform(post("/api/media/photos").contentType("image/jpeg").content(photo(900, 700))
                        .with(csrf()).with(ip(ip)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.draft_required"));
        mockMvc.perform(post("/api/media/photos").param("draftId", "../../1/photos")
                        .contentType("image/jpeg").content(photo(900, 700)).with(csrf()).with(ip(ip)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.draft_required"));
    }

    @Test
    void photos_withoutCsrf_isForbidden() throws Exception {
        User user = newUser(Role.BUYER);
        mockMvc.perform(post("/api/media/photos").contentType("image/jpeg").content(photo(900, 700))
                        .cookie(session(user)))
                .andExpect(status().isForbidden());
        assertEquals(0, filesIn(userPhotos(user)));
    }

    @Test
    void photos_overTenMegabytes_isRefused_andNothingIsStored() throws Exception {
        User user = newUser(Role.BUYER);
        byte[] big = new byte[(int) ListingMediaLimits.MAX_IMAGE_BYTES + 1];
        byte[] jpeg = photo(900, 700);
        System.arraycopy(jpeg, 0, big, 0, jpeg.length);
        mockMvc.perform(post("/api/media/photos").contentType("image/jpeg").content(big)
                        .cookie(session(user)).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.image_too_large"));
        assertEquals(0, filesIn(userPhotos(user)));
    }

    @Test
    void photos_notAPhoto_orTooSmall_isRefused_andNothingIsKept() throws Exception {
        User user = newUser(Role.BUYER);
        mockMvc.perform(post("/api/media/photos").contentType("image/jpeg").content("not a photo".getBytes())
                        .cookie(session(user)).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.unsupported_type"));
        mockMvc.perform(post("/api/media/photos").contentType("image/jpeg").content(photo(600, 400))
                        .cookie(session(user)).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.image_dimensions"));
        assertEquals(0, filesIn(userPhotos(user)), "a refused photo is deleted from storage");
        assertEquals(0, jdbcTemplate.queryForObject(
                "SELECT count(*) FROM media_uploads WHERE owner_user_id = ?", Integer.class, user.getId()));
    }

    @Test
    void photos_mobile_signedIn_orGuestWithADraft_bothStoredInTheStandard() throws Exception {
        // before 2026-11-02 the app path was Bearer-only: a guest could not upload from the app at all
        User user = newUser(Role.BUYER);
        JsonNode answer = body(mockMvc.perform(post("/api/mobile/v1/media/photos").contentType("image/jpeg")
                        .content(photo(1920, 1080)).header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andReturn());
        assertEquals(576, answer.get("height").asInt());

        String ip = newIp();
        mockMvc.perform(post("/api/mobile/v1/media/photos").contentType("image/jpeg").content(photo(900, 700)).with(ip(ip)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("media.draft_required"));
        String draftId = body(mockMvc.perform(post("/api/mobile/v1/media/draft").with(ip(ip)))
                .andExpect(status().isOk()).andReturn()).get("draftId").asText();
        JsonNode guest = body(mockMvc.perform(post("/api/mobile/v1/media/photos").param("draftId", draftId)
                        .contentType("image/jpeg").content(photo(1920, 1080)).with(ip(ip)))
                .andExpect(status().isOk()).andReturn());
        assertTrue(guest.get("publicUrl").asText().startsWith(PUBLIC_PREFIX + "draft-" + draftId + "/photos/"));
        assertEquals(576, guest.get("height").asInt(), "a guest's photo gets the same stored standard");
    }

    // ─── /api/media/draft ───────────────────────────────────────────────────

    @Test
    void draft_anonymousWithCsrf_mintsAUuid_withoutCsrf403() throws Exception {
        String ip = newIp();
        String draftId = mintDraft(ip);
        assertTrue(draftId.matches("^[0-9a-f-]{36}$"), draftId);
        assertFalse(draftId.equals(mintDraft(ip)), "every call mints a new draft");

        mockMvc.perform(post("/api/media/draft").with(ip(newIp())))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.code").value("auth.csrf_invalid"));
    }

    @Test
    void draft_perIpLimit_isShared_byMintPresign_butNotConfirm() throws Exception {
        String ip = newIp();
        String draftId = mintDraft(ip); // 1
        byte[] bytes = photo(800, 700);
        String url = uploadAsGuest(draftId, ip, bytes); // presign 2, confirm not counted
        for (int i = 3; i <= 12; i++) {
            mintDraft(ip);
        }
        // 12 activities recorded (1 mint + 1 presign + 10 mints) → the 13th is blocked, for both
        mockMvc.perform(post("/api/media/draft").with(csrf()).with(ip(ip)))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("media.draft_rate_limit"));
        Map<String, Object> req = presignBody("image/jpeg", "IMAGE", 1000);
        req.put("draftId", draftId);
        mockMvc.perform(json(post("/api/media/presign"), req).with(csrf()).with(ip(ip)))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("media.draft_rate_limit"));
        // confirm is NOT limited (MediaDraftRateLimiter's javadoc says it is — FLOW.md §9)
        mockMvc.perform(json(post("/api/media/confirm"),
                        Map.of("publicUrl", url, "mediaType", "IMAGE", "draftId", draftId))
                        .with(csrf()).with(ip(ip)))
                .andExpect(status().isOk());
        // another IP is unaffected
        mintDraft(newIp());
    }

    // ─── /api/media/presign ────────────────────────────────────────────────

    @Test
    void presign_signedIn_userScopedKey_trustedExtension_localUploadUrl() throws Exception {
        User user = newUser(Role.BUYER);
        JsonNode res = body(mockMvc.perform(json(post("/api/media/presign"), presignBody("image/png", "IMAGE", 2048))
                        .cookie(session(user)).with(csrf()))
                .andExpect(status().isOk()).andReturn());
        String publicUrl = res.get("publicUrl").asText();
        assertTrue(publicUrl.matches("^" + PUBLIC_PREFIX + user.getId() + "/photos/[0-9a-f-]{36}\\.png$"), publicUrl);
        assertEquals("http://localhost:8080/api/media/local/" + relativeKey(publicUrl), res.get("uploadUrl").asText());

        JsonNode video = body(mockMvc.perform(json(post("/api/media/presign"), presignBody("video/quicktime", "VIDEO", 2048))
                        .cookie(session(user)).with(csrf()))
                .andExpect(status().isOk()).andReturn());
        assertTrue(video.get("publicUrl").asText().contains("/" + user.getId() + "/videos/"));
        assertTrue(video.get("publicUrl").asText().endsWith(".mov"));
    }

    @Test
    void presign_withoutCsrf_isForbidden_evenSignedIn() throws Exception {
        User user = newUser(Role.BUYER);
        mockMvc.perform(json(post("/api/media/presign"), presignBody("image/jpeg", "IMAGE", 1000)).cookie(session(user)))
                .andExpect(status().isForbidden());
    }

    @Test
    void presign_validation_requiredFields_typeSizeAndDraftFormat() throws Exception {
        User user = newUser(Role.BUYER);
        Cookie s = session(user);
        Map<String, Object> missingSize = presignBody("image/jpeg", "IMAGE", 1);
        missingSize.remove("fileSize");
        mockMvc.perform(json(post("/api/media/presign"), missingSize).cookie(s).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("validation.failed"));
        mockMvc.perform(json(post("/api/media/presign"), presignBody("image/jpeg", "IMAGE", 0)).cookie(s).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("validation.failed"));
        mockMvc.perform(json(post("/api/media/presign"), presignBody("image/jpeg", "AVATAR", 10)).cookie(s).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("validation.failed"));
        mockMvc.perform(json(post("/api/media/presign"), presignBody("image/gif", "IMAGE", 10)).cookie(s).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.unsupported_type"));
        mockMvc.perform(json(post("/api/media/presign"), presignBody("image/jpeg", "IMAGE", 10L * 1024 * 1024 + 1))
                        .cookie(s).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.image_too_large"));
        mockMvc.perform(json(post("/api/media/presign"), presignBody("video/mp4", "VIDEO", 200L * 1024 * 1024 + 1))
                        .cookie(s).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.video_too_large"));
        mockMvc.perform(json(post("/api/media/presign"), presignBody("application/pdf", "DOCUMENT", 1000))
                        .cookie(s).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.unsupported_type"));
        Map<String, Object> shortKey = presignBody("image/jpeg", "IMAGE", 10);
        shortKey.put("uploadKey", "abc");
        mockMvc.perform(json(post("/api/media/presign"), shortKey).cookie(s).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("validation.failed"));
        Map<String, Object> badDraft = presignBody("image/jpeg", "IMAGE", 10);
        badDraft.put("draftId", "../../1");
        mockMvc.perform(json(post("/api/media/presign"), badDraft).with(csrf()).with(ip(newIp())))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("validation.failed"));
    }

    @Test
    void presign_anonymousWithoutDraft_is400DraftRequired() throws Exception {
        mockMvc.perform(json(post("/api/media/presign"), presignBody("image/jpeg", "IMAGE", 10)).with(csrf()).with(ip(newIp())))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("media.draft_required"));
    }

    @Test
    void presign_signedIn_ignoresDraftId_keyStaysUserScoped() throws Exception {
        User user = newUser(Role.BUYER);
        Map<String, Object> req = presignBody("image/jpeg", "IMAGE", 10);
        req.put("draftId", UUID.randomUUID().toString());
        JsonNode res = body(mockMvc.perform(json(post("/api/media/presign"), req).cookie(session(user)).with(csrf()))
                .andExpect(status().isOk()).andReturn());
        assertTrue(res.get("publicUrl").asText().startsWith(PUBLIC_PREFIX + user.getId() + "/photos/"));
    }

    @Test
    void presign_perUserLimit_ninthIs429_rejectedRequestsDoNotCount_otherUserFree() throws Exception {
        User user = newUser(Role.BUYER);
        Cookie s = session(user);
        mockMvc.perform(json(post("/api/media/presign"), presignBody("image/gif", "IMAGE", 10)).cookie(s).with(csrf()))
                .andExpect(status().isBadRequest());
        for (int i = 0; i < 8; i++) {
            mockMvc.perform(json(post("/api/media/presign"), presignBody("image/jpeg", "IMAGE", 10)).cookie(s).with(csrf()))
                    .andExpect(status().isOk());
        }
        mockMvc.perform(json(post("/api/media/presign"), presignBody("image/jpeg", "IMAGE", 10)).cookie(s).with(csrf()))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.code").value("media.presign_rate_limit"));
        User other = newUser(Role.BUYER);
        mockMvc.perform(json(post("/api/media/presign"), presignBody("image/jpeg", "IMAGE", 10)).cookie(session(other)).with(csrf()))
                .andExpect(status().isOk());
    }

    // ─── local PUT (/api/media/local/**, app.aws.enabled=false) ─────────────

    @Test
    void localPut_ownership_csrf_magicBytes_andEmptyBody() throws Exception {
        User owner = newUser(Role.BUYER);
        User stranger = newUser(Role.BUYER);
        byte[] jpeg = photo(700, 700);
        String key = owner.getId() + "/photos/" + UUID.randomUUID() + ".jpg";

        mockMvc.perform(put("/api/media/local/" + key).contentType("image/jpeg").content(jpeg).cookie(session(owner)))
                .andExpect(status().isForbidden()); // no CSRF
        mockMvc.perform(put("/api/media/local/" + key).contentType("image/jpeg").content(jpeg).with(csrf()))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("media.path_forbidden")); // anonymous → user path
        mockMvc.perform(put("/api/media/local/" + key).contentType("image/jpeg").content(jpeg).cookie(session(stranger)).with(csrf()))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("media.path_forbidden"));
        mockMvc.perform(put("/api/media/local/" + owner.getId() + "/photos/x.gif").contentType("image/gif").content(jpeg)
                        .cookie(session(owner)).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.path_invalid"));
        mockMvc.perform(put("/api/media/local/" + key).contentType("image/jpeg").content("hello, not an image".getBytes())
                        .cookie(session(owner)).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.unsupported_type"));
        mockMvc.perform(put("/api/media/local/" + key).contentType("image/jpeg").content(new byte[0])
                        .cookie(session(owner)).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("validation.required"));
        assertFalse(Files.exists(STORAGE.resolve(key)));

        // a well-formed key that was never presigned is refused too (MEDIA-SEC-002) …
        mockMvc.perform(put("/api/media/local/" + key).contentType("image/jpeg").content(jpeg).cookie(session(owner)).with(csrf()))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("media.not_authorized"));
        assertFalse(Files.exists(STORAGE.resolve(key)));
        // … a presigned one is written
        String presignedKey = relativeKey(body(mockMvc.perform(json(post("/api/media/presign"), presignBody("image/jpeg", "IMAGE", jpeg.length))
                .cookie(session(owner)).with(csrf())).andExpect(status().isOk()).andReturn()).get("publicUrl").asText());
        mockMvc.perform(put("/api/media/local/" + presignedKey).contentType("image/jpeg").content(jpeg).cookie(session(owner)).with(csrf()))
                .andExpect(status().isOk());
        assertArrayEquals(jpeg, Files.readAllBytes(STORAGE.resolve(presignedKey)));
    }

    @Test
    void localPut_bodyOverTheImageLimit_isRefused_evenWithAWrongContentLength() throws Exception {
        User owner = newUser(Role.BUYER);
        byte[] big = new byte[(int) (10L * 1024 * 1024) + 10];
        byte[] head = photo(640, 640);
        System.arraycopy(head, 0, big, 0, head.length);
        String key = owner.getId() + "/photos/" + UUID.randomUUID() + ".jpg";
        mockMvc.perform(put("/api/media/local/" + key).contentType("image/jpeg").content(big).cookie(session(owner)).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.image_too_large"));
        assertFalse(Files.exists(STORAGE.resolve(key)));
    }

    // ─── /api/media/confirm ─────────────────────────────────────────────────

    @Test
    void confirm_signedIn_normalisesToTheListingPhotoStandard_andReturnsItsSize() throws Exception {
        User user = newUser(Role.BUYER);
        byte[] bytes = photo(1600, 1200);
        JsonNode presigned = body(mockMvc.perform(json(post("/api/media/presign"), presignBody("image/jpeg", "IMAGE", bytes.length))
                        .cookie(session(user)).with(csrf())).andExpect(status().isOk()).andReturn());
        String url = presigned.get("publicUrl").asText();
        mockMvc.perform(put("/api/media/local/" + relativeKey(url)).contentType("image/jpeg").content(bytes)
                .cookie(session(user)).with(csrf())).andExpect(status().isOk());
        JsonNode confirmed = body(mockMvc.perform(json(post("/api/media/confirm"), Map.of("publicUrl", url, "mediaType", "image"))
                        .cookie(session(user)).with(csrf()))
                .andExpect(status().isOk()).andReturn());
        assertEquals(1024, confirmed.get("width").asInt());
        assertEquals(768, confirmed.get("height").asInt());
        assertEquals(url, confirmed.get("publicUrl").asText());
        BufferedImage storedImage = ImageIO.read(stored(url).toFile());
        assertEquals(1024, storedImage.getWidth());
        assertEquals(768, storedImage.getHeight());
    }

    @Test
    void confirm_errors_foreignHost_traversal_otherUser_notUploaded_noCsrf() throws Exception {
        User user = newUser(Role.BUYER);
        User other = newUser(Role.BUYER);
        Cookie s = session(user);
        mockMvc.perform(json(post("/api/media/confirm"), Map.of("publicUrl", "https://evil.example/1/photos/a.jpg", "mediaType", "IMAGE"))
                        .cookie(s).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.url_invalid"));
        mockMvc.perform(json(post("/api/media/confirm"),
                        Map.of("publicUrl", PUBLIC_PREFIX + user.getId() + "/photos/../../etc/passwd", "mediaType", "IMAGE"))
                        .cookie(s).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.path_invalid"));
        mockMvc.perform(json(post("/api/media/confirm"),
                        Map.of("publicUrl", PUBLIC_PREFIX + other.getId() + "/photos/" + UUID.randomUUID() + ".jpg", "mediaType", "IMAGE"))
                        .cookie(s).with(csrf()))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("media.not_authorized"));
        mockMvc.perform(json(post("/api/media/confirm"),
                        Map.of("publicUrl", PUBLIC_PREFIX + user.getId() + "/photos/" + UUID.randomUUID() + ".jpg", "mediaType", "IMAGE"))
                        .cookie(s).with(csrf()))
                .andExpect(status().isNotFound()).andExpect(jsonPath("$.code").value("media.not_found"));
        mockMvc.perform(json(post("/api/media/confirm"),
                        Map.of("publicUrl", PUBLIC_PREFIX + user.getId() + "/photos/a.jpg", "mediaType", "AVATAR"))
                        .cookie(s).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("validation.failed"));
        mockMvc.perform(json(post("/api/media/confirm"),
                        Map.of("publicUrl", PUBLIC_PREFIX + user.getId() + "/photos/a.jpg", "mediaType", "IMAGE")).cookie(s))
                .andExpect(status().isForbidden());
    }

    @Test
    void confirm_rejectedUpload_isDeleted_andTheReasonIsReturned() throws Exception {
        User user = newUser(Role.BUYER);
        byte[] small = photo(600, 450);
        JsonNode presigned = body(mockMvc.perform(json(post("/api/media/presign"), presignBody("image/jpeg", "IMAGE", small.length))
                .cookie(session(user)).with(csrf())).andExpect(status().isOk()).andReturn());
        String url = presigned.get("publicUrl").asText();
        mockMvc.perform(put("/api/media/local/" + relativeKey(url)).contentType("image/jpeg").content(small)
                .cookie(session(user)).with(csrf())).andExpect(status().isOk());
        assertTrue(Files.exists(stored(url)));
        mockMvc.perform(json(post("/api/media/confirm"), Map.of("publicUrl", url, "mediaType", "IMAGE"))
                        .cookie(session(user)).with(csrf()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("media.image_dimensions"))
                .andExpect(jsonPath("$.params.width").value(600))
                .andExpect(jsonPath("$.params.min").value(640));
        assertFalse(Files.exists(stored(url)), "a rejected upload must not stay in storage");
    }

    @Test
    void confirm_guest_ownDraftOk_otherDraftForbidden_userKeyPathInvalid() throws Exception {
        String ip = newIp();
        String draftId = mintDraft(ip);
        String url = uploadAsGuest(draftId, ip, photo(800, 800));
        assertTrue(url.startsWith(PUBLIC_PREFIX + "draft-" + draftId + "/photos/"), url);

        String otherDraft = mintDraft(ip);
        mockMvc.perform(json(post("/api/media/confirm"), Map.of("publicUrl", url, "mediaType", "IMAGE", "draftId", otherDraft))
                        .with(csrf()).with(ip(ip)))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("media.not_authorized"));
        mockMvc.perform(json(post("/api/media/confirm"),
                        Map.of("publicUrl", PUBLIC_PREFIX + "5/photos/a.jpg", "mediaType", "IMAGE", "draftId", draftId))
                        .with(csrf()).with(ip(ip)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.path_invalid"));
        mockMvc.perform(json(post("/api/media/confirm"), Map.of("publicUrl", url, "mediaType", "IMAGE")).with(csrf()).with(ip(ip)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.draft_required"));
        assertTrue(Files.exists(stored(url)), "a refused confirm on someone else's key must not delete it");
    }

    @Test
    void guestPhotos_handedOverAtPublish_keepTheirDraftKey_andSurviveTheOrphanSweep() throws Exception {
        String ip = newIp();
        String draftId = mintDraft(ip);
        List<String> urls = new ArrayList<>();
        for (int i = 0; i < 3; i++) urls.add(uploadAsGuest(draftId, ip, photo(900, 700)));
        String abandoned = uploadAsGuest(mintDraft(ip), ip, photo(900, 700));

        User seller = newUser(Role.BUYER); // signed in via the publish-time OTP
        CarResponse car = carService.createCar(listing(urls), seller.getId());
        List<String> attached = jdbcTemplate.queryForList(
                "SELECT url FROM car_media WHERE car_id = ? ORDER BY display_order", String.class, car.getId());
        assertEquals(urls, attached, "the draft URLs are attached unchanged (no copy/move to the user's folder)");
        Boolean primary = jdbcTemplate.queryForObject(
                "SELECT is_primary FROM car_media WHERE car_id = ? AND display_order = 0", Boolean.class, car.getId());
        assertTrue(primary);

        ReflectionTestUtils.setField(cleanupJob, "enabled", true);
        ReflectionTestUtils.setField(cleanupJob, "dryRun", false);
        ReflectionTestUtils.setField(cleanupJob, "graceHours", 0);
        Thread.sleep(20);
        cleanupJob.run();
        for (String url : urls) assertTrue(Files.exists(stored(url)), "attached draft photo survives: " + url);
        assertFalse(Files.exists(stored(abandoned)), "an abandoned guest draft upload is swept");
    }

    @Test
    void appGuestPhotos_uploadedBeforeSignIn_areHandedOverAtPublish() throws Exception {
        String ip = newIp();
        String draftId = body(mockMvc.perform(post("/api/mobile/v1/media/draft").with(ip(ip)))
                .andExpect(status().isOk()).andReturn()).get("draftId").asText();
        List<String> urls = new ArrayList<>();
        for (int i = 0; i < 3; i++) {
            urls.add(body(mockMvc.perform(post("/api/mobile/v1/media/photos").param("draftId", draftId)
                            .contentType("image/jpeg").content(photo(900, 700)).with(ip(ip)))
                    .andExpect(status().isOk()).andReturn()).get("publicUrl").asText());
        }

        User seller = newUser(Role.BUYER); // signed in via the app's publish-time OTP
        CarResponse car = carService.createCar(listing(urls), seller.getId());
        assertEquals(urls, jdbcTemplate.queryForList(
                "SELECT url FROM car_media WHERE car_id = ? ORDER BY display_order", String.class, car.getId()));
    }

    // ─── /api/media/discard (web) and the orphan sweep ─────────────────────

    @Test
    void discard_web_signedIn_removedBeforePublishing_isDeletedAtOnce_aListingPhotoIsRefusedAndKept() throws Exception {
        User user = newUser(Role.BUYER);
        String loose = uploadAsUser(user, photo(900, 700), null);
        mockMvc.perform(json(post("/api/media/discard"), Map.of("publicUrl", loose)).cookie(session(user)).with(csrf()))
                .andExpect(status().isNoContent());
        assertFalse(Files.exists(stored(loose)), "a photo removed from the form is deleted at once");
        assertEquals(0, jdbcTemplate.queryForObject(
                "SELECT count(*) FROM media_uploads WHERE storage_key = ?", Integer.class, relativeKey(loose)));

        List<String> onListing = threeUserPhotos(user);
        carService.createCar(listing(onListing), user.getId());
        mockMvc.perform(json(post("/api/media/discard"), Map.of("publicUrl", onListing.get(0))).cookie(session(user)).with(csrf()))
                .andExpect(status().is4xxClientError());
        assertTrue(Files.exists(stored(onListing.get(0))), "a photo on a listing is never discarded");

        User stranger = newUser(Role.BUYER);
        String someoneElses = uploadAsUser(user, photo(900, 700), null);
        mockMvc.perform(json(post("/api/media/discard"), Map.of("publicUrl", someoneElses)).cookie(session(stranger)).with(csrf()))
                .andExpect(status().isForbidden());
        mockMvc.perform(json(post("/api/media/discard"), Map.of("publicUrl", someoneElses)).cookie(session(user)))
                .andExpect(status().isForbidden()); // no CSRF
        assertTrue(Files.exists(stored(someoneElses)));
    }

    @Test
    void discard_web_guest_ownDraftOnly() throws Exception {
        String ip = newIp();
        String draftId = mintDraft(ip);
        String url = uploadAsGuest(draftId, ip, photo(900, 700));
        mockMvc.perform(json(post("/api/media/discard"), Map.of("publicUrl", url, "draftId", mintDraft(ip)))
                        .with(csrf()).with(ip(ip)))
                .andExpect(status().isForbidden());
        mockMvc.perform(json(post("/api/media/discard"), Map.of("publicUrl", url)).with(csrf()).with(ip(ip)))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.draft_required"));
        assertTrue(Files.exists(stored(url)));
        mockMvc.perform(json(post("/api/media/discard"), Map.of("publicUrl", url, "draftId", draftId))
                        .with(csrf()).with(ip(ip)))
                .andExpect(status().isNoContent());
        assertFalse(Files.exists(stored(url)));
    }

    @Test
    void sweep_aPhotoDroppedFromAnEditedListing_isDeleted_withItsRow_theKeptOnesStay() throws Exception {
        User user = newUser(Role.BUYER);
        List<String> first = threeUserPhotos(user);
        CarResponse car = carService.createCar(listing(first), user.getId());
        String added = uploadAsUser(user, photo(900, 700), null);
        List<String> edited = List.of(first.get(1), first.get(2), added);
        carService.updateCar(car.getId(), listing(edited), user.getId());

        ReflectionTestUtils.setField(cleanupJob, "enabled", true);
        ReflectionTestUtils.setField(cleanupJob, "dryRun", false);
        ReflectionTestUtils.setField(cleanupJob, "graceHours", 0);
        Thread.sleep(20);
        cleanupJob.run();

        assertFalse(Files.exists(stored(first.get(0))), "the dropped photo is swept");
        assertEquals(0, jdbcTemplate.queryForObject(
                "SELECT count(*) FROM media_uploads WHERE storage_key = ?", Integer.class, relativeKey(first.get(0))));
        for (String url : edited) assertTrue(Files.exists(stored(url)), "a photo still on the listing stays: " + url);
    }

    @Test
    void sweep_isOnByDefault_andDeletesForReal() {
        // what the application starts with (application.properties) — before 2026-10-31 it was off
        // and in dry-run, so no abandoned upload was ever deleted
        assertEquals("true", environment.getProperty("app.media.orphan-cleanup-enabled"));
        assertEquals("false", environment.getProperty("app.media.orphan-cleanup-dry-run"));
        assertEquals("48", environment.getProperty("app.media.orphan-cleanup-grace-hours"));
    }

    // ─── dealer logo / cover standard ──────────────────────────────────────

    /** presign → local PUT → confirm with the given kind; returns the confirm answer. */
    private JsonNode uploadKind(User user, byte[] bytes, String contentType, String kind) throws Exception {
        JsonNode presigned = body(mockMvc.perform(json(post("/api/media/presign"), presignBody(contentType, kind, bytes.length))
                        .cookie(session(user)).with(csrf())).andExpect(status().isOk()).andReturn());
        String url = presigned.get("publicUrl").asText();
        mockMvc.perform(put("/api/media/local/" + relativeKey(url)).contentType(contentType).content(bytes)
                .cookie(session(user)).with(csrf())).andExpect(status().isOk());
        return body(mockMvc.perform(json(post("/api/media/confirm"), Map.of("publicUrl", url, "mediaType", kind))
                        .cookie(session(user)).with(csrf()))
                .andExpect(status().isOk()).andReturn());
    }

    private static byte[] withExifApp1(byte[] jpeg) {
        byte[] payload = "Exif\0\0GPS 40.40 49.86".getBytes(java.nio.charset.StandardCharsets.ISO_8859_1);
        java.io.ByteArrayOutputStream out = new java.io.ByteArrayOutputStream();
        out.write(jpeg, 0, 2);
        out.write(0xFF); out.write(0xE1); out.write((payload.length + 2) >> 8); out.write((payload.length + 2) & 0xFF);
        out.writeBytes(payload);
        out.write(jpeg, 2, jpeg.length - 2);
        return out.toByteArray();
    }

    @Test
    void logo_isStoredAs352SquareJpeg_withoutExif() throws Exception {
        User user = newUser(Role.BUYER);
        JsonNode answer = uploadKind(user, withExifApp1(photo(1200, 600)), "image/jpeg", "LOGO");
        assertEquals(352, answer.get("width").asInt());
        assertEquals(352, answer.get("height").asInt());
        byte[] stored = Files.readAllBytes(stored(answer.get("publicUrl").asText()));
        BufferedImage image = ImageIO.read(new java.io.ByteArrayInputStream(stored));
        assertEquals(352, image.getWidth());
        assertEquals(352, image.getHeight());
        assertFalse(new String(stored, java.nio.charset.StandardCharsets.ISO_8859_1).contains("GPS 40.40"), "EXIF is gone");
    }

    @Test
    void cover_keepsItsPixels_losesItsExif_andMustBeTheBannerRatio() throws Exception {
        User user = newUser(Role.BUYER);
        JsonNode answer = uploadKind(user, withExifApp1(photo(2020, 646)), "image/jpeg", "COVER");
        assertEquals(2020, answer.get("width").asInt());
        assertEquals(646, answer.get("height").asInt());
        byte[] stored = Files.readAllBytes(stored(answer.get("publicUrl").asText()));
        assertFalse(new String(stored, java.nio.charset.StandardCharsets.ISO_8859_1).contains("GPS 40.40"), "EXIF is gone");
        assertEquals(2020, ImageIO.read(new java.io.ByteArrayInputStream(stored)).getWidth(), "not resized");

        byte[] square = photo(1500, 1500);
        JsonNode presigned = body(mockMvc.perform(json(post("/api/media/presign"), presignBody("image/jpeg", "COVER", square.length))
                .cookie(session(user)).with(csrf())).andExpect(status().isOk()).andReturn());
        String url = presigned.get("publicUrl").asText();
        mockMvc.perform(put("/api/media/local/" + relativeKey(url)).contentType("image/jpeg").content(square)
                .cookie(session(user)).with(csrf())).andExpect(status().isOk());
        mockMvc.perform(json(post("/api/media/confirm"), Map.of("publicUrl", url, "mediaType", "COVER"))
                        .cookie(session(user)).with(csrf()))
                .andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.cover_ratio"));
        assertFalse(Files.exists(stored(url)), "a refused cover is deleted");
    }

    @Test
    void aPhotoConfirmedAsImage_usedAsACover_isCheckedAsACover_notLetThrough() throws Exception {
        User user = newUser(Role.BUYER);
        // what the app did: a cover sent as IMAGE (listing rules), later saved on the salon as COVER
        String square = uploadKind(user, photo(1500, 1500), "image/jpeg", "IMAGE").get("publicUrl").asText();
        ApiException refused = assertThrows(ApiException.class, () -> mediaService.confirmUpload(user.getId(), square, "COVER"));
        // its IMAGE copy is 768×768 — under the cover minimum, so the size rule refuses it first
        assertEquals(ErrorCode.MEDIA_COVER_DIMENSIONS, refused.getErrorCode());
        String wideButNotBanner = uploadKind(user, photo(2400, 1200), "image/jpeg", "IMAGE").get("publicUrl").asText();
        assertEquals(ErrorCode.MEDIA_COVER_RATIO, assertThrows(ApiException.class,
                () -> mediaService.confirmUpload(user.getId(), wideButNotBanner, "COVER")).getErrorCode());

        String banner = uploadKind(user, photo(2400, 768), "image/jpeg", "IMAGE").get("publicUrl").asText();
        var asCover = mediaService.confirmUpload(user.getId(), banner, "COVER");
        assertEquals(1024, asCover.getWidth()); // the IMAGE copy (listing standard), now checked and recorded as a cover
        assertEquals("COVER", jdbcTemplate.queryForObject(
                "SELECT media_type FROM media_uploads WHERE storage_key = ?", String.class, relativeKey(banner)));
    }

    @Test
    void deletingAListing_purgesItsStoredFiles() throws Exception {
        User user = newUser(Role.BUYER);
        List<String> urls = threeUserPhotos(user);
        CarResponse car = carService.createCar(listing(urls), user.getId());
        carService.deleteCar(car.getId(), user.getId(), false);
        for (String url : urls) assertFalse(Files.exists(stored(url)), url);
    }

    @Test
    void attach_urlOfAnotherHostOrShape_isRefused() throws Exception {
        User user = newUser(Role.BUYER);
        List<String> urls = new ArrayList<>(threeUserPhotos(user));
        urls.set(1, "https://evil.example/" + user.getId() + "/photos/x.jpg");
        ApiException host = assertThrows(ApiException.class, () -> carService.createCar(listing(urls), user.getId()));
        assertEquals(ErrorCode.MEDIA_URL_INVALID, host.getErrorCode());
        urls.set(1, PUBLIC_PREFIX + "catalog/makes/bmw.png");
        ApiException shape = assertThrows(ApiException.class, () -> carService.createCar(listing(urls), user.getId()));
        assertEquals(ErrorCode.MEDIA_PATH_INVALID, shape.getErrorCode());
    }

    @Test
    void publicationWatermark_stampsEachPhotoOnce_marksProvenance_andIsIdempotent() throws Exception {
        User user = newUser(Role.BUYER);
        List<String> urls = threeUserPhotos(user);
        CarResponse car = carService.createCar(listing(urls), user.getId());
        byte[] original = Files.readAllBytes(stored(urls.get(0)));
        assertFalse(Boolean.TRUE.equals(jdbcTemplate.queryForObject(
                "SELECT bool_or(system_watermarked) FROM car_media WHERE car_id = ?", Boolean.class, car.getId())),
                "photos stay unwatermarked during moderation");

        assertTrue(mediaService.watermarkApprovedListing(carEntity(car.getId())));
        byte[] stamped = Files.readAllBytes(stored(urls.get(0)));
        assertFalse(Arrays.equals(original, stamped), "the stored photo is replaced by the stamped copy");
        assertEquals(Boolean.TRUE, jdbcTemplate.queryForObject(
                "SELECT bool_and(system_watermarked) FROM car_media WHERE car_id = ? AND media_type = 'IMAGE'",
                Boolean.class, car.getId()));

        assertTrue(mediaService.watermarkApprovedListing(carEntity(car.getId())));
        assertArrayEquals(stamped, Files.readAllBytes(stored(urls.get(0))), "a second approval never re-stamps");
    }

    @Test
    void publicationWatermark_missingFile_blocksPublication() throws Exception {
        User user = newUser(Role.BUYER);
        List<String> urls = threeUserPhotos(user);
        CarResponse car = carService.createCar(listing(urls), user.getId());
        Files.delete(stored(urls.get(1)));
        assertFalse(mediaService.watermarkApprovedListing(carEntity(car.getId())));
    }

    // ─── import-url, mobile, legacy ─────────────────────────────────────────

    @Test
    void importUrl_anonymous401_ssrfHostsRefused() throws Exception {
        mockMvc.perform(json(post("/api/media/import-url"), Map.of("url", "https://example.com/a.jpg")).with(csrf()))
                .andExpect(status().isUnauthorized());
        User user = newUser(Role.BUYER);
        for (String url : List.of("http://127.0.0.1/a.jpg", "http://169.254.169.254/latest/meta-data", "http://10.0.0.5/x.jpg",
                "http://localhost:8080/media/files/1/photos/a.jpg", "http://metadata.google.internal/x")) {
            mockMvc.perform(json(post("/api/media/import-url"), Map.of("url", url)).cookie(session(user)).with(csrf()))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("media.url_forbidden_host"));
        }
        for (String url : List.of("ftp://example.com/a.jpg", "file:///etc/passwd", "not a url")) {
            mockMvc.perform(json(post("/api/media/import-url"), Map.of("url", url)).cookie(session(user)).with(csrf()))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("media.url_invalid"));
        }
    }

    /** Runs {@code body} with import-url's download answering {@code served} (the URL is not
     * fetched — the SSRF guard itself is RemoteImageFetcherTest); counts the downloads. */
    private int withImportServing(byte[] served, ThrowingRunnable body) throws Exception {
        Object target = org.springframework.test.util.AopTestUtils.getTargetObject(mediaService);
        Object real = ReflectionTestUtils.getField(target, "remoteImages");
        int[] calls = {0};
        ReflectionTestUtils.setField(target, "remoteImages", new RemoteImageFetcher() {
            @Override
            public byte[] fetch(java.net.URI start, long maxBytes) {
                calls[0]++;
                return served;
            }
        });
        try {
            body.run();
        } finally {
            ReflectionTestUtils.setField(target, "remoteImages", real);
        }
        return calls[0];
    }

    private interface ThrowingRunnable {
        void run() throws Exception;
    }

    @Test
    void importUrl_listingPhoto_isStoredInTheListingStandard_withoutExif() throws Exception {
        User user = newUser(Role.BUYER);
        JsonNode[] answer = new JsonNode[1];
        withImportServing(withExifApp1(photo(3000, 2000)), () ->
                answer[0] = body(mockMvc.perform(json(post("/api/media/import-url"),
                                Map.of("url", "https://images.example.com/car.jpg", "mediaType", "IMAGE"))
                        .cookie(session(user)).with(csrf())).andExpect(status().isOk()).andReturn()));
        // before 2026-10-31 an imported listing photo was kept as fetched (3000×2000, EXIF/GPS) — INV-007
        assertEquals(1024, answer[0].get("width").asInt());
        assertEquals(683, answer[0].get("height").asInt());
        byte[] stored = Files.readAllBytes(stored(answer[0].get("publicUrl").asText()));
        BufferedImage image = ImageIO.read(new java.io.ByteArrayInputStream(stored));
        assertEquals(1024, image.getWidth());
        assertFalse(new String(stored, java.nio.charset.StandardCharsets.ISO_8859_1).contains("GPS 40.40"), "EXIF is gone");
        assertEquals("CONFIRMED", jdbcTemplate.queryForObject(
                "SELECT status FROM media_uploads WHERE storage_key = ?", String.class, relativeKey(answer[0].get("publicUrl").asText())));
    }

    @Test
    void importUrl_aRefusedImage_isNotKept() throws Exception {
        User user = newUser(Role.BUYER);
        withImportServing(photo(500, 400), () ->
                mockMvc.perform(json(post("/api/media/import-url"), Map.of("url", "https://images.example.com/small.jpg"))
                                .cookie(session(user)).with(csrf()))
                        .andExpect(status().isBadRequest())
                        .andExpect(jsonPath("$.code").value("media.image_dimensions")));
        assertEquals(0, jdbcTemplate.queryForObject(
                "SELECT count(*) FROM media_uploads WHERE owner_user_id = ?", Integer.class, user.getId()));
    }

    @Test
    void importUrl_onlyImageKinds_nothingIsDownloadedForAnotherKind() throws Exception {
        User user = newUser(Role.BUYER);
        int downloads = withImportServing(photo(900, 700), () -> {
            for (String kind : List.of("VIDEO", "DOCUMENT", "ANYTHING")) {
                mockMvc.perform(json(post("/api/media/import-url"), Map.of("url", "https://images.example.com/a.jpg", "mediaType", kind))
                                .cookie(session(user)).with(csrf()))
                        .andExpect(status().isBadRequest())
                        .andExpect(jsonPath("$.code").value("media.unsupported_type"));
            }
        });
        // before 2026-10-31 the image was stored and recorded as a confirmed VIDEO/DOCUMENT — INV-004
        assertEquals(0, downloads);
    }

    @Test
    void importUrl_sharesThePerUserLimit_everyAttemptCounts() throws Exception {
        User user = newUser(Role.BUYER);
        int downloads = withImportServing(new byte[] {1, 2, 3}, () -> {
            for (int i = 0; i < 8; i++) {
                mockMvc.perform(json(post("/api/media/import-url"), Map.of("url", "https://images.example.com/" + i + ".jpg"))
                                .cookie(session(user)).with(csrf()))
                        .andExpect(status().isBadRequest()); // not an image — still a download made
            }
            mockMvc.perform(json(post("/api/media/import-url"), Map.of("url", "https://images.example.com/9.jpg"))
                            .cookie(session(user)).with(csrf()))
                    .andExpect(status().isTooManyRequests())
                    .andExpect(jsonPath("$.code").value("media.presign_rate_limit"));
            mockMvc.perform(json(post("/api/media/presign"), presignBody("image/jpeg", "IMAGE", 10)).cookie(session(user)).with(csrf()))
                    .andExpect(status().isTooManyRequests()); // one quota with presign
        });
        // before 2026-10-31 import-url had no limit at all — INV-002
        assertEquals(8, downloads);
    }

    @Test
    void guest_mayUploadOnlyListingPhotosAndVideo() throws Exception {
        String ip = newIp();
        String draftId = mintDraft(ip);
        for (String kind : List.of("LOGO", "COVER", "DOCUMENT")) {
            String type = "DOCUMENT".equals(kind) ? "application/pdf" : "image/jpeg";
            mockMvc.perform(json(post("/api/media/presign"), withDraft(presignBody(type, kind, 1000), draftId))
                            .with(csrf()).with(ip(ip)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("media.unsupported_type"));
        }
        String photoUrl = uploadAsGuest(draftId, ip, photo(900, 700));
        mockMvc.perform(json(post("/api/media/confirm"), Map.of("publicUrl", photoUrl, "mediaType", "COVER", "draftId", draftId))
                        .with(csrf()).with(ip(ip)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("media.unsupported_type"));
        mockMvc.perform(json(post("/api/media/presign"), withDraft(presignBody("video/mp4", "VIDEO", 1000), draftId))
                        .with(csrf()).with(ip(ip)))
                .andExpect(status().isOk());
    }

    private static Map<String, Object> withDraft(Map<String, Object> body, String draftId) {
        Map<String, Object> copy = new java.util.HashMap<>(body);
        copy.put("draftId", draftId);
        return copy;
    }

    @Test
    void mobile_bearerOrDraft_noCsrf_guestKindsOnly_discardScoped() throws Exception {
        String ip = newIp();
        mockMvc.perform(json(post("/api/mobile/v1/media/presign"), presignBody("image/jpeg", "IMAGE", 10)).with(ip(ip)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("media.draft_required"));
        User user = newUser(Role.BUYER);
        mockMvc.perform(json(post("/api/mobile/v1/media/presign"), presignBody("image/jpeg", "IMAGE", 10)).cookie(session(user)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("media.draft_required")); // a cookie is not a sign-in on /api/mobile/**
        JsonNode res = body(mockMvc.perform(json(post("/api/mobile/v1/media/presign"), presignBody("image/jpeg", "IMAGE", 10))
                        .header("Authorization", bearer(user)))
                .andExpect(status().isOk()).andReturn());
        assertTrue(res.get("publicUrl").asText().contains("/" + user.getId() + "/photos/"));

        // guest: draft from the app path, no CSRF; only listing photos and video, same as web
        String draftId = body(mockMvc.perform(post("/api/mobile/v1/media/draft").with(ip(ip)))
                .andExpect(status().isOk()).andReturn()).get("draftId").asText();
        for (String kind : List.of("LOGO", "COVER", "DOCUMENT")) {
            String type = "DOCUMENT".equals(kind) ? "application/pdf" : "image/jpeg";
            mockMvc.perform(json(post("/api/mobile/v1/media/presign"), withDraft(presignBody(type, kind, 1000), draftId)).with(ip(ip)))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.code").value("media.unsupported_type"));
        }
        JsonNode guestVideo = body(mockMvc.perform(json(post("/api/mobile/v1/media/presign"),
                        withDraft(presignBody("video/mp4", "VIDEO", 1000), draftId)).with(ip(ip)))
                .andExpect(status().isOk()).andReturn());
        assertTrue(guestVideo.get("publicUrl").asText().contains("/draft-" + draftId + "/videos/"));

        User other = newUser(Role.BUYER);
        mockMvc.perform(json(post("/api/mobile/v1/media/discard"), Map.of("publicUrl", res.get("publicUrl").asText()))
                        .header("Authorization", bearer(other)))
                .andExpect(status().isForbidden()).andExpect(jsonPath("$.code").value("media.not_authorized"));
        String otherDraft = body(mockMvc.perform(post("/api/mobile/v1/media/draft").with(ip(newIp())))
                .andExpect(status().isOk()).andReturn()).get("draftId").asText();
        mockMvc.perform(json(post("/api/mobile/v1/media/discard"),
                        Map.of("publicUrl", res.get("publicUrl").asText(), "draftId", otherDraft)).with(ip(ip)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("media.path_invalid")); // a guest's draft never reaches a user's upload
        mockMvc.perform(json(post("/api/mobile/v1/media/discard"), Map.of("publicUrl", res.get("publicUrl").asText()))
                        .header("Authorization", bearer(user)))
                .andExpect(status().isNoContent());
    }

    @Test
    void legacyMultipartUploadAndDelete_areGone() throws Exception {
        // POST /api/cars/{id}/media took the extension from the file name, put PDFs on a listing and
        // skipped the stored standard; no client called it (UPLOAD-INVENTORY INV-001)
        User dealer = newUser(Role.DEALER);
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart("/api/cars/1/media")
                        .file(new org.springframework.mock.web.MockMultipartFile("files", "x.html", "image/jpeg", photo(700, 700)))
                        .cookie(session(dealer)).with(csrf()))
                .andExpect(status().isNotFound());
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/cars/1/media/1")
                        .cookie(session(dealer)).with(csrf()))
                .andExpect(status().isNotFound());
    }

    @Test
    void documentUpload_isClosed_onWebAndApp_andAPhotoCannotBeConfirmedAsOne() throws Exception {
        // UPLOAD-INVENTORY INV-006: business-application PDFs left every form on 2026-08-30, yet
        // until 2026-10-31 any signed-in user could still store one (3 MB)
        User user = newUser(Role.BUYER);
        mockMvc.perform(json(post("/api/media/presign"), presignBody("application/pdf", "DOCUMENT", 1000))
                        .cookie(session(user)).with(csrf()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("media.unsupported_type"));
        mockMvc.perform(json(post("/api/mobile/v1/media/presign"), presignBody("application/pdf", "DOCUMENT", 1000))
                        .header("Authorization", bearer(user)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("media.unsupported_type"));
        assertEquals(0, jdbcTemplate.queryForObject(
                "SELECT count(*) FROM media_uploads WHERE owner_user_id = ?", Integer.class, user.getId()));

        Map<String, Object> req = presignBody("image/jpeg", "IMAGE", 1000);
        String publicUrl = body(mockMvc.perform(json(post("/api/media/presign"), req).cookie(session(user)).with(csrf()))
                .andExpect(status().isOk()).andReturn()).get("publicUrl").asText();
        mockMvc.perform(put("/api/media/local/" + relativeKey(publicUrl))
                        .contentType("image/jpeg").content(photo(900, 700)).cookie(session(user)).with(csrf()))
                .andExpect(status().isOk());
        mockMvc.perform(json(post("/api/media/confirm"), Map.of("publicUrl", publicUrl, "mediaType", "DOCUMENT"))
                        .cookie(session(user)).with(csrf()))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("media.unsupported_type"));
        assertEquals("PENDING", jdbcTemplate.queryForObject(
                "SELECT status FROM media_uploads WHERE storage_key = ?", String.class, relativeKey(publicUrl)),
                "the refused confirm leaves the photo untouched");
    }

    // ─── 🐞 security bugs (expected behaviour; @Disabled until fixed) ───────

    /** MEDIA-SEC-001. The draftId is part of every published guest photo URL; with it anyone may
     * call confirm with mediaType=VIDEO — validation fails and confirmUploadAt deletes the object. */
    @Test
    void guestPhotoOnALiveListing_strangerConfirmAsVideo_mustNotDeleteIt_BUG() throws Exception {
        String ip = newIp();
        String draftId = mintDraft(ip);
        List<String> urls = new ArrayList<>();
        for (int i = 0; i < 3; i++) urls.add(uploadAsGuest(draftId, ip, photo(900, 700)));
        carService.createCar(listing(urls), newUser(Role.BUYER).getId());

        String live = urls.get(0);
        String leakedDraft = live.replaceAll(".*/draft-([0-9a-f-]{36})/.*", "$1");
        mockMvc.perform(json(post("/api/media/confirm"), Map.of("publicUrl", live, "mediaType", "VIDEO", "draftId", leakedDraft))
                .with(csrf()).with(ip(newIp())));
        assertTrue(Files.exists(stored(live)), "a stranger must not be able to delete a live listing photo");
    }

    /** MEDIA-SEC-002. Same leak: presign with the draftId and uploadKey = the photo's file name
     * returns the live photo's own key, so a PUT replaces the published image. */
    @Test
    void guestPhotoOnALiveListing_strangerPresignWithItsKey_mustNotOverwriteIt_BUG() throws Exception {
        String ip = newIp();
        String draftId = mintDraft(ip);
        List<String> urls = new ArrayList<>();
        for (int i = 0; i < 3; i++) urls.add(uploadAsGuest(draftId, ip, photo(900, 700)));
        carService.createCar(listing(urls), newUser(Role.BUYER).getId());
        String live = urls.get(0);
        byte[] before = Files.readAllBytes(stored(live));

        String leakedDraft = live.replaceAll(".*/draft-([0-9a-f-]{36})/.*", "$1");
        String objectId = live.replaceAll(".*/photos/([0-9a-f-]{36})\\.jpg$", "$1");
        String strangerIp = newIp();
        Map<String, Object> req = presignBody("image/jpeg", "IMAGE", 5000);
        req.put("draftId", leakedDraft);
        req.put("uploadKey", objectId);
        MvcResult presigned = mockMvc.perform(json(post("/api/media/presign"), req).with(csrf()).with(ip(strangerIp))).andReturn();
        if (presigned.getResponse().getStatus() == 200) {
            String url = body(presigned).get("publicUrl").asText();
            mockMvc.perform(put("/api/media/local/" + relativeKey(url)).contentType("image/jpeg").content(photo(700, 700)).with(csrf()));
        }
        assertArrayEquals(before, Files.readAllBytes(stored(live)), "the live photo must be unchanged");
    }

    /** MEDIA-SEC-003. uploadKey makes presign deterministic, so the owner gets the key of a photo
     * that already passed moderation and was watermarked, and replaces it in place — the listing
     * keeps systemWatermarked=true and is not re-moderated. */
    @Test
    void ownerReusesUploadKey_mustNotReplaceAModeratedWatermarkedPhoto_BUG() throws Exception {
        User owner = newUser(Role.BUYER);
        String key = "0123456789abcdef0123456789abcdef" + Long.toHexString(System.nanoTime());
        List<String> urls = new ArrayList<>(threeUserPhotos(owner));
        urls.set(0, uploadAsUser(owner, photo(900, 700), key));
        CarResponse car = carService.createCar(listing(urls), owner.getId());
        com.cars.car.Car entity = carEntity(car.getId());
        assertTrue(mediaService.watermarkApprovedListing(entity));
        byte[] watermarked = Files.readAllBytes(stored(urls.get(0)));

        Map<String, Object> req = presignBody("image/jpeg", "IMAGE", 5000);
        req.put("uploadKey", key);
        MvcResult presigned = mockMvc.perform(json(post("/api/media/presign"), req).cookie(session(owner)).with(csrf())).andReturn();
        if (presigned.getResponse().getStatus() == 200) {
            String url = body(presigned).get("publicUrl").asText();
            mockMvc.perform(put("/api/media/local/" + relativeKey(url)).contentType("image/jpeg").content(photo(700, 700))
                    .cookie(session(owner)).with(csrf()));
        }
        assertArrayEquals(watermarked, Files.readAllBytes(stored(urls.get(0))),
                "a moderated, watermarked photo on a live listing must not be replaceable");
    }

    @Autowired private com.cars.car.CarRepository carRepository;

    private com.cars.car.Car carEntity(Long id) {
        return new org.springframework.transaction.support.TransactionTemplate(transactionManager).execute(tx -> {
            com.cars.car.Car c = carRepository.findById(id).orElseThrow();
            c.getMedia().size();
            return c;
        });
    }

    @Autowired private org.springframework.transaction.PlatformTransactionManager transactionManager;

    /** MEDIA-SEC-004. attachMedia only checks the URL shape: user A attaches user B's photos,
     * then deletes the listing — purgeStoredMedia deletes B's files. */
    @Test
    void attachingSomeoneElsesUploads_mustBeRefused_soDeletingTheListingCannotDeleteThem_BUG() throws Exception {
        User victim = newUser(Role.BUYER);
        List<String> victimPhotos = threeUserPhotos(victim);
        User attacker = newUser(Role.BUYER);
        try {
            CarResponse car = carService.createCar(listing(victimPhotos), attacker.getId());
            carService.deleteCar(car.getId(), attacker.getId(), false);
        } catch (ApiException expected) {
            assertEquals(ErrorCode.MEDIA_NOT_AUTHORIZED, expected.getErrorCode());
        }
        for (String url : victimPhotos) assertTrue(Files.exists(stored(url)), "victim's photo must survive: " + url);
    }

    /** MEDIA-SEC-005. A URL that was presigned and PUT but never confirmed (so never validated or
     * normalised — here a 600 px photo the rules refuse) is accepted by createCar. */
    @Test
    void attachingANeverConfirmedUpload_mustBeRefused_BUG() throws Exception {
        User user = newUser(Role.BUYER);
        List<String> urls = new ArrayList<>(threeUserPhotos(user));
        byte[] small = photo(600, 450);
        JsonNode presigned = body(mockMvc.perform(json(post("/api/media/presign"), presignBody("image/jpeg", "IMAGE", small.length))
                .cookie(session(user)).with(csrf())).andExpect(status().isOk()).andReturn());
        String raw = presigned.get("publicUrl").asText();
        mockMvc.perform(put("/api/media/local/" + relativeKey(raw)).contentType("image/jpeg").content(small)
                .cookie(session(user)).with(csrf())).andExpect(status().isOk());
        urls.set(2, raw);
        assertThrows(ApiException.class, () -> carService.createCar(listing(urls), user.getId()),
                "an unconfirmed (unvalidated) upload must not be attachable");
    }

    /** MEDIA-SEC-006. Business application logoUrl/documents are stored as free strings — no
     * storage-URL, ownership or confirm check (coverPhotoUrls are confirmed, logo is not). */
    @Test
    void businessApplication_foreignLogoAndDocuments_mustBeRefused_BUG() throws Exception {
        User applicant = newUser(Role.BUYER);
        User victim = newUser(Role.BUYER);
        Map<String, Object> req = new HashMap<>();
        req.put("applicantName", "Media Http");
        req.put("companyName", "Media Sec Co " + System.nanoTime());
        req.put("logoUrl", "https://evil.example/tracker.png");
        req.put("documents", List.of(PUBLIC_PREFIX + victim.getId() + "/documents/" + UUID.randomUUID() + ".pdf"));
        mockMvc.perform(json(post("/api/dealers/me/business-application"), req).cookie(session(applicant)).with(csrf()))
                .andExpect(status().isBadRequest());
    }

    /** MEDIA-SEC-007. Salon profile draft logoUrl is stored without any check either. */
    @Test
    void salonDraft_foreignLogo_mustBeRefused_BUG() throws Exception {
        User owner = newUser(Role.DEALER);
        Dealer dealer = new Dealer();
        dealer.setUser(owner);
        dealer.setCompanyName("Media Salon " + System.nanoTime());
        dealer.setBusinessType(DealerBusinessType.SHOWROOM);
        dealer.setOperatesSalon(true);
        dealerRepository.save(dealer);
        mockMvc.perform(json(put("/api/dealers/me/salon"), Map.of("logoUrl", "https://evil.example/tracker.png"))
                        .cookie(session(owner)).with(csrf()))
                .andExpect(status().isBadRequest());
    }
}
