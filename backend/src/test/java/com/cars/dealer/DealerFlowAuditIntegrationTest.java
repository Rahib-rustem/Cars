package com.cars.dealer;

import com.cars.admin.AdminService;
import com.cars.admin.dto.AdminCreateDealerRequest;
import com.cars.admin.dto.AdminUpdateDealerRequest;
import com.cars.admin.dto.DealerBrandAuthorizationRequest;
import com.cars.car.CarCondition;
import com.cars.car.CarRepository;
import com.cars.car.CarService;
import com.cars.car.CarStatus;
import com.cars.car.FuelType;
import com.cars.car.Transmission;
import com.cars.car.CarResponse;
import com.cars.car.CreateCarRequest;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.dealer.dto.AdminUpdateBusinessApplicationRequest;
import com.cars.dealer.dto.BusinessApplicationRequest;
import com.cars.dealer.dto.BusinessApplicationResponse;
import com.cars.dealer.dto.DealerPublicResponse;
import com.cars.dealer.dto.SalonProfileRequest;
import com.cars.media.MediaUploadRegistry;
import com.cars.user.Role;
import com.cars.user.User;
import com.cars.user.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.jdbc.core.JdbcTemplate;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.ThreadLocalRandom;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * The dealer-flow audit of 2026-11-14 (docs/BUSINESS_FLOW.md §16): every finding fixed there has
 * its case here, against the real database — application decisions, Rəsmi per make, legacy grant
 * revocation, a blocked salon's team, admin delete, clearing salon fields, the login phone, a
 * manager's uploads, the first salon review, company-name uniqueness, the admin phone rules and
 * the public verified flag.
 */
@SpringBootTest(properties = "app.product.order-listings-enabled=true")
class DealerFlowAuditIntegrationTest {

    @Autowired private BusinessApplicationService applications;
    @Autowired private DealerSalonService salons;
    @Autowired private DealerAccessService access;
    @Autowired private DealerPublicService publicDealers;
    @Autowired private AdminService adminService;
    @Autowired private CarService carService;
    @Autowired private CarRepository carRepository;
    @Autowired private UserRepository userRepository;
    @Autowired private DealerRepository dealerRepository;
    @Autowired private DealerOperatorRepository operatorRepository;
    @Autowired private DealerBrandAuthorizationRepository grants;
    @Autowired private BusinessApplicationRepository applicationRepository;
    @Autowired private MediaUploadRegistry uploadRegistry;
    @Autowired private JdbcTemplate jdbc;
    @Autowired private org.springframework.transaction.PlatformTransactionManager txManager;
    private org.springframework.transaction.support.TransactionTemplate tx;

    @org.junit.jupiter.api.BeforeEach
    void setUp() {
        tx = new org.springframework.transaction.support.TransactionTemplate(txManager);
    }

    @Value("${app.media.local.public-url:http://localhost:8080/media/files}") private String mediaUrl;

    private final List<Long> users = new ArrayList<>();
    private final String co = "Audit Co " + System.nanoTime();

    @AfterEach
    void cleanUp() {
        for (Long id : users) {
            jdbc.update("DELETE FROM cars WHERE dealer_id IN (SELECT id FROM dealers WHERE user_id = ?) OR owner_id = ?", id, id);
            jdbc.update("DELETE FROM dealer_operators WHERE user_id = ? OR dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)", id, id);
            jdbc.update("DELETE FROM dealer_brand_authorizations WHERE dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)", id);
            jdbc.update("DELETE FROM dealer_verification_requests WHERE dealer_id IN (SELECT id FROM dealers WHERE user_id = ?)", id);
            jdbc.update("DELETE FROM business_applications WHERE user_id = ? OR reviewed_by = ?", id, id);
            jdbc.update("UPDATE dealers SET verified_by = NULL WHERE verified_by = ?", id);
            jdbc.update("DELETE FROM dealers WHERE user_id = ?", id);
            jdbc.update("DELETE FROM notifications WHERE user_id = ?", id);
            jdbc.update("DELETE FROM users WHERE id = ?", id);
        }
        users.clear();
    }

