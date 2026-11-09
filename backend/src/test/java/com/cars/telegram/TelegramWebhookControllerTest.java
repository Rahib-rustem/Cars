package com.cars.telegram;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.http.MediaType.APPLICATION_JSON;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class TelegramWebhookControllerTest {

    private MockMvc mockMvc;

    @Mock
    private TelegramService telegramService;

    @InjectMocks
    private TelegramWebhookController controller;

    @BeforeEach
    void setUp() {
        mockMvc = MockMvcBuilders.standaloneSetup(controller).build();
        org.mockito.Mockito.lenient().when(telegramService.isEnabled()).thenReturn(true);
        org.mockito.Mockito.lenient().when(telegramService.isAuthenticWebhook(SECRET)).thenReturn(true);
    }

    private static final String SECRET = "s3cret-value";

    /** A call as Telegram makes it: carrying the secret given to setWebhook. */
    private static org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder fromTelegram() {
        return post("/api/telegram/webhook").header(TelegramWebhookController.SECRET_HEADER, SECRET);
    }

    private static final String OWN_CONTACT = """
            {
              "update_id": 9,
              "message": {
                "chat": {"id": 999},
                "from": {"id": 555},
                "contact": {"phone_number": "994501234567", "user_id": 555}
              }
            }
            """;

    @Test
    void forgedCall_withoutTheSecret_isRejectedAndLinksNothing() throws Exception {
        mockMvc.perform(post("/api/telegram/webhook").contentType(APPLICATION_JSON).content(OWN_CONTACT))
                .andExpect(status().isUnauthorized());

        verify(telegramService, never()).linkChatToPhone(org.mockito.ArgumentMatchers.anyLong(), anyString());
        verify(telegramService, never()).sendMessage(anyString(), anyString());
    }

    @Test
    void forgedCall_withAWrongSecret_isRejectedAndLinksNothing() throws Exception {
        mockMvc.perform(post("/api/telegram/webhook").header(TelegramWebhookController.SECRET_HEADER, "guess")
                        .contentType(APPLICATION_JSON).content(OWN_CONTACT))
                .andExpect(status().isUnauthorized());

        verify(telegramService, never()).linkChatToPhone(org.mockito.ArgumentMatchers.anyLong(), anyString());
        verify(telegramService, never()).sendContactRequest(anyString(), anyString());
    }

    @Test
    void switchedOff_aForgedContactShareLinksNothing() throws Exception {
        when(telegramService.isEnabled()).thenReturn(false);
        String body = """
                {
                  "update_id": 9,
                  "message": {
                    "chat": {"id": 999},
                    "from": {"id": 555},
                    "contact": {"phone_number": "994501234567", "user_id": 555}
                  }
                }
                """;

        mockMvc.perform(post("/api/telegram/webhook").contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isNotFound());

        verify(telegramService, never()).linkChatToPhone(org.mockito.ArgumentMatchers.anyLong(), anyString());
        verify(telegramService, never()).sendMessage(anyString(), anyString());
        verify(telegramService, never()).sendContactRequest(anyString(), anyString());
    }

    @Test
    void start_promptsForContact() throws Exception {
        String body = """
                {"update_id": 1, "message": {"chat": {"id": 111}, "text": "/start link"}}
                """;

        mockMvc.perform(fromTelegram().contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isOk());

        verify(telegramService).sendContactRequest(eq("111"), anyString());
    }

    @Test
    void contactShare_ownNumber_links() throws Exception {
        when(telegramService.linkChatToPhone(222L, "994501234567")).thenReturn(42L);
        String body = """
                {
                  "update_id": 2,
                  "message": {
                    "chat": {"id": 222},
                    "from": {"id": 555},
                    "contact": {"phone_number": "994501234567", "user_id": 555}
                  }
                }
                """;

        mockMvc.perform(fromTelegram().contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isOk());

        verify(telegramService).linkChatToPhone(222L, "994501234567");
        verify(telegramService).sendMessage(eq("222"), anyString());
    }

    @Test
    void contactShare_forwardedFromSomeoneElse_rejectedWithoutLinking() throws Exception {
        // from.id (555) does not match contact.user_id (999) — a forwarded contact card for
        // a different person must never be allowed to link that person's phone.
        String body = """
                {
                  "update_id": 3,
                  "message": {
                    "chat": {"id": 333},
                    "from": {"id": 555},
                    "contact": {"phone_number": "994501234567", "user_id": 999}
                  }
                }
                """;

        mockMvc.perform(fromTelegram().contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isOk());

        verify(telegramService, never()).linkChatToPhone(org.mockito.ArgumentMatchers.anyLong(), anyString());
        verify(telegramService).sendMessage(eq("333"), anyString());
    }

    @Test
    void unknownUpdate_noChat_doesNotThrow() throws Exception {
        String body = """
                {"update_id": 4}
                """;

        mockMvc.perform(fromTelegram().contentType(APPLICATION_JSON).content(body))
                .andExpect(status().isOk());
    }
}
