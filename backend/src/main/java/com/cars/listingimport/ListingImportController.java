package com.cars.listingimport;

import com.cars.user.User;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestPart;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

/** Dealer bulk import (web only — a desktop job). See docs/flows/dealer-import/FLOW.md. */
@RestController
@RequestMapping("/api/dashboard/import")
@PreAuthorize("hasRole('DEALER')")
@RequiredArgsConstructor
public class ListingImportController {

    public record CommitRequest(@NotNull UUID previewToken) {
    }

    private final ListingImportService importService;

    @GetMapping("/template")
    public ResponseEntity<byte[]> template(@RequestParam(defaultValue = "xlsx") String format) {
        boolean csv = "csv".equalsIgnoreCase(format);
        byte[] body = csv ? ImportTemplate.csv() : ImportTemplate.xlsx();
        String filename = csv ? "avtoline-elanlar.csv" : "avtoline-elanlar.xlsx";
        MediaType type = csv
                ? new MediaType("text", "csv", StandardCharsets.UTF_8)
                : MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");
        return ResponseEntity.ok()
                .contentType(type)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(filename).build().toString())
                .body(body);
    }

    @PostMapping(value = "/preview", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ImportPreviewResponse> preview(
            @AuthenticationPrincipal User user,
            @RequestPart("file") MultipartFile file
    ) throws IOException {
        return ResponseEntity.ok(importService.preview(user.getId(), file.getBytes(), file.getOriginalFilename()));
    }

    @PostMapping("/commit")
    public ResponseEntity<ImportCommitResponse> commit(
            @AuthenticationPrincipal User user,
            @Valid @RequestBody CommitRequest request
    ) {
        return ResponseEntity.ok(importService.commit(user.getId(), request.previewToken()));
    }
}
