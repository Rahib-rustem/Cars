package com.cars.auth;

import com.cars.auth.dto.OtpSendResponse;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.telegram.TelegramService;
import com.cars.user.User;
import com.cars.user.UserRepository;
import com.cars.whatsapp.WhatsAppService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.transaction.PlatformTransactionManager;
import software.amazon.awssdk.services.sns.SnsClient;
import software.amazon.awssdk.services.sns.model.PublishRequest;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Which channel an OTP goes out on (FLOW.md §3.1): Telegram (only if enabled AND the phone linked a
 * chat) → WhatsApp (only if configured and Meta accepted it) → SMS. In prod a missing/failing SMS
 * channel is a 503, never a silent "sent". The code is echoed only on explicit local opt-in.
 */
class OtpServiceDeliveryTest {

    private static final String PHONE = "+994501234567";

    private OtpRepository otpRepository;
    private UserRepository userRepository;
    private OtpIpRateLimiter ipLimiter;
    private TelegramService telegram;
    private WhatsAppService whatsApp;
    private SnsClient sns;
    private MockEnvironment environment;

    @BeforeEach
    void setUp() {
        otpRepository = mock(OtpRepository.class);
        userRepository = mock(UserRepository.class);
        ipLimiter = mock(OtpIpRateLimiter.class);
        telegram = mock(TelegramService.class);
        whatsApp = mock(WhatsAppService.class);
        sns = mock(SnsClient.class);
        environment = new MockEnvironment();
        when(userRepository.findByPhone(PHONE)).thenReturn(Optional.empty());
    }

    private OtpService service(boolean smsEnabled, boolean exposeCode, SnsClient snsClient) {
        OtpService s = new OtpService(otpRepository, userRepository, mock(JwtUtil.class), environment, ipLimiter,
                mock(RefreshTokenService.class), telegram, whatsApp, mock(PlatformTransactionManager.class), snsClient);
        ReflectionTestUtils.setField(s, "otpExpiryMinutes", 5);
        ReflectionTestUtils.setField(s, "maxAttempts", 3);
        ReflectionTestUtils.setField(s, "smsEnabled", smsEnabled);
        ReflectionTestUtils.setField(s, "exposeCodeInResponse", exposeCode);
        return s;
    }

    private void linkedTelegram() {
        User linked = User.builder().phone(PHONE).telegramChatId("777").build();
        when(userRepository.findByPhone(PHONE)).thenReturn(Optional.of(linked));
    }

    @Test
    void telegramLinkedButSwitchedOff_isSkipped_smsIsUsed() {
        linkedTelegram();
        when(telegram.isEnabled()).thenReturn(false);
        service(true, false, sns).sendOtp(PHONE, "1.2.3.4");
        verify(telegram, never()).sendMessage(anyString(), anyString());
        verify(sns).publish(any(PublishRequest.class));
    }

    @Test
    void telegramEnabledAndLinked_deliversThere_noSms() {
        linkedTelegram();
        when(telegram.isEnabled()).thenReturn(true);
        when(telegram.sendMessage(eq("777"), anyString())).thenReturn(true);
        service(true, false, sns).sendOtp(PHONE, "1.2.3.4");
        verifyNoInteractions(sns);
        verify(whatsApp, never()).sendOtpCode(anyString(), anyString());
    }

    @Test
    void telegramFails_fallsThroughToWhatsApp_thenSms() {
        linkedTelegram();
        when(telegram.isEnabled()).thenReturn(true);
        when(telegram.sendMessage(eq("777"), anyString())).thenReturn(false);
        when(whatsApp.isEnabled()).thenReturn(true);
        when(whatsApp.sendOtpCode(eq(PHONE), anyString())).thenReturn(false);
        service(true, false, sns).sendOtp(PHONE, "1.2.3.4");
        verify(whatsApp).sendOtpCode(eq(PHONE), anyString());
        verify(sns).publish(any(PublishRequest.class));
    }

    @Test
    void whatsAppAccepted_noSms() {
        when(whatsApp.isEnabled()).thenReturn(true);
        when(whatsApp.sendOtpCode(eq(PHONE), anyString())).thenReturn(true);
        service(true, false, sns).sendOtp(PHONE, "1.2.3.4");
        verifyNoInteractions(sns);
    }

    @Test
    void prod_smsOffOrMissing_is503_neverASilentSuccess() {
        environment.setActiveProfiles("prod");
        ApiException off = assertThrows(ApiException.class, () -> service(false, false, sns).sendOtp(PHONE, "1.2.3.4"));
        assertEquals(ErrorCode.SMS_UNAVAILABLE, off.getErrorCode());
        assertEquals(503, off.getStatus().value());
        ApiException missing = assertThrows(ApiException.class, () -> service(true, false, null).sendOtp(PHONE, "1.2.3.4"));
        assertEquals(ErrorCode.SMS_UNAVAILABLE, missing.getErrorCode());
    }

    @Test
    void snsThrows_is503() {
        when(sns.publish(any(PublishRequest.class))).thenThrow(new RuntimeException("throttled"));
        ApiException ex = assertThrows(ApiException.class, () -> service(true, false, sns).sendOtp(PHONE, "1.2.3.4"));
        assertEquals(ErrorCode.SMS_UNAVAILABLE, ex.getErrorCode());
    }

    @Test
    void nonProd_smsOff_succeedsWithoutDelivery_andHidesTheCodeUnlessOptedIn() {
        OtpSendResponse hidden = service(false, false, null).sendOtp(PHONE, "1.2.3.4");
        assertNull(hidden.getCode());
        OtpSendResponse exposed = service(false, true, null).sendOtp(PHONE, "1.2.3.4");
        assertNotNull(exposed.getCode());
        assertEquals(6, exposed.getCode().length());
    }

    @Test
    void prod_neverExposesTheCode_evenWhenTheFlagIsOn() {
        environment.setActiveProfiles("prod");
        OtpSendResponse response = service(true, true, sns).sendOtp(PHONE, "1.2.3.4");
        assertNull(response.getCode());
    }

    @Test
    void ipBlocked_is409_beforeAnythingIsStoredOrSent() {
        when(ipLimiter.isBlocked("1.2.3.4")).thenReturn(true);
        ApiException ex = assertThrows(ApiException.class, () -> service(true, false, sns).sendOtp(PHONE, "1.2.3.4"));
        assertEquals(ErrorCode.AUTH_OTP_RATE_LIMIT, ex.getErrorCode());
        assertEquals(409, ex.getStatus().value());
        verify(otpRepository, never()).save(any());
        verifyNoInteractions(sns);
    }
}
