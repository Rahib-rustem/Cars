package com.cars.notification;

import com.google.firebase.messaging.FirebaseMessaging;
import com.google.firebase.messaging.FirebaseMessagingException;
import com.google.firebase.messaging.Message;
import com.google.firebase.messaging.MessagingErrorCode;
import com.google.firebase.messaging.SendResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Map;

@Component
@ConditionalOnProperty(name = "app.push.firebase.enabled", havingValue = "true")
@RequiredArgsConstructor
public class FirebaseMobilePushGateway implements MobilePushGateway {

    private final FirebaseMessaging messaging;

    @Override
    public List<Result> send(
            List<Target> targets, String title, String body, Map<String, String> data) {
        if (targets.isEmpty()) return List.of();
        List<Message> messages = targets.stream()
                .map(target -> Message.builder()
                        .setToken(target.token())
                        .setNotification(com.google.firebase.messaging.Notification.builder()
                                .setTitle(title)
                                .setBody(body)
                                .build())
                        .putAllData(data)
                        .build())
                .toList();
        try {
            return messaging.sendEach(messages).getResponses().stream()
                    .map(this::map)
                    .toList();
        } catch (FirebaseMessagingException exception) {
            throw new MobilePushDeliveryException("FCM batch delivery failed", exception);
        }
    }

    private Result map(SendResponse response) {
        if (response.isSuccessful()) return new Result(true, false);
        MessagingErrorCode code = response.getException().getMessagingErrorCode();
        boolean invalid = code == MessagingErrorCode.UNREGISTERED
                || code == MessagingErrorCode.INVALID_ARGUMENT;
        return new Result(false, invalid);
    }
}
