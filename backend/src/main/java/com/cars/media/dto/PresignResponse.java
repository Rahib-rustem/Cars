package com.cars.media.dto;

import lombok.Builder;
import lombok.Data;

@Data
@Builder
public class PresignResponse {
    private String uploadUrl;
    private String publicUrl;
    /** Populated on the /media/confirm response for images — read from the same decode that
     * already validates dimensions there, so the create-listing call can pass them straight
     * through instead of the server re-fetching + re-decoding the same file a second time. */
    private Integer width;
    private Integer height;
}