    // ─── fixtures ───────────────────────────────────────────────────────────

    private String phone() {
        return "+99455" + (1000000 + ThreadLocalRandom.current().nextInt(9000000));
    }

    private User user(String label, Role role) {
        User u = userRepository.save(User.builder()
                .email("audit-" + label + "-" + System.nanoTime() + "@example.com")
                .password("")
                .firstName("Audit")
                .lastName(label)
                .phone(phone())
                .role(role)
                .build());
        users.add(u.getId());
        return u;
    }

    private Dealer dealer(User owner, String name, SalonStatus status) {
        Dealer d = Dealer.builder().companyName(name).user(owner).build();
        d.setSalonStatus(status);
        d.setBusinessType(DealerBusinessType.SHOWROOM);
        return dealerRepository.save(d);
    }

    private User member(Dealer salon, DealerTeamRole role) {
        User m = user("member", Role.DEALER);
        operatorRepository.save(DealerOperator.builder()
                .dealer(salon).user(m).role(role).status(DealerOperator.Status.ACTIVE).build());
        return m;
    }

    private DealerBrandAuthorization grant(Dealer salon, String make, DealerBrandAuthorizationType type) {
        DealerBrandAuthorization g = new DealerBrandAuthorization();
        g.setDealer(salon);
        g.setMake(make);
        g.setAuthorizationType(type);
        g.setStatus(DealerBrandAuthorizationStatus.ACTIVE);
        return grants.save(g);
    }

    private String ownLogo(Long uploaderId) {
        String key = uploaderId + "/photos/logo-" + UUID.randomUUID() + ".png";
        uploadRegistry.registerPending(key, uploaderId, null, "LOGO");
        uploadRegistry.markConfirmed(key, "LOGO", 300, 300);
        return mediaUrl + "/" + key;
    }

    /** An in-stock listing with three confirmed photos (unique year/mileage per call). */
    private CreateCarRequest listing(String make, boolean byOrder) {
        CreateCarRequest r = new CreateCarRequest();
        r.setMake(make);
        r.setModel("Audit Model");
        r.setYear(2012 + ThreadLocalRandom.current().nextInt(12));
        r.setPrice(BigDecimal.valueOf(15000 + ThreadLocalRandom.current().nextInt(20000)));
        r.setMileage(ThreadLocalRandom.current().nextInt(1000, 250000));
        r.setColor("Ağ");
        r.setFuelType(FuelType.GASOLINE);
        r.setTransmission(Transmission.AUTOMATIC);
        r.setCondition(CarCondition.USED);
        r.setLocation("Bakı");
        r.setAvailableByOrder(byOrder);
        if (byOrder) r.setCustomsIncluded(true);
        String draft = UUID.randomUUID().toString();
        List<String> urls = new ArrayList<>();
        for (int i = 1; i <= (byOrder ? 7 : 3); i++) {
            String key = "draft-" + draft + "/photos/audit-" + i + ".jpg";
            uploadRegistry.registerPending(key, null, draft, "IMAGE");
            uploadRegistry.markConfirmed(key, "IMAGE", 1024, 768);
            urls.add(mediaUrl + "/" + key);
        }
        r.setImageUrls(urls);
        return r;
    }

    private BusinessApplicationRequest application(List<String> makes, boolean official) {
        return new BusinessApplicationRequest(
                "Audit", "Applicant", null, null,
                co, "1234567", null, null, null,
                "Bakıda avtomobil satışı.",
                makes, List.of(), official, "+994501234567",
                null, null, null, null, null, null, null, null, null, null, null);
    }

    private static void expect(ErrorCode code, org.junit.jupiter.api.function.Executable action) {
        ApiException ex = assertThrows(ApiException.class, action);
        assertEquals(code, ex.getErrorCode());
    }

    /** The async AI moderation started by createCar saves the whole row when it finishes. */
    private void awaitModeration(Long carId) {
        long deadline = System.currentTimeMillis() + 15_000;
        while (carRepository.findById(carId).orElseThrow().getModerationCheckedAt() == null) {
            if (System.currentTimeMillis() > deadline) {
                throw new AssertionError("moderation of car " + carId + " did not finish");
            }
            try { Thread.sleep(100); } catch (InterruptedException e) { Thread.currentThread().interrupt(); return; }
        }
    }

