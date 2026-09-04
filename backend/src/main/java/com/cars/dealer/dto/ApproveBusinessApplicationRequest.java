package com.cars.dealer.dto;

/**
 * Optional body for the admin "approve" action. Approval always seeds the salon profile at
 * {@code SalonStatus.READY} — the owner publishes it themselves. Ticking "Təsdiqlə və dərhal
 * yayımla" in the admin dialog sends {@code publish: true}, which publishes it immediately
 * when the minimal data (company name + a phone) is already there; otherwise it stays READY.
 * A missing/empty body (older clients) behaves exactly like {@code publish: false}.
 */
public record ApproveBusinessApplicationRequest(Boolean publish) {
    public boolean publishNow() {
        return Boolean.TRUE.equals(publish);
    }
}
