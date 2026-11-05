package com.cars.dealer;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.dealer.dto.AdminUpdateBusinessApplicationRequest;
import com.cars.dealer.dto.BusinessApplicationRequest;
import com.cars.dealer.dto.BusinessApplicationResponse;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Coverage for the business application → dealer pipeline. Every approval seeds a DRAFT
 * dealer profile (physical salon is optional profile info). Also covers that
 * city/address are no longer collected on this first-step request (moved to the dealer
 * profile step) and that "notes" (About the company) persists correctly.
 */
@SpringBootTest
class BusinessApplicationServiceTest {

    @Autowired private BusinessApplicationService businessApplicationService;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private DealerBrandAuthorizationRepository authorizationRepository;
    @Autowired private DealerVerificationRepository verificationRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    @org.springframework.beans.factory.annotation.Value("${app.media.local.storage-path:./data/uploads}") private String mediaPath;
    @org.springframework.beans.factory.annotation.Value("${app.media.local.public-url:http://localhost:8080/media/files}") private String mediaUrl;
    private String testCover(Long userId) throws Exception {
        var target = java.nio.file.Path.of(mediaPath, userId.toString(), "photos", "cover.png");
        java.nio.file.Files.createDirectories(target.getParent());
        javax.imageio.ImageIO.write(new java.awt.image.BufferedImage(1010,323,java.awt.image.BufferedImage.TYPE_INT_RGB), "png", target.toFile());
        uploadRegistry.registerPending(userId + "/photos/cover.png", userId, null, "COVER"); // as presign does
        return mediaUrl + "/" + userId + "/photos/cover.png";
    }

    @Autowired private com.cars.media.MediaUploadRegistry uploadRegistry;

    /** The applicant's own confirmed logo upload (MEDIA-SEC-006), as the upload flow leaves it. */
    private String ownLogo(Long userId) {
        String key = userId + "/photos/logo-" + java.util.UUID.randomUUID() + ".png";
        uploadRegistry.registerPending(key, userId, null, "LOGO");
        uploadRegistry.markConfirmed(key, "LOGO", 300, 300);
        return mediaUrl + "/" + key;
    }

