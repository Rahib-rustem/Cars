package com.cars.dealer.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

/**
 * Single-step business (Avtosalon) application.
 *
 * <p>Required from the form: the applicant's name ({@link #applicantName}, or the legacy
 * {@link #firstName}/{@link #lastName} pair from older clients), {@link #companyName} and —
 * for signed-in users — the account phone (collected via OTP at submit for guests, not in
 * this payload). Everything else is optional and can be completed later on the profile.
 *
 * <p>There is no {@code businessType} / {@code operatesSalon} any more — every application
 * is an Avtosalon (internally {@code SHOWROOM}). Ticking {@link #officialRequested} makes
 * the applicant a <b>Distributor</b> and turns {@link #makes} into
 * {@code OFFICIAL_REPRESENTATIVE} grants on approval; leaving it unticked makes them a
 * plain <b>Diler</b>.
 */
public record BusinessApplicationRequest(
        /** Legacy identity fields — still honoured if an older client sends them. */
        @Size(max = 100) String firstName,
        @Size(max = 100) String lastName,
        @Email @Size(max = 255) String email,
        /** New single "Ad Soyad" field; written to the account on submit. */
        @Size(max = 150) String applicantName,
        @NotBlank @Size(max = 200) String companyName,
        /** VÖEN — optional; collected later for the verified-trust badge. */
        @Size(max = 50) String taxId,
        @Size(max = 100) String businessRegNo,
        @Size(max = 300) String website,
        /** One-line activity subtitle, shown on the salon page and listing detail. */
        @Size(max = 80) String tagline,
        /** "About the company" — optional context for the admin. */
        @Size(max = 2000) String notes,
        /** Official-representative makes — become OFFICIAL_REPRESENTATIVE grants on approval. */
        List<@NotBlank @Size(max = 100) String> makes,
        /** Kept for older applications; new submissions send an empty list. */
        List<@NotBlank @Size(max = 1000) String> documents,
        /** Distributor request (the "Rəsmi nümayəndəyik" checkbox). */
        Boolean officialRequested,
        /** WhatsApp — optional; format is validated in the service. */
        @Size(max = 20) String whatsapp
) {}
