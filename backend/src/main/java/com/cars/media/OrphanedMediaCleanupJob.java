package com.cars.media;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.ListObjectsV2Request;
import software.amazon.awssdk.services.s3.model.S3Object;

import java.io.IOException;
import java.nio.file.FileVisitResult;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.SimpleFileVisitor;
import java.nio.file.attribute.BasicFileAttributes;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.regex.Pattern;

/**
 * Sweeps presign-flow uploads ({@code {userId}/photos|videos|documents/{file}} — never the
 * legacy {@code cars/{carId}/{file}} path, which isn't a "pending" state to begin with) that
 * are older than a grace period and referenced nowhere in the database: the presign+PUT+confirm
 * flow has no server-side "listing created" step of its own, so a user who uploads and then
 * abandons the create-listing form (or a script that calls /media/presign repeatedly and never
 * confirms) leaves the object in storage forever with nothing to ever clean it up otherwise.
 *
 * Also sweeps a photo removed from the form before publishing and a photo dropped from an edited
 * listing — both stop being referenced. The upload's media_uploads row goes with the object.
 *
 * On by default (since 2026-10-31 — before, it was off and in dry-run, so nothing was ever deleted).
 * {@code app.media.orphan-cleanup-dry-run=true} only logs what would go. The safety is the grace
 * period plus MediaReferenceChecker, which covers every table that stores an upload URL.
 *
 * <p>Only objects this environment uploaded itself — those with a media_uploads row in its own
 * database — are ever candidates (2026-11-17). Dev and prod share one bucket: before, prod's sweep
 * found every dev photo unreferenced in prod's (empty) database and deleted it, so all dev listing
 * cards lost their images; dev's sweep could do the same to prod's files. Every key this server
 * hands out is registered first (presign, guest draft, direct upload, import from URL), so an
 * object with no row here belongs to another environment, or predates the registry, and is kept.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class OrphanedMediaCleanupJob {

    /** Presign-flow key shapes — mirrors MediaService.OWNED_UPLOAD_PATH/DRAFT_UPLOAD_PATH
     * exactly (signed-in {userId}/... and not-yet-signed-in draft-{uuid}/... uploads alike).
     * Anything that doesn't match this (notably the legacy "cars/{carId}/{file}" shape) is
     * never a candidate — an abandoned anonymous draft is swept the same way an abandoned
     * signed-in pre-listing upload already is. */
    private static final Pattern CANDIDATE_KEY =
            Pattern.compile("^(?:\\d+|draft-[0-9a-fA-F-]{36})/(photos|videos|documents)/[^/]+$");

    private final MediaReferenceChecker referenceChecker;
    private final MediaUploadRegistry uploads;
    @Autowired(required = false)
    private S3Client s3Client;

    @Value("${app.media.orphan-cleanup-enabled:true}")
    private boolean enabled;

    @Value("${app.media.orphan-cleanup-dry-run:false}")
    private boolean dryRun;

    @Value("${app.media.orphan-cleanup-grace-hours:48}")
    private int graceHours;

    @Value("${app.aws.enabled:false}")
    private boolean awsEnabled;

    @Value("${app.aws.s3.bucket-name:}")
    private String bucketName;

    @Value("${app.media.local.storage-path:./data/uploads}")
    private String localStoragePath;

    private record Candidate(String relativeKey, Instant lastModified, long sizeBytes) {}

    @Scheduled(cron = "${app.media.orphan-cleanup-cron:0 0 4 * * *}")
    public void run() {
        if (!enabled) {
            return;
        }
        log.info("Orphaned media cleanup starting (dryRun={}, graceHours={}, awsEnabled={})",
                dryRun, graceHours, awsEnabled);

        Instant cutoff = Instant.now().minus(Duration.ofHours(graceHours));
        int scanned = 0;
        int candidates = 0;
        int notOurs = 0;
        int deleted = 0;
        long bytesReclaimed = 0;

        try {
            for (Candidate c : awsEnabled ? listS3Candidates() : listLocalCandidates()) {
                scanned++;
                if (!CANDIDATE_KEY.matcher(c.relativeKey()).matches()) {
                    continue; // not a presign-flow key at all (shouldn't happen given prefix, but cheap to assert)
                }
                if (c.lastModified().isAfter(cutoff)) {
                    continue; // too recent — could still be an in-progress upload
                }
                if (uploads.isUnused(c.relativeKey())) {
                    notOurs++;
                    continue; // no media_uploads row here: another environment's object (shared bucket)
                }
                candidates++;
                if (referenceChecker.isReferenced(c.relativeKey())) {
                    continue;
                }
                log.info("Orphaned media {}: key={} lastModified={} sizeBytes={}",
                        dryRun ? "found (dry run)" : "deleting", c.relativeKey(), c.lastModified(), c.sizeBytes());
                if (!dryRun) {
                    deleteObject(c.relativeKey());
                    uploads.forgetSwept(c.relativeKey());
                    deleted++;
                    bytesReclaimed += c.sizeBytes();
                }
            }
        } catch (Exception e) {
            log.error("Orphaned media cleanup aborted after scanning {} object(s): {}", scanned, e.getMessage(), e);
            return;
        }

        log.info("Orphaned media cleanup finished: scanned={} notRegisteredHere={} orphanCandidates={} deleted={} bytesReclaimed={} dryRun={}",
                scanned, notOurs, candidates, deleted, bytesReclaimed, dryRun);
    }

    private List<Candidate> listS3Candidates() {
        if (s3Client == null) {
            log.warn("Orphaned media cleanup: AWS is enabled but no S3Client bean is available — skipping run");
            return List.of();
        }
        List<Candidate> out = new ArrayList<>();
        ListObjectsV2Request request = ListObjectsV2Request.builder()
                .bucket(bucketName)
                .prefix("uploads/")
                .build();
        for (software.amazon.awssdk.services.s3.model.ListObjectsV2Response page
                : s3Client.listObjectsV2Paginator(request)) {
            for (S3Object obj : page.contents()) {
                String relativeKey = obj.key().startsWith("uploads/") ? obj.key().substring("uploads/".length()) : obj.key();
                out.add(new Candidate(relativeKey, obj.lastModified(), obj.size() != null ? obj.size() : 0L));
            }
        }
        return out;
    }

    private List<Candidate> listLocalCandidates() throws IOException {
        Path root = Paths.get(localStoragePath).normalize().toAbsolutePath();
        if (!Files.isDirectory(root)) {
            return List.of();
        }
        List<Candidate> out = new ArrayList<>();
        Files.walkFileTree(root, new SimpleFileVisitor<>() {
            @Override
            public FileVisitResult visitFile(Path file, BasicFileAttributes attrs) {
                String relativeKey = root.relativize(file).toString().replace(java.io.File.separatorChar, '/');
                out.add(new Candidate(relativeKey, attrs.lastModifiedTime().toInstant(), attrs.size()));
                return FileVisitResult.CONTINUE;
            }
        });
        return out;
    }

    /**
     * Deletes using this job's OWN awsEnabled/s3Client/bucketName/localStoragePath fields --
     * deliberately not delegated to MediaService.deleteStoredObject, which reads its own
     * separately-configured copies of the same properties. In production both beans get the
     * same values from the same application.properties, so this looked harmless; a test
     * overriding just this job's localStoragePath to an isolated tempdir exposed the gap
     * immediately (MediaService kept deleting against the real configured path instead, so
     * nothing in the test's tempdir was ever actually removed even though the job logged
     * "deleting" and reported success) -- a real instance of hidden cross-bean config coupling,
     * not just a test-only wrinkle.
     */
    private void deleteObject(String relativeKey) {
        if (awsEnabled) {
            if (s3Client == null) {
                log.warn("Orphaned media cleanup: cannot delete {} — no S3Client bean available", relativeKey);
                return;
            }
            s3Client.deleteObject(software.amazon.awssdk.services.s3.model.DeleteObjectRequest.builder()
                    .bucket(bucketName)
                    .key("uploads/" + relativeKey)
                    .build());
            return;
        }
        try {
            Path target = Paths.get(localStoragePath).resolve(relativeKey).normalize();
            Files.deleteIfExists(target);
        } catch (IOException e) {
            log.warn("Orphaned media cleanup: failed to delete local file {}: {}", relativeKey, e.getMessage());
        }
    }
}
