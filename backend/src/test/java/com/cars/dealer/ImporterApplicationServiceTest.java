package com.cars.dealer;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.dealer.dto.AdminUpdateImporterApplicationRequest;
import com.cars.dealer.dto.ImporterApplicationRequest;
import com.cars.dealer.dto.ImporterApplicationResponse;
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
class ImporterApplicationServiceTest {

    @Autowired private ImporterApplicationService importerApplicationService;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private DealerBrandAuthorizationRepository authorizationRepository;
    @Autowired private DealerVerificationRepository verificationRepository;
    @Autowired private JdbcTemplate jdbcTemplate;

    private final List<Long> createdUserIds = new ArrayList<>();

    @AfterEach
    void cleanUp() {
        for (Long userId : createdUserIds) {
            jdbcTemplate.update("DELETE FROM dealer_brand_authorizations WHERE dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM dealer_verification_requests WHERE dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)", userId);
            jdbcTemplate.update("DELETE FROM importer_applications WHERE user_id = ? OR reviewed_by = ?", userId, userId);
            jdbcTemplate.update("DELETE FROM dealers WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM notifications WHERE user_id = ?", userId);
            jdbcTemplate.update("DELETE FROM users WHERE id = ?", userId);
        }
        createdUserIds.clear();
    }

    private User newBuyer(String label) {
        User user = userRepository.save(User.builder()
                .email("importertest-" + label + "-" + System.nanoTime() + "@example.com")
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
                .email("importertest-admin-" + label + "-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Admin")
                .lastName(label)
                .phone("+99451" + (1000000 + ThreadLocalRandom.current().nextInt(9000000)))
                .role(Role.ADMIN)
                .build());
        createdUserIds.add(user.getId());
        return user;
    }

    private ImporterApplicationRequest importerRequest(String email, List<String> makes) {
        return new ImporterApplicationRequest(
                "Elnur", "Test", email,
                "Test Import MMC", "1234567", null, "https://test.az",
                "Almaniyadan avtomobil idxal edirik.",
                DealerBusinessType.SHOWROOM, makes, List.of(), null, false, "+994501234567");
    }

    private ImporterApplicationRequest showroomRequest(String email) {
        return showroomRequest(email, List.of());
    }

    /** A Showroom without officialRequested stores no makes — they are not a brand grant. */
    private ImporterApplicationRequest showroomRequest(String email, List<String> makes) {
        return showroomRequest(email, makes, false);
    }

    private ImporterApplicationRequest showroomRequest(String email, List<String> makes, boolean officialRequested) {
        return new ImporterApplicationRequest(
                "Rauf", "Test", email,
                "Test Showroom MMC", "7654321", null, "https://showroom.az",
                "Bakıda premium avtomobil satışı.",
                DealerBusinessType.SHOWROOM, makes, List.of(), officialRequested, true, "+994501234567");
    }

    @Test
    void submit_doesNotCollectCityOrAddress_anymore() {
        User buyer = newBuyer("nolocation");

        ImporterApplicationResponse response = importerApplicationService.submit(
                buyer.getId(), importerRequest(buyer.getEmail(), List.of("BMW")));

        assertNull(response.city(), "city is no longer part of the first-step request");
        assertNull(response.address(), "address is no longer part of the first-step request");
        assertEquals("Almaniyadan avtomobil idxal edirik.", response.notes());
        assertEquals("+994501234567", response.whatsapp());
        assertEquals(List.of(), response.documents());
    }

    @Test
    void submit_normalizesLocalWhatsapp_andApproveSeedsDealer() {
        User buyer = newBuyer("whatsapp");
        User admin = newAdmin("a-wa");
        ImporterApplicationRequest request = new ImporterApplicationRequest(
                "Rauf", "Test", buyer.getEmail(),
                "WhatsApp Salon MMC", "7654321", null, null,
                "Bakıda avtomobil satışı.",
                DealerBusinessType.SHOWROOM, List.of(), List.of(), false, true, "0501234567");

        ImporterApplicationResponse submitted = importerApplicationService.submit(buyer.getId(), request);
        assertEquals("+994501234567", submitted.whatsapp());
        assertEquals(List.of(), submitted.documents());

        importerApplicationService.approve(submitted.id(), admin);

        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        assertEquals("+994501234567", dealer.getWhatsapp());
    }