    private boolean official(Long carId) {
        return Boolean.TRUE.equals(carRepository.findById(carId).orElseThrow().getIsOfficial());
    }

    // ─── 1. an application is decided once ─────────────────────────────────

    @Test
    void approvedApplication_cannotBeApprovedAgain_norRejected_andKeepsTheAdminsLaterRəsmiChange() {
        User buyer = user("twice", Role.BUYER);
        User admin = user("admin", Role.ADMIN);
        BusinessApplicationResponse app = applications.submit(buyer.getId(), application(List.of("BMW"), true));
        applications.approve(app.id(), admin);
        Dealer d = dealerRepository.findOwnedByUserId(buyer.getId()).orElseThrow();
        d.setOfficialRepresentative(false); // the admin's later decision
        dealerRepository.save(d);

        expect(ErrorCode.BUSINESS_APPLICATION_NOT_PENDING, () -> applications.approve(app.id(), admin));
        expect(ErrorCode.BUSINESS_APPLICATION_NOT_PENDING, () -> applications.reject(app.id(), "Səbəb mətni burada", admin));

        assertFalse(dealerRepository.findOwnedByUserId(buyer.getId()).orElseThrow().isOfficialRepresentative(),
                "a second approve would have put Rəsmi back from the old application");
        assertEquals(BusinessApplicationStatus.APPROVED, applicationRepository.findById(app.id()).orElseThrow().getStatus());
        assertEquals(Role.DEALER, userRepository.findById(buyer.getId()).orElseThrow().getRole());
    }

    @Test
    void rejectedApplication_cannotBeApproved() {
        User buyer = user("rejected", Role.BUYER);
        User admin = user("admin", Role.ADMIN);
        BusinessApplicationResponse app = applications.submit(buyer.getId(), application(List.of(), false));
        applications.reject(app.id(), "VÖEN sənədi oxunmur", admin);

        expect(ErrorCode.BUSINESS_APPLICATION_NOT_PENDING, () -> applications.approve(app.id(), admin));
        assertTrue(dealerRepository.findOwnedByUserId(buyer.getId()).isEmpty());
        assertEquals(Role.BUYER, userRepository.findById(buyer.getId()).orElseThrow().getRole());
    }

    @Test
    void unknownApplication_saysApplicationNotFound() {
        User admin = user("admin", Role.ADMIN);
        expect(ErrorCode.BUSINESS_APPLICATION_NOT_FOUND, () -> applications.approve(-42L, admin));
    }

    @Test
    void applicantWhoJoinedAnotherSalonsTeam_isNotApproved_soTheyNeverHoldTwoSalons() {
        User buyer = user("joiner", Role.BUYER);
        User admin = user("admin", Role.ADMIN);
        BusinessApplicationResponse app = applications.submit(buyer.getId(), application(List.of(), false));
        Dealer other = dealer(user("otherowner", Role.DEALER), co + " other", SalonStatus.ACTIVE);
        operatorRepository.save(DealerOperator.builder()
                .dealer(other).user(buyer).role(DealerTeamRole.STAFF).status(DealerOperator.Status.ACTIVE).build());

        expect(ErrorCode.TEAM_ALREADY_IN_OTHER_SALON, () -> applications.approve(app.id(), admin));

        assertEquals(BusinessApplicationStatus.PENDING, applicationRepository.findById(app.id()).orElseThrow().getStatus());
        assertEquals(other.getId(), dealerRepository.findByUserId(buyer.getId()).orElseThrow().getId(),
                "still exactly one salon for the user");
    }

    @Test
    void adminCorrection_cannotTakeAnotherSalonsName() {
        User buyer = user("rename", Role.BUYER);
        BusinessApplicationResponse app = applications.submit(buyer.getId(), application(List.of(), false));
        dealer(user("taken", Role.DEALER), co + " Taken", SalonStatus.ACTIVE);

        expect(ErrorCode.DEALER_COMPANY_NAME_TAKEN, () -> applications.adminUpdate(app.id(),
                new AdminUpdateBusinessApplicationRequest("  " + co + "   taken ", "1234567", null, "Qeyd")));
    }

