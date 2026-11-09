package com.cars.dealer.team;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.services.sns.SnsClient;
import software.amazon.awssdk.services.sns.model.PublishRequest;

/**
 * Sends the "you are invited to a salon's team" SMS through the same SNS channel as OTP codes.
 * Returns whether it went out; a failure is logged with its cause and never undoes the invitation
 * (the inviter sees "not sent" and can resend).
 */
@Slf4j
@Component
public class TeamInvitationSms {

    @Autowired(required = false)
    private SnsClient snsClient;

    @Value("${app.sms.enabled:false}")
    private boolean smsEnabled;

    @Value("${app.frontend.url:http://localhost:3000}")
    private String frontendUrl;

    public boolean send(String phone, String salonName) {
        String text = "Avtoline: \"" + salonName + "\" sizi komandaya dəvət edir. Qəbul etmək üçün: "
                + frontendUrl + "/devet";
        if (!smsEnabled || snsClient == null) {
            log.info("[DEV] Team invitation SMS skipped for {} (sms disabled): {}", mask(phone), text);
            return true;
        }
        try {
            snsClient.publish(PublishRequest.builder().phoneNumber(phone).message(text).build());
            return true;
        } catch (RuntimeException e) {
            log.error("Team invitation SMS to {} failed", mask(phone), e);
            return false;
        }
    }

    private static String mask(String phone) {
        return phone == null || phone.length() < 4 ? "***" : "***" + phone.substring(phone.length() - 4);
    }
}
