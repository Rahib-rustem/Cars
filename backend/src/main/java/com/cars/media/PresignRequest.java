package com.cars.media;

import lombok.Data;

@Data
public class PresignRequest {
    private String filename;
    private String contentType;
    private String mediaType; // IMAGE or VIDEO
    private Long fileSize;
}