    // ─── 2. Rəsmi only for the makes named in the application ──────────────

    @Test
    void approvedOfficialApplication_publishing_marksOnlyTheApplicationsMakes() {
        User buyer = user("official", Role.BUYER);
        User admin = user("admin", Role.ADMIN);
        BusinessApplicationResponse app = applications.submit(buyer.getId(), application(List.of("BMW"), true));
        applications.approve(app.id(), admin); // READY, not public yet

        Long bmw = carService.createCar(listing("BMW", false), buyer.getId()).getId();
        Long toyota = carService.createCar(listing("Toyota", false), buyer.getId()).getId();
        assertFalse(official(bmw), "no badge while the salon is not live");
        awaitModeration(bmw);
        awaitModeration(toyota);

        salons.activate(buyer.getId());

        assertTrue(official(bmw), "BMW was named in the application");
        assertFalse(official(toyota), "Toyota was not — before 2026-11-14 it was Rəsmi too");
    }

    @Test
    void adminGrant_marksTheMakeNow_revoke_removesIt_andRepublishingDoesNotBringItBack() {
        User owner = user("grant", Role.DEALER);
        User admin = user("admin", Role.ADMIN);
        Dealer d = dealer(owner, co, SalonStatus.ACTIVE);
        d.setOfficialRepresentative(true);
        dealerRepository.save(d);
        Long kia = carService.createCar(listing("Kia", false), owner.getId()).getId();
        assertFalse(official(kia));
        awaitModeration(kia);

        DealerBrandAuthorizationRequest req = new DealerBrandAuthorizationRequest();
        req.setMake("Kia");
        Long grantId = adminService.createDealerBrandAuthorization(d.getId(), req).id();
        adminService.approveDealerBrandAuthorization(grantId, admin);
        assertTrue(official(kia), "the existing listing gets Rəsmi when the grant is approved");

        adminService.revokeDealerBrandAuthorization(grantId, admin);
        assertFalse(official(kia));

        salons.deactivate(owner.getId());
        salons.activate(owner.getId());
        assertFalse(official(kia), "before 2026-11-14 activation put Rəsmi back on a revoked make");
    }

    @Test
    void detailPage_officialSeal_onlyOnTheGrantedMake_inStockOrByOrder() {
        // Before 2026-11-14 the detail page read the dealer-wide flag: an official BMW dealer's
        // Toyota showed "Rəsmi nümayəndə".
        User owner = user("seal", Role.DEALER);
        Dealer d = dealer(owner, co, SalonStatus.ACTIVE);
        d.setOfficialRepresentative(true);
        dealerRepository.save(d);
        grant(d, "BMW", DealerBrandAuthorizationType.OFFICIAL_REPRESENTATIVE);
        Long bmw = carService.createCar(listing("BMW", false), owner.getId()).getId();
        Long bmwOrder = carService.createCar(listing("BMW", true), owner.getId()).getId();
        Long toyota = carService.createCar(listing("Toyota", false), owner.getId()).getId();

        assertTrue(Boolean.TRUE.equals(carService.getCarById(bmw, owner).getDealerOfficialRepresentative()));
        assertTrue(Boolean.TRUE.equals(carService.getCarById(bmwOrder, owner).getDealerOfficialRepresentative()),
                "by order: no Rəsmi chip, but the dealer card keeps the seal");
        assertFalse(Boolean.TRUE.equals(carService.getCarById(toyota, owner).getDealerOfficialRepresentative()));
    }

    @Test
    void revokingALegacyOrderGrant_leavesByOrderListingsByOrder() {
        User owner = user("order", Role.DEALER);
        User admin = user("admin", Role.ADMIN);
        Dealer d = dealer(owner, co, SalonStatus.ACTIVE);
        DealerBrandAuthorization legacy = grant(d, "Hyundai", DealerBrandAuthorizationType.ORDER_LISTING);
        CarResponse byOrder = carService.createCar(listing("Hyundai", true), owner.getId());
        CarStatus before = carRepository.findById(byOrder.getId()).orElseThrow().getStatus();

        adminService.revokeDealerBrandAuthorization(legacy.getId(), admin);

        var car = carRepository.findById(byOrder.getId()).orElseThrow();
        assertTrue(Boolean.TRUE.equals(car.getAvailableByOrder()), "was turned into an in-stock listing");
        assertEquals(before, car.getStatus(), "was sent back to review");
    }

