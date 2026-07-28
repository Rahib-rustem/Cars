package com.cars.content;

import com.cars.admin.RequirePermission;
import com.cars.content.dto.*;
import com.cars.user.User;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/admin/content")
@PreAuthorize("hasRole('ADMIN')")
@RequiredArgsConstructor
public class AdminContentController {

    private final ContentPageService contentPageService;

    @GetMapping
    @RequirePermission("content.read")
    public ResponseEntity<List<ContentPageResponse>> listPages(@AuthenticationPrincipal User admin) {
        return ResponseEntity.ok(contentPageService.listAll());
    }

    @GetMapping("/{id}")
    @RequirePermission("content.read")
    public ResponseEntity<ContentPageResponse> getPage(
            @AuthenticationPrincipal User admin,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(contentPageService.getById(id));
    }

    @GetMapping("/{id}/revisions")
    @RequirePermission("content.read")
    public ResponseEntity<List<ContentPageRevisionResponse>> listRevisions(
            @AuthenticationPrincipal User admin,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(contentPageService.listRevisions(id));
    }

    @PutMapping
    @RequirePermission("content.manage")
    public ResponseEntity<ContentPageResponse> saveDraft(
            @AuthenticationPrincipal User admin,
            @Valid @RequestBody SaveContentPageRequest request
    ) {
        return ResponseEntity.ok(contentPageService.saveDraft(admin, request));
    }

    @PostMapping("/ensure")
    @RequirePermission("content.manage")
    public ResponseEntity<ContentPageResponse> ensurePage(
            @AuthenticationPrincipal User admin,
            @Valid @RequestBody EnsureContentPageRequest request
    ) {
        return ResponseEntity.ok(contentPageService.ensurePage(admin, request.pageId(), request.locale()));
    }

    @PostMapping("/ensure-all")
    @RequirePermission("content.manage")
    public ResponseEntity<Map<String, Integer>> ensureAll(
            @AuthenticationPrincipal User admin
    ) {
        int created = contentPageService.ensureAllPages(admin);
        return ResponseEntity.ok(Map.of("created", created));
    }

    @PostMapping("/{id}/publish")
    @RequirePermission("content.manage")
    public ResponseEntity<ContentPageResponse> publish(
            @AuthenticationPrincipal User admin,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(contentPageService.publish(admin, id));
    }

    @PostMapping("/{id}/unpublish")
    @RequirePermission("content.manage")
    public ResponseEntity<ContentPageResponse> unpublish(
            @AuthenticationPrincipal User admin,
            @PathVariable Long id
    ) {
        return ResponseEntity.ok(contentPageService.unpublish(admin, id));
    }

    @PostMapping("/{id}/restore/{revisionId}")
    @RequirePermission("content.manage")
    public ResponseEntity<ContentPageResponse> restoreRevision(
            @AuthenticationPrincipal User admin,
            @PathVariable Long id,
            @PathVariable Long revisionId
    ) {
        return ResponseEntity.ok(contentPageService.restoreRevision(admin, id, revisionId));
    }

    @DeleteMapping("/{id}")
    @RequirePermission("content.manage")
    public ResponseEntity<Void> deletePage(
            @AuthenticationPrincipal User admin,
            @PathVariable Long id
    ) {
        contentPageService.delete(admin, id);
        return ResponseEntity.noContent().build();
    }

    /**
     * Apply classpath content-seed to CMS.
     * Default: only when seed fingerprint changed. {@code force=true} always overwrites.
     */
    @PostMapping("/sync-seed")
    @RequirePermission("content.manage")
    public ResponseEntity<Map<String, Object>> syncSeed(
            @AuthenticationPrincipal User admin,
            @RequestParam(defaultValue = "false") boolean force
    ) throws java.io.IOException {
        int updated = force
                ? contentPageService.resyncPublishedFromClasspath()
                : contentPageService.syncPublishedFromClasspathIfSeedChanged();
        return ResponseEntity.ok(Map.of(
                "updated", updated,
                "forced", force,
                "skipped", updated == 0 && !force,
                "appliedHash", contentPageService.getAppliedSeedHash()
        ));
    }
}