    @Test
    void submit_syncsFirstLastNameAndEmail_ontoTheAccount() {
        User buyer = newBuyer("syncnames");
        String newEmail = "synced-" + System.nanoTime() + "@example.com";

        importerApplicationService.submit(buyer.getId(), importerRequest(newEmail, List.of("BMW")));

        User reloaded = userRepository.findById(buyer.getId()).orElseThrow();
        assertEquals("Elnur", reloaded.getFirstName());
        assertEquals("Test", reloaded.getLastName());
        assertEquals(newEmail, reloaded.getEmail());
    }

    @Test
    void submit_withEmailAlreadyUsedByAnotherAccount_rejected() {
        User existing = newBuyer("taken");
        User applicant = newBuyer("applicant");

        ApiException ex = assertThrows(ApiException.class, () -> importerApplicationService.submit(
                applicant.getId(), importerRequest(existing.getEmail(), List.of("BMW"))));

        assertEquals(ErrorCode.AUTH_EMAIL_IN_USE, ex.getErrorCode());
    }

    @Test
    void submit_nonSalonWithoutMakes_accepted() {
        User buyer = newBuyer("nomakes");

        ImporterApplicationResponse response = importerApplicationService.submit(
                buyer.getId(), importerRequest(buyer.getEmail(), List.of()));

        assertEquals(ImporterApplicationStatus.PENDING, response.status());
        assertFalse(response.operatesSalon());
        assertEquals(DealerBusinessType.SHOWROOM, response.businessType());
        assertEquals(List.of(), response.makes());
    }

    @Test
    void submit_showroomWithNoAddress_noLongerRejected_atThisStep() {
        User buyer = newBuyer("showroomnoaddr");

        ImporterApplicationResponse response = importerApplicationService.submit(
                buyer.getId(), showroomRequest(buyer.getEmail()));

        assertEquals(ImporterApplicationStatus.PENDING, response.status());
    }

    @Test
    void submit_secondSubmitWhilePending_reusesSameApplication() {
        User buyer = newBuyer("resubmit");

        ImporterApplicationResponse first = importerApplicationService.submit(
                buyer.getId(), importerRequest(buyer.getEmail(), List.of("BMW")));
        ImporterApplicationResponse second = importerApplicationService.submit(
                buyer.getId(), importerRequest(buyer.getEmail(), List.of("BMW", "Audi")));

        assertEquals(first.id(), second.id(), "a still-pending application must be updated in place, not duplicated");
        assertFalse(second.operatesSalon());
        assertEquals(List.of(), second.makes());
    }

    @Test
    void approve_nonSalon_seedsDraftProfile_staysUnverified_noForcedGrants() {
        User buyer = newBuyer("importerapprove");
        User admin = newAdmin("a1");
        ImporterApplicationResponse submitted = importerApplicationService.submit(
                buyer.getId(), importerRequest(buyer.getEmail(), List.of("BMW", "Mercedes-Benz")));

        importerApplicationService.approve(submitted.id(), admin);

        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        assertFalse(dealer.isVerified(), "every dealer completes a profile before going live");
        assertFalse(dealer.isOperatesSalon());
        assertEquals(DealerBusinessType.SHOWROOM, dealer.getBusinessType());
        assertEquals(SalonStatus.DRAFT, dealer.getSalonStatus());
        assertEquals("https://test.az", dealer.getWebsite(), "website is pre-seeded from the application");

        List<DealerBrandAuthorization> auths = authorizationRepository.findByDealerIdOrderByMakeAsc(dealer.getId());
        assertEquals(0, auths.size());

        User reloadedUser = userRepository.findById(buyer.getId()).orElseThrow();
        assertEquals(Role.DEALER, reloadedUser.getRole(), "role must be promoted from BUYER to DEALER on approval");
    }