    // ─── 3. a blocked salon ────────────────────────────────────────────────

    @Test
    void blockedSalon_teamCannotActForIt_andRəsmiIsCleared() {
        User owner = user("blocked", Role.DEALER);
        Dealer d = dealer(owner, co, SalonStatus.ACTIVE);
        d.setOfficialRepresentative(true);
        dealerRepository.save(d);
        grant(d, "BMW", DealerBrandAuthorizationType.OFFICIAL_REPRESENTATIVE);
        User manager = member(d, DealerTeamRole.MANAGER);
        Long bmw = carService.createCar(listing("BMW", false), manager.getId()).getId();
        assertTrue(official(bmw));

        awaitModeration(bmw); // its async write would otherwise race the disable below
        adminService.disableDealer(d.getId());

        expect(ErrorCode.DEALER_DISABLED, () -> access.require(manager.getId(), DealerPermission.WORK));
        expect(ErrorCode.DEALER_DISABLED, () -> carService.createCar(listing("BMW", false), manager.getId()));
        assertEquals(Boolean.FALSE, tx.execute(st -> access.canWorkOn(carRepository.findById(bmw).orElseThrow(), manager.getId())));
        assertFalse(official(bmw), "Rəsmi needs a live salon");
    }

    @Test
    void salonActionFlags_followTheViewersRole() {
        // before 2026-11-14 they followed the salon state only: a manager saw "Deaktiv et" (403 on
        // click) and a seller an editable, submittable profile form
        User owner = user("flags", Role.DEALER);
        Dealer d = dealer(owner, co, SalonStatus.ACTIVE);
        User manager = member(d, DealerTeamRole.MANAGER);
        User staff = member(d, DealerTeamRole.STAFF);

        var asOwner = salons.getSalon(owner.getId());
        var asManager = salons.getSalon(manager.getId());
        var asStaff = salons.getSalon(staff.getId());

        assertTrue(asOwner.isCanDeactivate());
        assertTrue(asOwner.isCanEdit());
        assertFalse(asManager.isCanDeactivate(), "taking the salon offline is the owner's call");
        assertTrue(asManager.isCanEdit());
        assertTrue(asManager.isCanSubmit());
        assertFalse(asStaff.isCanEdit());
        assertFalse(asStaff.isCanSubmit());
        assertFalse(asStaff.isCanDeactivate());
        expect(ErrorCode.DEALER_PERMISSION_DENIED, () -> salons.deactivate(manager.getId()));
    }

    // ─── 4. admin deletes a salon ──────────────────────────────────────────

    @Test
    void adminDelete_purgesListings_fallsTheTeamBackToBuyers_evenWithAnOldRejectedApplication() {
        User buyer = user("deleted", Role.BUYER);
        User admin = user("admin", Role.ADMIN);
        BusinessApplicationResponse first = applications.submit(buyer.getId(), application(List.of(), false));
        applications.reject(first.id(), "Birinci müraciət natamamdır", admin);
        BusinessApplicationResponse second = applications.submit(buyer.getId(), application(List.of(), false));
        applications.approve(second.id(), admin, true);
        Dealer d = dealerRepository.findOwnedByUserId(buyer.getId()).orElseThrow();
        User staff = member(d, DealerTeamRole.STAFF);
        Long car = carService.createCar(listing("Kia", false), buyer.getId()).getId();

        adminService.deleteDealer(d.getId());

        assertTrue(dealerRepository.findById(d.getId()).isEmpty());
        assertTrue(userRepository.findById(buyer.getId()).isEmpty());
        assertTrue(carRepository.findById(car).isEmpty());
        assertEquals(Role.BUYER, userRepository.findById(staff.getId()).orElseThrow().getRole());
        assertTrue(dealerRepository.findByUserId(staff.getId()).isEmpty());
    }

