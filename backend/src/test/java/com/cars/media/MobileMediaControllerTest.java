package com.cars.media;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.media.dto.ConfirmUploadRequest;
import com.cars.media.dto.DiscardUploadRequest;
import com.cars.media.dto.MediaDraftResponse;
import com.cars.media.dto.PresignRequest;
import com.cars.media.dto.PresignResponse;
import com.cars.user.User;
import jakarta.servlet.http.HttpServletRequest;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

/**
 * Mobile mirrors the web presign/confirm/draft parity (see MediaPresignController /
 * MediaDraftHttpTest): identical upload call either way, only the authenticated-vs-anonymous
 * branch differs in which MediaService method gets called and what scopes the storage key.
 */
class MobileMediaControllerTest {

    private final MediaService mediaService = mock(MediaService.class);
    private final MobileMediaController controller = new MobileMediaController(mediaService);
    private final User user = User.builder().id(42L).enabled(true).build();
    private final HttpServletRequest httpRequest = mock(HttpServletRequest.class);

    private PresignRequest presignRequest() {
        PresignRequest request = new PresignRequest();
        request.setFilename("vehicle.jpg");
        request.setContentType("image/jpeg");
        request.setMediaType("IMAGE");
        request.setFileSize(1024L);
        return request;
    }

    // ─── Authenticated (Bearer token present) ───────────────────────────────

    @Test
    void presign_authenticated_scopesStorageRequestToUser() {
        PresignRequest request = presignRequest();
        PresignResponse expected = PresignResponse.builder()
                .uploadUrl("https://upload.example")
                .publicUrl("https://media.example/42/photos/vehicle.jpg")
                .build();
        when(mediaService.createPresignedUpload(42L, request)).thenReturn(expected);

        assertEquals(expected, controller.presign(user, request, httpRequest).getBody());
        verify(mediaService).createPresignedUpload(42L, request);
    }

    @Test
    void confirm_authenticated_scopesOwnershipValidationToUser() {
        ConfirmUploadRequest request = new ConfirmUploadRequest();
        request.setPublicUrl("https://media.example/42/photos/vehicle.jpg");
        request.setMediaType("IMAGE");
        PresignResponse expected = PresignResponse.builder()
                .publicUrl(request.getPublicUrl())
                .width(1280)
                .height(960)
                .build();
        when(mediaService.confirmUpload(42L, request.getPublicUrl(), "IMAGE", null, null))
                .thenReturn(expected);

        assertEquals(expected, controller.confirm(user, request).getBody());
        verify(mediaService).confirmUpload(42L, request.getPublicUrl(), "IMAGE", null, null);
    }

    @Test
    void confirm_authenticated_threadsTrimRangeThrough() {
        ConfirmUploadRequest request = new ConfirmUploadRequest();
        request.setPublicUrl("https://media.example/42/videos/vehicle.mp4");
        request.setMediaType("VIDEO");
        request.setTrimStartSeconds(5.0);
        request.setTrimEndSeconds(35.0);
        PresignResponse expected = PresignResponse.builder().publicUrl(request.getPublicUrl()).build();
        when(mediaService.confirmUpload(42L, request.getPublicUrl(), "VIDEO", 5.0, 35.0))
                .thenReturn(expected);

        assertEquals(expected, controller.confirm(user, request).getBody());
        verify(mediaService).confirmUpload(42L, request.getPublicUrl(), "VIDEO", 5.0, 35.0);
    }

    @Test
    void discard_authenticated_scopesOrphanCleanupToUser() {
        DiscardUploadRequest request = new DiscardUploadRequest();
        request.setPublicUrl("https://media.example/42/photos/vehicle.jpg");

        assertEquals(204, controller.discard(user, request).getStatusCode().value());
        verify(mediaService).discardPendingUpload(42L, request.getPublicUrl());
    }

    @Test
    void discard_anonymousWithDraftId_scopesToDraft() {
        DiscardUploadRequest request = new DiscardUploadRequest();
        request.setPublicUrl("https://media.example/draft-d1111111-1111-1111-1111-111111111111/photos/vehicle.jpg");
        request.setDraftId("d1111111-1111-1111-1111-111111111111");

        assertEquals(204, controller.discard(null, request).getStatusCode().value());
        verify(mediaService).discardPendingDraftUpload("d1111111-1111-1111-1111-111111111111", request.getPublicUrl());
    }

