package com.cars.inquiry;

/** The salon's own pipeline stage for an inquiry — private to the dealer, never shown to the buyer. */
public enum InquiryDealerStatus {
    NEW,
    CONTACTED,
    NEGOTIATING,
    SOLD,
    CLOSED
}
