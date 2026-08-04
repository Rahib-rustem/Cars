package com.cars.telegram;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.Data;

/** Minimal shape of a Telegram Bot API update — only the fields this app reads.
 * Telegram's payload is snake_case; this project's Jackson config is not, so fields are
 * mapped explicitly rather than relying on a naming strategy.
 * https://core.telegram.org/bots/api#update */
@Data
@JsonIgnoreProperties(ignoreUnknown = true)
public class TelegramUpdate {
    @JsonProperty("update_id")
    private Long updateId;
    private Message message;

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Message {
        private Chat chat;
        private String text;
        private Contact contact;
        private From from;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class From {
        private Long id;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Chat {
        private Long id;
    }

    @Data
    @JsonIgnoreProperties(ignoreUnknown = true)
    public static class Contact {
        @JsonProperty("phone_number")
        private String phoneNumber;
        /** Telegram's own numeric id of the contact owner — used to make sure someone shares
         * their OWN number, not a forwarded contact card belonging to a different person. */
        @JsonProperty("user_id")
        private Long userId;
    }
}