    @Test
    void discard_anonymousWithoutAUuidDraftId_rejected() {
        DiscardUploadRequest request = new DiscardUploadRequest();
        request.setPublicUrl("https://media.example/draft-abc/photos/vehicle.jpg");
        request.setDraftId("../42");

        ApiException ex = assertThrows(ApiException.class, () -> controller.discard(null, request));
        assertEquals(ErrorCode.MEDIA_DRAFT_REQUIRED, ex.getErrorCode());
        verifyNoInteractions(mediaService);
    }

    @Test
    void photos_authenticated_scopesToUser() throws Exception {
        when(httpRequest.getInputStream()).thenReturn(null);
        when(httpRequest.getContentLengthLong()).thenReturn(1024L);
        PresignResponse expected = PresignResponse.builder().publicUrl("https://media.example/42/photos/a.jpg").build();
        when(mediaService.uploadListingPhoto(42L, null, null, null, 1024L)).thenReturn(expected);

        assertEquals(expected, controller.uploadPhoto(null, user, httpRequest).getBody());
    }

    @Test
    void photos_anonymousWithDraftId_scopesToDraft() throws Exception {
        when(httpRequest.getInputStream()).thenReturn(null);
        when(httpRequest.getContentLengthLong()).thenReturn(1024L);
        when(httpRequest.getRemoteAddr()).thenReturn("203.0.113.9");
        String draft = "d1111111-1111-1111-1111-111111111111";
        PresignResponse expected = PresignResponse.builder()
                .publicUrl("https://media.example/draft-" + draft + "/photos/a.jpg").build();
        when(mediaService.uploadListingPhoto(eq(null), eq(draft), anyString(), eq(null), eq(1024L))).thenReturn(expected);

        assertEquals(expected, controller.uploadPhoto(draft, null, httpRequest).getBody());
    }

    @Test
    void photos_anonymousWithoutAUuidDraftId_rejected_nothingIsRead() {
        ApiException ex = assertThrows(ApiException.class, () -> controller.uploadPhoto("not-a-uuid", null, httpRequest));
        assertEquals(ErrorCode.MEDIA_DRAFT_REQUIRED, ex.getErrorCode());
        verifyNoInteractions(mediaService);
    }

    // ─── Anonymous (no Bearer token — not-yet-signed-in mobile user) ────────

    @Test
    void draft_mintsAnonymousDraftId() {
        when(mediaService.mintDraft("")).thenReturn("d1111111-1111-1111-1111-111111111111");

        MediaDraftResponse response = controller.createDraft(httpRequest).getBody();

        assertEquals("d1111111-1111-1111-1111-111111111111", response.getDraftId());
    }

    @Test
    void presign_anonymousWithDraftId_scopesToDraft() {
        PresignRequest request = presignRequest();
        request.setDraftId("d1111111-1111-1111-1111-111111111111");
        PresignResponse expected = PresignResponse.builder()
                .publicUrl("https://media.example/draft-d1111111-1111-1111-1111-111111111111/photos/vehicle.jpg")
                .build();
        when(mediaService.createPresignedDraftUpload("d1111111-1111-1111-1111-111111111111", "", request))
                .thenReturn(expected);

        assertEquals(expected, controller.presign(null, request, httpRequest).getBody());
    }

    @Test
    void presign_anonymousWithoutDraftId_rejected() {
        PresignRequest request = presignRequest();

        ApiException ex = assertThrows(ApiException.class,
                () -> controller.presign(null, request, httpRequest));
        assertEquals(ErrorCode.MEDIA_DRAFT_REQUIRED, ex.getErrorCode());
    }

    @Test
    void confirm_anonymousWithDraftId_scopesToDraft() {
        ConfirmUploadRequest request = new ConfirmUploadRequest();
        request.setPublicUrl("https://media.example/draft-d1111111-1111-1111-1111-111111111111/photos/vehicle.jpg");
        request.setMediaType("IMAGE");
        request.setDraftId("d1111111-1111-1111-1111-111111111111");
        PresignResponse expected = PresignResponse.builder().publicUrl(request.getPublicUrl()).build();
        when(mediaService.confirmDraftUpload("d1111111-1111-1111-1111-111111111111",
                request.getPublicUrl(), "IMAGE", null, null)).thenReturn(expected);

        assertEquals(expected, controller.confirm(null, request).getBody());
    }

    @Test
    void confirm_anonymousWithoutDraftId_rejected() {
        ConfirmUploadRequest request = new ConfirmUploadRequest();
        request.setPublicUrl("https://media.example/draft-x/photos/vehicle.jpg");
        request.setMediaType("IMAGE");

        ApiException ex = assertThrows(ApiException.class, () -> controller.confirm(null, request));
        assertEquals(ErrorCode.MEDIA_DRAFT_REQUIRED, ex.getErrorCode());
    }
}
