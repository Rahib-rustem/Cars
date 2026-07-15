package com.cars.content;

import com.cars.content.dto.ContentPageResponse;
import com.cars.content.dto.ContentSitemapEntry;
import com.cars.content.dto.PlatformSettingResponse;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/content")
@RequiredArgsConstructor
public class ContentController {

    private final ContentPageService contentPageService;
    private final PlatformSettingService platformSettingService;

    @GetMapping("/{pageId}")
    public ResponseEntity<ContentPageResponse> getPublished(
            @PathVariable String pageId,
            @RequestParam(defaultValue = "az") String locale
    ) {
        return ResponseEntity.ok(contentPageService.getPublished(pageId, locale));
    }

    @GetMapping("/sitemap")
    public ResponseEntity<List<ContentSitemapEntry>> sitemap() {
        return ResponseEntity.ok(contentPageService.sitemapEntries());
    }

    @GetMapping("/settings/public")
    public ResponseEntity<Map<String, String>> publicSettings() {
        return ResponseEntity.ok(platformSettingService.publicSettings());
    }
}