    @Test
    void approve_showroom_staysUnverified_seedsSalonProfileAndVerificationDocs() {
        User buyer = newBuyer("showroomapprove");
        User admin = newAdmin("a2");
        ImporterApplicationResponse submitted = importerApplicationService.submit(
                buyer.getId(), showroomRequest(buyer.getEmail()));

        importerApplicationService.approve(submitted.id(), admin);

        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        assertTrue(dealer.isOperatesSalon());
        assertFalse(dealer.isVerified(), "showrooms stay unverified — they go through the separate salon review pipeline");
        assertEquals(DealerBusinessType.SHOWROOM, dealer.getBusinessType());
        assertEquals(SalonStatus.DRAFT, dealer.getSalonStatus());
        assertEquals("https://showroom.az", dealer.getWebsite(), "website is pre-seeded from the application");
        assertEquals("Bakıda premium avtomobil satışı.", dealer.getDescription(), "notes seed the initial salon description");
        assertEquals("+994501234567", dealer.getWhatsapp(), "WhatsApp is pre-seeded from the application");

        DealerVerificationRequest verification = verificationRepository
                .findFirstByDealerIdOrderByCreatedAtDesc(dealer.getId()).orElseThrow();
        assertEquals("7654321", verification.getTaxId());
        assertTrue(verification.getDocuments() == null || verification.getDocuments().isEmpty(),
                "new applications no longer attach PDF documents");
    }

