package com.cars.dealer.dto;

import com.cars.dealer.Dealer;
import com.cars.dealer.SalonProfileData;
import com.cars.user.User;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;

/**
 * Pins down the login-phone-vs-salon-email split: a public salon profile always shows *some*
 * phone (falls back to the dealer's own account/login number), but must NEVER fall back to the
 * dealer's personal login email for the public "salon email" — that's a real leak of a personal
 * inbox to customers if it regresses. Also covers isProfileComplete()'s optional fields (phone/
 * whatsapp/email are extras, not required to activate a salon).
 */
class DealerSalonResponseTest {

    private static User loginUser(String phone, String email) {
        return User.builder().phone(phone).email(email).build();
    }

    private static Dealer.DealerBuilder baseDealer() {
        return Dealer.builder().companyName("Test Salon");
    }

    @Test
    void canActivate_readySalonWithoutLogoOrCover_stillOffersPublishing() {
        // activate() needs a name and a phone only (2026-09-04); before 2026-11-14 canActivate
        // also asked for a logo and a cover, so the web/mobile button never showed for such a salon.
        Dealer dealer = baseDealer().user(loginUser("+994501112233", null))
                .salonStatus(com.cars.dealer.SalonStatus.READY).build();

        assertTrue(DealerSalonResponse.from(dealer).isCanActivate());
    }

    @Test
    void canActivate_notWhileAChangeIsPending_norWhenNotReady() {
        Dealer pending = baseDealer().user(loginUser("+994501112233", null))
                .salonStatus(com.cars.dealer.SalonStatus.READY)
                .profileChangeStatus(com.cars.dealer.ProfileChangeStatus.PENDING).build();
        Dealer draft = baseDealer().user(loginUser("+994501112233", null))
                .salonStatus(com.cars.dealer.SalonStatus.DRAFT).build();

        assertFalse(DealerSalonResponse.from(pending).isCanActivate());
        assertFalse(DealerSalonResponse.from(draft).isCanActivate());
    }

    @Test
    void publishedFrom_phoneFallsBackToLoginPhone_whenSalonPhoneBlank() {
        User user = loginUser("+994501112233", "personal@example.com");
        Dealer dealer = baseDealer().phone(null).user(user).build();

        SalonProfileData published = DealerSalonResponse.publishedFrom(dealer);

        assertEquals("+994501112233", published.getPhone(), "no salon phone set — must fall back to the login number");
    }

    @Test
    void publishedFrom_phoneUsesSalonPhone_whenSet_notLoginPhone() {
        User user = loginUser("+994501112233", "personal@example.com");
        Dealer dealer = baseDealer().phone("+994509998877").user(user).build();

        SalonProfileData published = DealerSalonResponse.publishedFrom(dealer);

        assertEquals("+994509998877", published.getPhone(), "an explicit salon phone must win over the login fallback");
    }

    @Test
    void publishedFrom_emailNeverFallsBackToLoginEmail() {
        User user = loginUser("+994501112233", "personal@example.com");
        Dealer dealer = baseDealer().email(null).user(user).build();

        SalonProfileData published = DealerSalonResponse.publishedFrom(dealer);

        assertNull(published.getEmail(), "unlike phone, a blank salon email must stay null — never leak the personal login email");
    }

    @Test
    void publishedFrom_emailUsesSalonEmail_whenSet() {
        User user = loginUser("+994501112233", "personal@example.com");
        Dealer dealer = baseDealer().email("info@testsalon.az").user(user).build();

        SalonProfileData published = DealerSalonResponse.publishedFrom(dealer);

        assertEquals("info@testsalon.az", published.getEmail());
    }

    @Test
    void publishedFrom_phoneBlank_andNoUser_staysNull() {
        Dealer dealer = baseDealer().phone(null).user(null).build();

        SalonProfileData published = DealerSalonResponse.publishedFrom(dealer);

        assertNull(published.getPhone(), "no salon phone and no linked account — nothing to fall back to");
    }

    private static SalonProfileData completeProfile() {
        return SalonProfileData.builder()
                .companyName("Test Salon")
                .address("Nizami 1")
                .addresses(List.of("Nizami 1"))
                .city("Baku")
                .workingHours("09:00 - 18:00")
                .description("A great salon.")
                .logoUrl("https://example.com/logo.png")
                .coverPhotoUrls(List.of("https://example.com/cover.png"))
                .build();
    }

    @Test
    void isProfileComplete_trueWithoutPhoneWhatsappOrEmail() {
        SalonProfileData profile = completeProfile();

        assertTrue(DealerSalonResponse.isProfileComplete(profile),
                "phone/whatsapp/email are optional extras — completeness must not require them");
    }

    @Test
    void isProfileComplete_falseWhenCompanyNameMissing() {
        SalonProfileData profile = completeProfile();
        profile.setCompanyName(null);

        assertFalse(DealerSalonResponse.isProfileComplete(profile));
    }

    @Test
    void isProfileComplete_trueWithoutTagline() {
        SalonProfileData profile = completeProfile();
        profile.setTagline(null);

        assertTrue(DealerSalonResponse.isProfileComplete(profile),
                "tagline is an optional subtitle, not a publish gate");
    }

    @Test
    void isProfileComplete_trueWithoutAddressHoursOrDescription() {
        SalonProfileData profile = completeProfile();
        profile.setAddress(null);
        profile.setAddresses(List.of());
        profile.setCity(null);
        profile.setWorkingHours(null);
        profile.setDescription(null);

        assertTrue(DealerSalonResponse.isProfileComplete(profile),
                "address, hours and description stay optional");
    }

    @Test
    void isProfileComplete_falseWhenLogoMissing() {
        SalonProfileData profile = completeProfile();
        profile.setLogoUrl(null);

        assertFalse(DealerSalonResponse.isProfileComplete(profile));
    }

    @Test
    void isProfileComplete_falseWhenCoverMissing() {
        SalonProfileData profile = completeProfile();
        profile.setCoverPhotoUrls(List.of());
        profile.setCoverPhotoUrl(null);

        assertFalse(DealerSalonResponse.isProfileComplete(profile));
    }

    @Test
    void isProfileComplete_falseForNullProfile() {
        assertFalse(DealerSalonResponse.isProfileComplete(null));
    }

    @Test
    void resolveAddressList_dedupesAndFallsBackToPrimary() {
        List<String> fromList = DealerSalonResponse.resolveAddressList(
                List.of("Nizami 1", "Nizami 1", " ", "28 May 5"), null);
        assertEquals(List.of("Nizami 1", "28 May 5"), fromList);

        List<String> fallback = DealerSalonResponse.resolveAddressList(List.of(), "Fallback St 1");
        assertEquals(List.of("Fallback St 1"), fallback);

        List<String> empty = DealerSalonResponse.resolveAddressList(null, null);
        assertTrue(empty.isEmpty());
    }
}