    private final List<Long> createdUserIds = new ArrayList<>();
    /** Unique per test method (JUnit PER_METHOD lifecycle) — the company name is now globally
     *  unique, so a hard-coded literal would trip DEALER_COMPANY_NAME_TAKEN across tests. */
    private final String co = "Test Co " + System.nanoTime();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update("DELETE FROM dealer_brand_authorizations WHERE dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM dealer_verification_requests WHERE dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM business_applications WHERE user_id = ? OR reviewed_by = ?", userId, userId);
            jdbcTemplate.update("DELETE FROM dealers WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        for (Long userId : createdUserIds) {
            try { java.nio.file.Files.deleteIfExists(java.nio.file.Path.of(mediaPath, userId.toString(), "photos", "cover.png")); }
            catch (java.io.IOException e) { throw new java.io.UncheckedIOException(e); }
        }
        createdUserIds.clear();
    }

    private User newBuyer(String label) {
        User user = userRepository.save(User.builder()
                .email("bizapptest-" + label + "-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("")
                .lastName("")
                .phone("+99450" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.BUYER)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    private User newAdmin(String label) {
        User user = userRepository.save(User.builder()
                .email("bizapptest-admin-" + label + "-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Admin")
                .lastName(label)
                .phone("+99451" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.ADMIN)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    private BusinessApplicationRequest dilerRequest(String email, List<String> makes) {
        return new BusinessApplicationRequest(
                "Elnur", "Test", email, null,
                co, "1234567", null, "https://test.az", null,
                "Almaniyadan avtomobil idxal edirik.",
                makes, List.of(), false, "+994501234567",
                null, null, null, null, null, null, null, null, null, null, null
        );
    }

    private BusinessApplicationRequest showroomRequest(String email) {
        return showroomRequest(email, List.of());
    }

    /** A Diler (officialRequested = false) stores no makes — they are not a brand grant. */
    private BusinessApplicationRequest showroomRequest(String email, List<String> makes) {
        return showroomRequest(email, makes, false);
    }

    private BusinessApplicationRequest showroomRequest(String email, List<String> makes, boolean officialRequested) {
        return new BusinessApplicationRequest(
                "Rauf", "Test", email, null,
                co, "7654321", null, "https://showroom.az", null,
                "Bakıda premium avtomobil satışı.",
                makes, List.of(), officialRequested, "+994501234567",
                null, null, null, null, null, null, null, null, null, null, null
        );
    }

    @Test
    void submit_persistsFullSalonProfile_andApproveSeedsItOntoTheDealer() throws Exception {
        User buyer = newBuyer("fullprofile");
        User admin = newAdmin("a-full");
        String cover = testCover(buyer.getId());
        String logo = ownLogo(buyer.getId());
        BusinessApplicationRequest request = new BusinessApplicationRequest(
                null, null, null, "Rəşad Məmmədov",
                co, "1112223", null, "https://fullsalon.az", "Xarici avtomobil idxalı",
                "Bakıda premium avtomobil salonu.",
                List.of(), List.of(), false, "+994501234567",
                "+994122223344", List.of("Nizami küç. 10", "Nizami küç. 12"), "Bakı", "B.e - Şənbə: 10:00 - 19:00",
                logo, List.of(cover),
                true, false, true, true, "salon@prime.az");

        BusinessApplicationResponse submitted = businessApplicationService.submit(buyer.getId(), request);
        assertEquals("+994122223344", submitted.phone());
        assertEquals(List.of("Nizami küç. 10", "Nizami küç. 12"), submitted.addresses());
        assertEquals("Nizami küç. 10", submitted.address(), "legacy single address mirrors addresses[0]");
        assertEquals("Bakı", submitted.city());
        assertEquals("B.e - Şənbə: 10:00 - 19:00", submitted.workingHours());
        assertEquals(logo, submitted.logoUrl());
        assertEquals(List.of(cover), submitted.coverPhotoUrls());
        assertTrue(submitted.offersFinancing());
        assertFalse(submitted.offersTradeIn());
        assertTrue(submitted.offersWarranty());
        assertTrue(submitted.offersTestDrive());

        businessApplicationService.approve(submitted.id(), admin);

        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        assertEquals("+994122223344", dealer.getPhone(), "public salon contact number is seeded, distinct from the account phone");
        assertEquals(List.of("Nizami küç. 10", "Nizami küç. 12"), dealer.getAddresses());
        assertEquals("Nizami küç. 10", dealer.getAddress());
        assertEquals("Bakı", dealer.getCity());
        assertEquals("B.e - Şənbə: 10:00 - 19:00", dealer.getWorkingHours());
        assertEquals(logo, dealer.getLogoUrl());
        assertEquals(List.of(cover), dealer.getCoverPhotoUrls());
        assertEquals(cover, dealer.getCoverPhotoUrl(), "primary cover mirrors the first list entry");
        assertEquals(Boolean.TRUE, dealer.getOffersFinancing());
        assertEquals(Boolean.FALSE, dealer.getOffersTradeIn());
        assertEquals(Boolean.TRUE, dealer.getOffersWarranty());
        assertEquals(Boolean.TRUE, dealer.getOffersTestDrive());
        assertEquals("Xarici avtomobil idxalı", dealer.getTagline());
    }

    @Test
    void submit_omittingOptionalProfileFields_leavesThemNull_andDealerUsesDefaults() {
        User buyer = newBuyer("nolocation");
        User admin = newAdmin("a-nolocation");

        BusinessApplicationResponse response = businessApplicationService.submit(
                buyer.getId(), dilerRequest(buyer.getEmail(), List.of("BMW")));

        assertNull(response.city());
        assertNull(response.address());
        assertNull(response.addresses());
        assertNull(response.workingHours());
        assertNull(response.logoUrl());
        assertNull(response.coverPhotoUrls());
        assertFalse(response.offersFinancing());
        assertEquals("Almaniyadan avtomobil idxal edirik.", response.notes());
        assertEquals("+994501234567", response.whatsapp());

        businessApplicationService.approve(response.id(), admin);
        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        assertNull(dealer.getLogoUrl(), "no logo → the name-initial fallback covers it on the UI");
        assertNull(dealer.getWorkingHours());
        assertEquals(Boolean.FALSE, dealer.getOffersTestDrive());
    }

    @Test
    void submit_normalizesLocalWhatsapp_andApproveSeedsDealer() {
        User buyer = newBuyer("whatsapp");
        User admin = newAdmin("a-wa");
        BusinessApplicationRequest request = new BusinessApplicationRequest(
                "Rauf", "Test", buyer.getEmail(), null,
                co, "7654321", null, null, null,
                "Bakıda avtomobil satışı.",
                List.of(), List.of(), false, "0501234567",
                null, null, null, null, null, null, null, null, null, null, null
        );

        BusinessApplicationResponse submitted = businessApplicationService.submit(buyer.getId(), request);
        assertEquals("+994501234567", submitted.whatsapp());
        assertEquals(List.of(), submitted.documents());

        businessApplicationService.approve(submitted.id(), admin);

        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        assertEquals("+994501234567", dealer.getWhatsapp());
    }

    @Test
    void submit_syncsFirstLastNameAndEmail_ontoTheAccount() {
        User buyer = newBuyer("syncnames");
        String newEmail = "synced-" + System.nanoTime() + "@example.com";

        businessApplicationService.submit(buyer.getId(), dilerRequest(newEmail, List.of("BMW")));

        User reloaded = userRepository.findById(buyer.getId()).orElseThrow();
        assertEquals("Elnur", reloaded.getFirstName());
        assertEquals("Test", reloaded.getLastName());
        assertEquals(newEmail, reloaded.getEmail());
    }

    @Test
    void submit_withEmailAlreadyUsedByAnotherAccount_rejected() {
        User existing = newBuyer("taken");
        User applicant = newBuyer("applicant");

        ApiException ex = assertThrows(ApiException.class, () -> businessApplicationService.submit(
                applicant.getId(), dilerRequest(existing.getEmail(), List.of("BMW"))));

        assertEquals(ErrorCode.AUTH_EMAIL_IN_USE, ex.getErrorCode());
    }

    @Test
    void submit_withoutMakes_accepted() {
        User buyer = newBuyer("nomakes");

        BusinessApplicationResponse response = businessApplicationService.submit(
                buyer.getId(), dilerRequest(buyer.getEmail(), List.of()));

        assertEquals(BusinessApplicationStatus.PENDING, response.status());
        assertTrue(response.operatesSalon());
        assertEquals(DealerBusinessType.SHOWROOM, response.businessType());
        assertEquals(List.of(), response.makes());
    }

    @Test
    void submit_showroomWithNoAddress_noLongerRejected_atThisStep() {
        User buyer = newBuyer("showroomnoaddr");

        BusinessApplicationResponse response = businessApplicationService.submit(
                buyer.getId(), showroomRequest(buyer.getEmail()));

        assertEquals(BusinessApplicationStatus.PENDING, response.status());
    }

    @Test
    void submit_secondSubmitWhilePending_reusesSameApplication() {
        User buyer = newBuyer("resubmit");

        BusinessApplicationResponse first = businessApplicationService.submit(
                buyer.getId(), dilerRequest(buyer.getEmail(), List.of("BMW")));
        BusinessApplicationResponse second = businessApplicationService.submit(
                buyer.getId(), dilerRequest(buyer.getEmail(), List.of("BMW", "Audi")));

        assertEquals(first.id(), second.id(), "a still-pending application must be updated in place, not duplicated");
        assertTrue(second.operatesSalon());
        assertEquals(List.of(), second.makes());
    }

    @Test
    void approve_dilerWithoutOfficialFlag_seedsReadyNotLive_staysUnverified_noGrants() {
        User buyer = newBuyer("dilerapprove");
        User admin = newAdmin("a1");
        BusinessApplicationResponse submitted = businessApplicationService.submit(
                buyer.getId(), dilerRequest(buyer.getEmail(), List.of("BMW", "Mercedes-Benz")));

        businessApplicationService.approve(submitted.id(), admin);

        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        assertFalse(dealer.isVerified(), "the verified-trust badge is a separate, later flow");
        assertTrue(dealer.isOperatesSalon());
        assertEquals(DealerBusinessType.SHOWROOM, dealer.getBusinessType());
        assertEquals(SalonStatus.READY, dealer.getSalonStatus(),
                "approval seeds the profile but never auto-publishes — the owner publishes it");
        assertEquals("https://test.az", dealer.getWebsite(), "website is pre-seeded from the application");

        List<DealerBrandAuthorization> auths = authorizationRepository.findByDealerIdOrderByMakeAsc(dealer.getId());
        assertEquals(0, auths.size());

        User reloadedUser = userRepository.findById(buyer.getId()).orElseThrow();
        assertEquals(Role.DEALER, reloadedUser.getRole(), "role must be promoted from BUYER to DEALER on approval");
    }

    @Test
    void approve_seedsSalonProfileAndVerificationDocs_staysUnverified() {
        User buyer = newBuyer("showroomapprove");
        User admin = newAdmin("a2");
        BusinessApplicationResponse submitted = businessApplicationService.submit(
                buyer.getId(), showroomRequest(buyer.getEmail()));

        businessApplicationService.approve(submitted.id(), admin);

        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        assertTrue(dealer.isOperatesSalon());
        assertFalse(dealer.isVerified(), "verified-trust is the separate DealerVerificationRequest flow");
        assertEquals(DealerBusinessType.SHOWROOM, dealer.getBusinessType());
        assertEquals(SalonStatus.READY, dealer.getSalonStatus(),
                "approval seeds the profile but never auto-publishes — the owner publishes it");
        assertEquals("https://showroom.az", dealer.getWebsite(), "website is pre-seeded from the application");
        assertEquals("Bakıda premium avtomobil satışı.", dealer.getDescription(), "notes seed the initial salon description");
        assertEquals("+994501234567", dealer.getWhatsapp(), "WhatsApp is pre-seeded from the application");

        DealerVerificationRequest verification = verificationRepository
                .findFirstByDealerIdOrderByCreatedAtDesc(dealer.getId()).orElseThrow();
        assertEquals("7654321", verification.getTaxId());
        assertTrue(verification.getDocuments() == null || verification.getDocuments().isEmpty(),
                "new applications no longer attach PDF documents");
    }

    @Test
    void approve_publishNow_activatesImmediately_whenMinimalDataIsThere() {
        User buyer = newBuyer("publishnow");
        User admin = newAdmin("a2b");
        BusinessApplicationResponse submitted = businessApplicationService.submit(
                buyer.getId(), showroomRequest(buyer.getEmail()));

        businessApplicationService.approve(submitted.id(), admin, true);

        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        assertEquals(SalonStatus.ACTIVE, dealer.getSalonStatus(),
                "admin ticked \"approve & publish now\" and the seeded profile already has a name and a phone");
        assertFalse(dealer.isVerified(),
                "publishing (even admin-triggered) is not the same as the admin trust-verify flow");
    }

    @Test
    void approve_withoutPublishNow_neverGoesLive_evenWhenDataIsComplete() {
        User buyer = newBuyer("nopublish");
        User admin = newAdmin("a2c");
        BusinessApplicationResponse submitted = businessApplicationService.submit(
                buyer.getId(), showroomRequest(buyer.getEmail()));

        businessApplicationService.approve(submitted.id(), admin, false);

        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        assertEquals(SalonStatus.READY, dealer.getSalonStatus());
        assertFalse(dealer.isVerified());
    }

    /**
     * Regression test for the 409 data.integrity_violation bug: a Showroom's "notes" (up to
     * 2000 chars, per BusinessApplicationRequest's own @Size) gets copied into dealer.description
     * on approval, but that column used to be capped at VARCHAR(1000) — approving any application
     * with notes over 1000 chars threw a generic, undiagnosable 409. The column is now
     * VARCHAR(4000) (V79 migration), matching the ceiling every description-writing DTO already
     * validated against.
     */
    @Test
    void approve_showroomWithNotesOverOneThousandChars_noLongerThrowsIntegrityViolation() {
        User buyer = newBuyer("longnotes");
        User admin = newAdmin("a5");
        String longNotes = "A".repeat(1640);
        BusinessApplicationRequest request = new BusinessApplicationRequest(
                "Rauf", "Test", buyer.getEmail(), null,
                co, "9999999", null, "https://longnotes.az", null,
                longNotes,
                List.of(), List.of(), false, "+994501234567",
                null, null, null, null, null, null, null, null, null, null, null
        );
        BusinessApplicationResponse submitted = businessApplicationService.submit(buyer.getId(), request);

        businessApplicationService.approve(submitted.id(), admin);

        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        assertEquals(longNotes, dealer.getDescription(), "the full 1640-char notes must persist, not be truncated or rejected");
        assertEquals(1640, dealer.getDescription().length());
    }

    @Test
    void adminUpdate_correctsFields_whilePending() {
        User buyer = newBuyer("adminedit");
        BusinessApplicationResponse submitted = businessApplicationService.submit(
                buyer.getId(), dilerRequest(buyer.getEmail(), List.of("BMW")));

        BusinessApplicationResponse updated = businessApplicationService.adminUpdate(submitted.id(),
                new AdminUpdateBusinessApplicationRequest("Fixed MMC", "7777777", "https://fixed.az", "Düzəldilmiş qeyd."));

        assertEquals("Fixed MMC", updated.companyName());
        assertEquals("7777777", updated.taxId());
        assertEquals("https://fixed.az", updated.website());
        assertEquals("Düzəldilmiş qeyd.", updated.notes());
        assertEquals(BusinessApplicationStatus.PENDING, updated.status(), "editing must not change the review status");
    }

    @Test
    void adminUpdate_onAlreadyApprovedApplication_rejected() {
        User buyer = newBuyer("editapproved");
        User admin = newAdmin("a6");
        BusinessApplicationResponse submitted = businessApplicationService.submit(
                buyer.getId(), dilerRequest(buyer.getEmail(), List.of("BMW")));
        businessApplicationService.approve(submitted.id(), admin);

        ApiException ex = assertThrows(ApiException.class, () -> businessApplicationService.adminUpdate(submitted.id(),
                new AdminUpdateBusinessApplicationRequest("Changed", "0000000", null, "Changed notes.")));

        assertEquals(ErrorCode.BUSINESS_APPLICATION_NOT_PENDING, ex.getErrorCode());
    }

    @Test
    void approve_showroomWithSubmittedMakes_withoutOfficialFlag_grantsNothing() {
        User buyer = newBuyer("showroommakes");
        User admin = newAdmin("a2b");
        BusinessApplicationResponse submitted = businessApplicationService.submit(
                buyer.getId(), showroomRequest(buyer.getEmail(), List.of("Hyundai", "Kia")));

        businessApplicationService.approve(submitted.id(), admin);

        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        List<DealerBrandAuthorization> auths = authorizationRepository.findByDealerIdOrderByMakeAsc(dealer.getId());
        assertEquals(0, auths.size(), "makes on a regular salon application are ignored");
        assertFalse(submitted.officialRequested());
    }

    @Test
    void submit_officialWithoutMakes_acceptedAndApproveSetsOfficialRepresentative() {
        User buyer = newBuyer("officialnomakes");
        User admin = newAdmin("a2c");

        BusinessApplicationResponse submitted = businessApplicationService.submit(
                buyer.getId(), showroomRequest(buyer.getEmail(), List.of(), true));

        assertTrue(submitted.officialRequested());

        businessApplicationService.approve(submitted.id(), admin);

        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        assertTrue(dealer.isOfficialRepresentative(), "dealer gets officialRepresentative = true");
    }

    @Test
    void approve_officialShowroom_setsOfficialRepresentative() {
        User buyer = newBuyer("officialmakes");
        User admin = newAdmin("a2d");
        BusinessApplicationResponse submitted = businessApplicationService.submit(
                buyer.getId(), showroomRequest(buyer.getEmail(), List.of("Changan", "Haval"), true));

        assertTrue(submitted.officialRequested());
        assertEquals(DealerBusinessType.SHOWROOM, submitted.businessType());

        businessApplicationService.approve(submitted.id(), admin);

        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        assertTrue(dealer.isOfficialRepresentative(), "dealer gets officialRepresentative = true");
    }

    @Test
    void submit_whenAlreadyADealer_rejectedInsteadOfSwitchingBusinessType() {
        User buyer = newBuyer("alreadydealer");
        User admin = newAdmin("a4");
        BusinessApplicationResponse first = businessApplicationService.submit(
                buyer.getId(), showroomRequest(buyer.getEmail()));
        businessApplicationService.approve(first.id(), admin);

        ApiException ex = assertThrows(ApiException.class, () -> businessApplicationService.submit(
                buyer.getId(), dilerRequest(buyer.getEmail(), List.of("BMW"))));

        assertEquals(ErrorCode.DEALER_ALREADY_HAS_BUSINESS_TYPE, ex.getErrorCode());
        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        assertEquals(DealerBusinessType.SHOWROOM, dealer.getBusinessType(), "business type must not have switched");
    }

    @Test
    void reject_setsStatusAndReviewNote() {
        User buyer = newBuyer("reject");
        User admin = newAdmin("a3");
        BusinessApplicationResponse submitted = businessApplicationService.submit(
                buyer.getId(), dilerRequest(buyer.getEmail(), List.of("BMW")));

        BusinessApplicationResponse rejected = businessApplicationService.reject(submitted.id(), "Sənədlər natamamdır", admin);

        assertEquals(BusinessApplicationStatus.REJECTED, rejected.status());
        assertEquals("Sənədlər natamamdır", rejected.reviewNote());
    }

    @Test
    void getForDealer_returnsNull_whenNoApplicationExists() {
        User buyer = newBuyer("noapp");

        assertNull(businessApplicationService.getForDealer(buyer.getId()));
    }

    @Test
    void getForDealer_returnsMostRecentApplication() {
        User buyer = newBuyer("latestapp");
        businessApplicationService.submit(buyer.getId(), dilerRequest(buyer.getEmail(), List.of("BMW")));

        BusinessApplicationResponse latest = businessApplicationService.getForDealer(buyer.getId());

        assertNotNull(latest);
        assertEquals(co, latest.companyName());
    }

    @Test
    void submit_duplicateCompanyName_againstLiveDealer_rejected() {
        User owner = newBuyer("nameowner");
        User admin = newAdmin("a-dup1");
        businessApplicationService.approve(
                businessApplicationService.submit(owner.getId(), showroomRequest(owner.getEmail())).id(), admin);

        User other = newBuyer("nametaker");
        BusinessApplicationRequest clashing = new BusinessApplicationRequest(
                "Nail", "Test", other.getEmail(), null,
                "  " + co.toLowerCase() + "  ", "5550000", null, null, null, null,
                List.of(), List.of(), false, null,
                null, null, null, null, null, null, null, null, null, null, null
        );

        ApiException ex = assertThrows(ApiException.class,
                () -> businessApplicationService.submit(other.getId(), clashing));
        assertEquals(ErrorCode.DEALER_COMPANY_NAME_TAKEN, ex.getErrorCode());
    }

    @Test
    void submit_duplicateCompanyName_againstAnotherUsersPendingApplication_rejected() {
        User first = newBuyer("pend1");
        businessApplicationService.submit(first.getId(), showroomRequest(first.getEmail()));

        User second = newBuyer("pend2");
        ApiException ex = assertThrows(ApiException.class,
                () -> businessApplicationService.submit(second.getId(), showroomRequest(second.getEmail())));
        assertEquals(ErrorCode.DEALER_COMPANY_NAME_TAKEN, ex.getErrorCode());
    }

    @Test
    void submit_resubmitOwnPendingApplicationWithSameName_allowed() {
        User buyer = newBuyer("ownresubmit");

        BusinessApplicationResponse first = businessApplicationService.submit(buyer.getId(), showroomRequest(buyer.getEmail()));
        BusinessApplicationResponse second = businessApplicationService.submit(buyer.getId(), showroomRequest(buyer.getEmail()));

        assertEquals(first.id(), second.id());
    }

    @Test
    void submit_persistsTagline_andApproveSeedsItOntoDealer() {
        User buyer = newBuyer("tagline");
        User admin = newAdmin("a-tag");
        BusinessApplicationRequest request = new BusinessApplicationRequest(
                "Rauf", "Test", buyer.getEmail(), null,
                co, null, null, null, "Avtomobillərin xaricdən gətirilməsi",
                null, List.of(), List.of(), false, null,
                null, null, null, null, null, null, null, null, null, null, null
        );

        BusinessApplicationResponse submitted = businessApplicationService.submit(buyer.getId(), request);
        assertEquals("Avtomobillərin xaricdən gətirilməsi", submitted.tagline());

        businessApplicationService.approve(submitted.id(), admin);
        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        assertEquals("Avtomobillərin xaricdən gətirilməsi", dealer.getTagline());
    }

    @Test
    void submit_withApplicantName_writesSplitNameToTheAccount() {
        User buyer = newBuyer("applicantname");
        BusinessApplicationRequest request = new BusinessApplicationRequest(
                null, null, null, "Rəşad Məmmədov",
                co, null, null, null, null, null,
                List.of(), List.of(), false, null,
                null, null, null, null, null, null, null, null, null, null, null
        );

        businessApplicationService.submit(buyer.getId(), request);

        User reloaded = userRepository.findById(buyer.getId()).orElseThrow();
        assertEquals("Rəşad", reloaded.getFirstName());
        assertEquals("Məmmədov", reloaded.getLastName());
    }

    @Test
    void submit_withoutTaxIdOrWhatsapp_accepted() {
        User buyer = newBuyer("minimal");
        BusinessApplicationRequest request = new BusinessApplicationRequest(
                "Aysu", "Test", buyer.getEmail(), null,
                co, null, null, null, null, null,
                List.of(), List.of(), false, null,
                null, null, null, null, null, null, null, null, null, null, null
        );

        BusinessApplicationResponse response = businessApplicationService.submit(buyer.getId(), request);

        assertEquals(BusinessApplicationStatus.PENDING, response.status());
        assertNull(response.taxId());
        assertNull(response.whatsapp());
    }

    @Test
    void submit_distributorWithMakes_approveGrantsOfficialRepresentative() {
        User buyer = newBuyer("distributor");
        User admin = newAdmin("a-dist");
        BusinessApplicationResponse submitted = businessApplicationService.submit(
                buyer.getId(), showroomRequest(buyer.getEmail(), List.of("Toyota", "Lexus"), true));

        assertTrue(submitted.officialRequested());
        assertEquals(List.of("Toyota", "Lexus"), submitted.makes());

        businessApplicationService.approve(submitted.id(), admin);
        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        assertTrue(dealer.isOfficialRepresentative());
        List<DealerBrandAuthorization> auths = authorizationRepository.findByDealerIdOrderByMakeAsc(dealer.getId());
        assertEquals(2, auths.size());
        assertEquals(DealerBrandAuthorizationType.OFFICIAL_REPRESENTATIVE, auths.get(0).getAuthorizationType());
    }

    @Test
    void byStatus_filtersTheAdminQueue() {
        User buyer = newBuyer("statusfilter");
        User admin = newAdmin("a-status");
        Long id = businessApplicationService.submit(buyer.getId(), showroomRequest(buyer.getEmail())).id();

        var pending = org.springframework.data.domain.PageRequest.of(0, 20);
        assertTrue(businessApplicationService.byStatus(BusinessApplicationStatus.PENDING, pending)
                .getContent().stream().anyMatch(a -> a.id().equals(id)));
        assertTrue(businessApplicationService.byStatus(BusinessApplicationStatus.APPROVED, pending)
                .getContent().stream().noneMatch(a -> a.id().equals(id)));

        businessApplicationService.approve(id, admin);

        assertTrue(businessApplicationService.byStatus(BusinessApplicationStatus.PENDING, pending)
                .getContent().stream().noneMatch(a -> a.id().equals(id)));
        assertTrue(businessApplicationService.byStatus(BusinessApplicationStatus.APPROVED, pending)
                .getContent().stream().anyMatch(a -> a.id().equals(id)));
    }
}