    // ─── 5. salon profile: clearing, phone, manager uploads, first review ──

    @Test
    void clearedOptionalField_isRemovedOnApproval_andALeftOutFieldIsKept() {
        User owner = user("clear", Role.DEALER);
        User admin = user("admin", Role.ADMIN);
        Dealer d = dealer(owner, co, SalonStatus.ACTIVE);
        d.setWebsite("https://old.az");
        d.setWorkingHours("09:00 - 18:00");
        dealerRepository.save(d);

        SalonProfileRequest edit = new SalonProfileRequest();
        edit.setWebsite(""); // cleared in the form
        salons.submit(owner.getId(), edit); // working hours left out
        salons.approve(d.getId(), admin);

        Dealer after = dealerRepository.findById(d.getId()).orElseThrow();
        assertNull(after.getWebsite());
        assertEquals("09:00 - 18:00", after.getWorkingHours());
    }

    @Test
    void loginPhone_isNotCopiedIntoTheSalonPhone_andStillLetsTheSalonPublish() {
        User owner = user("phone", Role.DEALER);
        User admin = user("admin", Role.ADMIN);
        Dealer d = dealer(owner, co, SalonStatus.READY);

        SalonProfileRequest edit = new SalonProfileRequest();
        edit.setDescription("Yeni təsvir");
        salons.submit(owner.getId(), edit);
        salons.approve(d.getId(), admin);
        salons.activate(owner.getId());

        Dealer after = dealerRepository.findById(d.getId()).orElseThrow();
        assertNull(after.getPhone(), "the login phone stays a display fallback");
        assertEquals(SalonStatus.ACTIVE, after.getSalonStatus());
        assertEquals(owner.getPhone(), publicDealers.getPublicById(d.getId()).getPhone());
    }

    @Test
    void manager_canSetALogoTheyUploaded() {
        User owner = user("mgrlogo", Role.DEALER);
        Dealer d = dealer(owner, co, SalonStatus.ACTIVE);
        User manager = member(d, DealerTeamRole.MANAGER);
        SalonProfileRequest edit = new SalonProfileRequest();
        String logo = ownLogo(manager.getId());
        edit.setLogoUrl(logo);

        salons.saveDraft(manager.getId(), edit);

        assertEquals(logo, dealerRepository.findById(d.getId()).orElseThrow().getPendingProfile().getLogoUrl());
    }

    @Test
    void firstReview_withoutLogoAndCover_isApproved_butWithoutTheTrustBadge() {
        User owner = user("first", Role.DEALER);
        User admin = user("admin", Role.ADMIN);
        Dealer d = dealer(owner, co, SalonStatus.DRAFT);
        SalonProfileRequest minimal = new SalonProfileRequest();
        minimal.setCompanyName(co);
        salons.submit(owner.getId(), minimal);

        salons.approve(d.getId(), admin); // before 2026-11-14: salon.logo_required

        Dealer after = dealerRepository.findById(d.getId()).orElseThrow();
        assertEquals(SalonStatus.READY, after.getSalonStatus());
        assertFalse(after.isVerified(), "the verified badge still needs a logo and a cover");
    }

    @Test
    void firstReview_complete_grantsTheTrustBadge() {
        User owner = user("firstfull", Role.DEALER);
        User admin = user("admin", Role.ADMIN);
        Dealer d = dealer(owner, co, SalonStatus.DRAFT);
        d.setCoverPhotoUrls(List.of("https://legacy.example/cover.png"));
        d.setCoverPhotoUrl("https://legacy.example/cover.png");
        dealerRepository.save(d);
        SalonProfileRequest full = new SalonProfileRequest();
        full.setCompanyName(co);
        full.setLogoUrl(ownLogo(owner.getId()));
        salons.submit(owner.getId(), full);

        salons.approve(d.getId(), admin);

        assertTrue(dealerRepository.findById(d.getId()).orElseThrow().isVerified());
    }

    // ─── 6. one salon per name ─────────────────────────────────────────────

