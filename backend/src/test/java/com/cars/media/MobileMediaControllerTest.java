package com.cars.media;

import com.cars.media.dto.ConfirmUploadRequest;
import com.cars.media.dto.DiscardUploadRequest;
import com.cars.media.dto.PresignRequest;
import com.cars.media.dto.PresignResponse;
import com.cars.user.User;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MobileMediaControllerTest {

    private final MediaService mediaService = mock(MediaService.class);
    private final MobileMediaController controller = new MobileMediaController(mediaService);
    private final User user = User.builder().id(42L).enabled(true).build();

    @Test
    void presign_scopesStorageRequestToAuthenticatedUser() {
        PresignRequest request = new PresignRequest();
        request.setFilename("vehicle.jpg");
        request.setContentType("image/jpeg");
        request.setMediaType("IMAGE");
        request.setFileSize(1024L);
        PresignResponse expected = PresignResponse.builder()
                .uploadUrl("https://upload.example")
                .publicUrl("https://media.example/42/photos/vehicle.jpg")
                .build();
        when(mediaService.createPresignedUpload(42L, request)).thenReturn(expected);

        assertEquals(expected, controller.presign(user, request).getBody());
        verify(mediaService).createPresignedUpload(42L, request);
    }

    @Test
    void confirm_scopesOwnershipValidationToAuthenticatedUser() {
        ConfirmUploadRequest request = new ConfirmUploadRequest();
        request.setPublicUrl("https://media.example/42/photos/vehicle.jpg");
        request.setMediaType("IMAGE");
        PresignResponse expected = PresignResponse.builder()
                .publicUrl(request.getPublicUrl())
                .width(1280)
                .height(960)
                .build();
        when(mediaService.confirmUpload(42L, request.getPublicUrl(), "IMAGE")).thenReturn(expected);

        assertEquals(expected, controller.confirm(user, request).getBody());
        verify(mediaService).confirmUpload(42L, request.getPublicUrl(), "IMAGE");
    }

    @Test
    void discard_scopesOrphanCleanupToAuthenticatedUser() {
        DiscardUploadRequest request = new DiscardUploadRequest();
        request.setPublicUrl("https://media.example/42/photos/vehicle.jpg");

        assertEquals(204, controller.discard(user, request).getStatusCode().value());
        verify(mediaService).discardPendingUpload(42L, request.getPublicUrl());
    }
}
