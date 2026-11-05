package com.cars.dashboard;

import com.cars.inquiry.InquiryDealerStatus;
import jakarta.validation.constraints.Size;

/** Either or both; a field left out is not changed. An empty note clears it. */
public record UpdateDealerInquiryRequest(InquiryDealerStatus dealerStatus, @Size(max = 2000) String dealerNote) {
}