    /**
     * Regression test for the 409 data.integrity_violation bug: a Showroom's "notes" (up to
     * 2000 chars, per ImporterApplicationRequest's own @Size) gets copied into dealer.description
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
        ImporterApplicationRequest request = new ImporterApplicationRequest(
                "Rauf", "Test", buyer.getEmail(),
                "Long Notes MMC", "9999999", null, "https://longnotes.az",
                longNotes,
                DealerBusinessType.SHOWROOM, List.of(), List.of(), null, true, "+994501234567");
        ImporterApplicationResponse submitted = importerApplicationService.submit(buyer.getId(), request);

        importerApplicationService.approve(submitted.id(), admin);

        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        assertEquals(longNotes, dealer.getDescription(), "the full 1640-char notes must persist, not be truncated or rejected");
        assertEquals(1640, dealer.getDescription().length());
    }

    @Test
    void adminUpdate_correctsFields_whilePending() {
        User buyer = newBuyer("adminedit");
        ImporterApplicationResponse submitted = importerApplicationService.submit(
                buyer.getId(), importerRequest(buyer.getEmail(), List.of("BMW")));

        ImporterApplicationResponse updated = importerApplicationService.adminUpdate(submitted.id(),
                new AdminUpdateImporterApplicationRequest("Fixed MMC", "7777777", "https://fixed.az", "Düzəldilmiş qeyd."));

        assertEquals("Fixed MMC", updated.companyName());
        assertEquals("7777777", updated.taxId());
        assertEquals("https://fixed.az", updated.website());
        assertEquals("Düzəldilmiş qeyd.", updated.notes());
        assertEquals(ImporterApplicationStatus.PENDING, updated.status(), "editing must not change the review status");
    }

    @Test
    void adminUpdate_onAlreadyApprovedApplication_rejected() {
        User buyer = newBuyer("editapproved");
        User admin = newAdmin("a6");
        ImporterApplicationResponse submitted = importerApplicationService.submit(
                buyer.getId(), importerRequest(buyer.getEmail(), List.of("BMW")));
        importerApplicationService.approve(submitted.id(), admin);

        ApiException ex = assertThrows(ApiException.class, () -> importerApplicationService.adminUpdate(submitted.id(),
                new AdminUpdateImporterApplicationRequest("Changed", "0000000", null, "Changed notes.")));

        assertEquals(ErrorCode.IMPORTER_APPLICATION_NOT_PENDING, ex.getErrorCode());
    }

    @Test
    void approve_showroomWithSubmittedMakes_withoutOfficialFlag_grantsNothing() {
        User buyer = newBuyer("showroommakes");
        User admin = newAdmin("a2b");
        ImporterApplicationResponse submitted = importerApplicationService.submit(
                buyer.getId(), showroomRequest(buyer.getEmail(), List.of("Hyundai", "Kia")));

        importerApplicationService.approve(submitted.id(), admin);

        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        List<DealerBrandAuthorization> auths = authorizationRepository.findByDealerIdOrderByMakeAsc(dealer.getId());
        assertEquals(0, auths.size(), "makes on a regular salon application are ignored");
        assertFalse(submitted.officialRequested());
    }

    @Test
    void submit_officialWithoutMakes_rejected() {
        User buyer = newBuyer("officialnomakes");

        ApiException ex = assertThrows(ApiException.class, () -> importerApplicationService.submit(
                buyer.getId(), showroomRequest(buyer.getEmail(), List.of(), true)));

        assertEquals(ErrorCode.VALIDATION_REQUIRED, ex.getErrorCode());
    }

    @Test
    void approve_officialShowroom_grantsOfficialRepresentativeForSubmittedMakes() {
        User buyer = newBuyer("officialmakes");
        User admin = newAdmin("a2c");
        ImporterApplicationResponse submitted = importerApplicationService.submit(
                buyer.getId(), showroomRequest(buyer.getEmail(), List.of("Changan", "Haval"), true));

        assertTrue(submitted.officialRequested());
        assertEquals(DealerBusinessType.SHOWROOM, submitted.businessType());
        assertEquals(List.of("Changan", "Haval"), submitted.makes());

        importerApplicationService.approve(submitted.id(), admin);

        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        List<DealerBrandAuthorization> auths = authorizationRepository.findByDealerIdOrderByMakeAsc(dealer.getId());
        assertEquals(2, auths.size());
        assertTrue(auths.stream().allMatch(a ->
                a.getAuthorizationType() == DealerBrandAuthorizationType.OFFICIAL_REPRESENTATIVE
                        && a.getStatus() == DealerBrandAuthorizationStatus.ACTIVE));
    }

    @Test
    void submit_officialRequested_forcesShowroomEvenIfImporterTypeSent() {
        User buyer = newBuyer("officialcoerce");
        ImporterApplicationRequest request = new ImporterApplicationRequest(
                "Elnur", "Test", buyer.getEmail(),
                "Test Import MMC", "1234567", null, "https://test.az",
                "Almaniyadan avtomobil idxal edirik.",
                DealerBusinessType.IMPORTER, List.of("BMW"), List.of(), true, false, "+994501234567");

        ImporterApplicationResponse response = importerApplicationService.submit(buyer.getId(), request);

        assertEquals(DealerBusinessType.SHOWROOM, response.businessType());
        assertTrue(response.officialRequested());
        assertFalse(response.operatesSalon());
        assertEquals(List.of("BMW"), response.makes());
    }

    @Test
    void submit_whenAlreadyADealer_rejectedInsteadOfSwitchingBusinessType() {
        User buyer = newBuyer("alreadydealer");
        User admin = newAdmin("a4");
        ImporterApplicationResponse first = importerApplicationService.submit(
                buyer.getId(), showroomRequest(buyer.getEmail()));
        importerApplicationService.approve(first.id(), admin);

        ApiException ex = assertThrows(ApiException.class, () -> importerApplicationService.submit(
                buyer.getId(), importerRequest(buyer.getEmail(), List.of("BMW"))));

        assertEquals(ErrorCode.DEALER_ALREADY_HAS_BUSINESS_TYPE, ex.getErrorCode());
        Dealer dealer = dealerRepository.findByUserId(buyer.getId()).orElseThrow();
        assertEquals(DealerBusinessType.SHOWROOM, dealer.getBusinessType(), "business type must not have switched");
    }

    @Test
    void reject_setsStatusAndReviewNote() {
        User buyer = newBuyer("reject");
        User admin = newAdmin("a3");
        ImporterApplicationResponse submitted = importerApplicationService.submit(
                buyer.getId(), importerRequest(buyer.getEmail(), List.of("BMW")));

        ImporterApplicationResponse rejected = importerApplicationService.reject(submitted.id(), "Sənədlər natamamdır", admin);

        assertEquals(ImporterApplicationStatus.REJECTED, rejected.status());
        assertEquals("Sənədlər natamamdır", rejected.reviewNote());
    }

    @Test
    void getForDealer_returnsNull_whenNoApplicationExists() {
        User buyer = newBuyer("noapp");

        assertNull(importerApplicationService.getForDealer(buyer.getId()));
    }

    @Test
    void getForDealer_returnsMostRecentApplication() {
        User buyer = newBuyer("latestapp");
        importerApplicationService.submit(buyer.getId(), importerRequest(buyer.getEmail(), List.of("BMW")));

        ImporterApplicationResponse latest = importerApplicationService.getForDealer(buyer.getId());

        assertNotNull(latest);
        assertEquals("Test Import MMC", latest.companyName());
    }
}