    @Test
    void salonRename_toAnotherSalonsName_isRefused() {
        User owner = user("renamer", Role.DEALER);
        dealer(owner, co + " Mine", SalonStatus.ACTIVE);
        dealer(user("other", Role.DEALER), co + " Theirs", SalonStatus.ACTIVE);
        SalonProfileRequest edit = new SalonProfileRequest();
        edit.setCompanyName(co + " theirs");

        expect(ErrorCode.DEALER_COMPANY_NAME_TAKEN, () -> salons.submit(owner.getId(), edit));
    }

    @Test
    void adminRename_toAnotherSalonsName_isRefused() {
        Dealer mine = dealer(user("adminrename", Role.DEALER), co + " Mine", SalonStatus.ACTIVE);
        dealer(user("other", Role.DEALER), co + " Theirs", SalonStatus.ACTIVE);
        AdminUpdateDealerRequest req = new AdminUpdateDealerRequest();
        req.setCompanyName(co + " THEIRS");

        expect(ErrorCode.DEALER_COMPANY_NAME_TAKEN, () -> adminService.updateDealer(mine.getId(), req));
    }

    // ─── 7. admin and the login phone ──────────────────────────────────────

    @Test
    void adminPhone_isStoredInOneSpelling_andNeverSharedByTwoAccounts() {
        User existing = user("phoneowner", Role.BUYER);
        Dealer d = dealer(user("phoneedit", Role.DEALER), co, SalonStatus.ACTIVE);
        String local = "0" + existing.getPhone().substring(4); // 055XXXXXXX — same number

        AdminUpdateDealerRequest taken = new AdminUpdateDealerRequest();
        taken.setPhone(local);
        expect(ErrorCode.AUTH_PHONE_IN_USE, () -> adminService.updateDealer(d.getId(), taken));

        String fresh = phone();
        AdminUpdateDealerRequest ok = new AdminUpdateDealerRequest();
        ok.setPhone("0" + fresh.substring(4));
        adminService.updateDealer(d.getId(), ok);
        assertEquals(fresh, userRepository.findById(d.getUser().getId()).orElseThrow().getPhone());

        AdminCreateDealerRequest create = new AdminCreateDealerRequest();
        create.setFirstName("Yeni");
        create.setLastName("Diler");
        create.setEmail("audit-create-" + System.nanoTime() + "@example.com");
        create.setPassword("x");
        create.setPhone(local);
        create.setCompanyName(co + " created");
        expect(ErrorCode.AUTH_PHONE_IN_USE, () -> adminService.createDealer(create));
    }

    // ─── 8. public page ────────────────────────────────────────────────────

    @Test
    void publicVerified_isTheAdminTrustFlag_notJustPublished() {
        Dealer d = dealer(user("pubverified", Role.DEALER), co, SalonStatus.ACTIVE);

        DealerPublicResponse published = publicDealers.getPublicById(d.getId());
        assertFalse(published.isVerified(), "a self-published salon read as verified before 2026-11-14");

        d.setVerified(true);
        dealerRepository.save(d);
        assertTrue(publicDealers.getPublicById(d.getId()).isVerified());
    }

    @Test
    void publicList_countsEachSalonsLiveListings_andTreatsPercentAsText() {
        User owner = user("publist", Role.DEALER);
        Dealer d = dealer(owner, co + " Liste", SalonStatus.ACTIVE);
        Long car = carService.createCar(listing("Kia", false), owner.getId()).getId();
        var entity = carRepository.findById(car).orElseThrow();
        entity.setStatus(CarStatus.ACTIVE);
        carRepository.save(entity);

        var page = publicDealers.getPublicDealers(co + " Liste", PageRequest.of(0, 12));
        assertEquals(1, page.getTotalElements());
        assertEquals(1L, page.getContent().get(0).getActiveListingCount());

        var percent = publicDealers.getPublicDealers("%", PageRequest.of(0, 50));
        assertTrue(percent.getContent().stream().noneMatch(x -> x.getId().equals(d.getId())),
                "\"%\" matched every salon before 2026-11-14");
        assertNotEquals(0, page.getTotalElements());
    }
}
