package com.cars.media;

import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import com.cars.media.dto.PresignRequest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.test.util.ReflectionTestUtils;
import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayOutputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import static org.junit.jupiter.api.Assertions.*;

class CoverImageValidatorTest {
    @TempDir Path storage;
    static byte[] image(int width, int height, String format) throws Exception {
        var image = new BufferedImage(width, height, BufferedImage.TYPE_INT_RGB);
        var out = new ByteArrayOutputStream();
        assertTrue(ImageIO.write(image, format, out));
        image.flush();
        return out.toByteArray();
    }
    @ParameterizedTest @CsvSource({"1010,323,png", "2020,646,jpeg", "4040,1292,png", "2216,709,jpeg"})
    void acceptsValidImagesInTheBannerRatio(int w, int h, String format) throws Exception {
        var result = CoverImageValidator.validate(image(w,h,format));
        assertEquals(w,result.width()); assertEquals(h,result.height());
    }
    /** Since 2026-10-31 the cover has the source's 2020:646 ratio ± 5 % (before: any ratio, e.g. 1508×401). */
    @ParameterizedTest @CsvSource({"1508,401,jpeg", "2020,1000,png", "1010,1010,png", "3000,646,jpeg"})
    void rejectsAnotherRatio(int w, int h, String format) throws Exception {
        byte[] bytes = image(w,h,format);
        assertEquals(ErrorCode.MEDIA_COVER_RATIO, assertThrows(ApiException.class, () -> CoverImageValidator.validate(bytes)).getErrorCode());
    }
    @ParameterizedTest @CsvSource({"1009,323", "1010,322", "1000,266", "10001,323", "1010,10001", "8000,5001"})
    void rejectsDimensionsBeforeDecode(int w,int h) throws Exception {
        // Alter the PNG IHDR to exercise pre-decode bounds without allocating a giant image.
        byte[] bytes = image(1010,323,"png");
        java.nio.ByteBuffer.wrap(bytes).putInt(16,w).putInt(20,h);
        assertEquals(ErrorCode.MEDIA_COVER_DIMENSIONS, assertThrows(ApiException.class, () -> CoverImageValidator.validate(bytes)).getErrorCode());
    }
    @Test void rejectsSpoofedAndTruncatedFiles() throws Exception {
        for (byte[] bytes : new byte[][] {new byte[0], "<svg onload='alert(1)'/>".getBytes(), "%PDF-1.7".getBytes(), "GIF89a".getBytes(), new byte[]{(byte)255,(byte)216,(byte)255}, Arrays.copyOf(image(2020,646,"png"),100), Arrays.copyOf(image(2020,646,"jpeg"),100)}) {
            assertThrows(ApiException.class, () -> CoverImageValidator.validate(bytes));
        }
    }
    @Test void acceptsExactByteLimit() throws Exception {
        byte[] bytes = Arrays.copyOf(image(1010,323,"png"), (int)ListingMediaLimits.MAX_IMAGE_BYTES);
        assertNotNull(CoverImageValidator.validate(bytes));
    }
    @Test void rejectsActualOversize() {
        assertEquals(ErrorCode.MEDIA_IMAGE_TOO_LARGE, assertThrows(ApiException.class, () -> CoverImageValidator.validate(new byte[(int)ListingMediaLimits.MAX_IMAGE_BYTES+1])).getErrorCode());
    }
    MediaService service() {
        var rateLimiter = new MediaPresignRateLimiter(new com.cars.common.ratelimit.InMemoryRateLimitStore());
        ReflectionTestUtils.setField(rateLimiter,"max",1000);
        ReflectionTestUtils.setField(rateLimiter,"windowMinutes",60);
        var service = new MediaService(null,null,null,null,rateLimiter,null,null, org.mockito.Mockito.mock(MediaUploadRegistry.class), null);
        ReflectionTestUtils.setField(service,"localStoragePath",storage.toString());
        ReflectionTestUtils.setField(service,"localPublicUrl","http://localhost:8080/media/files");
        ReflectionTestUtils.setField(service,"backendPublicUrl","http://localhost:8080");
        return service;
    }
    @Test void uploadConfirmationValidatesActualBytesAndDeletesRejectedFile() throws Exception {
        var service=service();
        Path file=storage.resolve("42/photos/test.png"); Files.createDirectories(file.getParent());
        String url="http://localhost:8080/media/files/42/photos/test.png";
        Files.write(file,image(1010,323,"png"));
        assertNotNull(service.confirmUpload(42L,url,"COVER"));
        Files.write(file,image(1000,323,"png"));
        assertEquals(ErrorCode.MEDIA_COVER_DIMENSIONS,assertThrows(ApiException.class,()->service.confirmUpload(42L,url,"COVER")).getErrorCode());
        assertFalse(Files.exists(file));
        Files.write(file,new byte[(int)ListingMediaLimits.MAX_IMAGE_BYTES+1]);
        assertEquals(ErrorCode.MEDIA_IMAGE_TOO_LARGE,assertThrows(ApiException.class,()->service.confirmUpload(42L,url,"COVER")).getErrorCode());
        assertFalse(Files.exists(file));
    }
    @Test void presignUsesTrustedExtensionAndRejectsOversize() {
        var request=new PresignRequest(); request.setFilename("attack.html");request.setContentType("image/png");request.setMediaType("COVER");request.setFileSize(100L);
        assertTrue(service().createPresignedUpload(42L,request).getPublicUrl().endsWith(".png"));
        request.setFileSize(ListingMediaLimits.MAX_IMAGE_BYTES+1);
        assertEquals(ErrorCode.MEDIA_IMAGE_TOO_LARGE,assertThrows(ApiException.class,()->service().createPresignedUpload(42L,request)).getErrorCode());
    }
    @Test void s3DownloadIsBoundedEvenIfHeadSizeIsWrong() {
        var s3 = org.mockito.Mockito.mock(software.amazon.awssdk.services.s3.S3Client.class);
        var service = new MediaService(null,s3,null,null,null,null,null, org.mockito.Mockito.mock(MediaUploadRegistry.class), null);
        ReflectionTestUtils.setField(service,"awsEnabled",true);
        ReflectionTestUtils.setField(service,"cdnBaseUrl","https://media.example");
        ReflectionTestUtils.setField(service,"bucketName","test");
        org.mockito.Mockito.when(s3.headObject(org.mockito.ArgumentMatchers.any(software.amazon.awssdk.services.s3.model.HeadObjectRequest.class)))
            .thenReturn(software.amazon.awssdk.services.s3.model.HeadObjectResponse.builder().contentLength(100L).build());
        org.mockito.Mockito.when(s3.getObject(org.mockito.ArgumentMatchers.any(software.amazon.awssdk.services.s3.model.GetObjectRequest.class)))
            .thenReturn(new software.amazon.awssdk.core.ResponseInputStream<>(software.amazon.awssdk.services.s3.model.GetObjectResponse.builder().build(),
                new java.io.ByteArrayInputStream(new byte[(int)ListingMediaLimits.MAX_IMAGE_BYTES+1])));
        assertEquals(ErrorCode.MEDIA_IMAGE_TOO_LARGE, assertThrows(ApiException.class,
            () -> service.confirmUpload(42L,"https://media.example/uploads/42/photos/test.png","COVER")).getErrorCode());
        org.mockito.Mockito.verify(s3).deleteObject(org.mockito.ArgumentMatchers.any(software.amazon.awssdk.services.s3.model.DeleteObjectRequest.class));
    }

    @Test void realCoverFixturesThroughUploadConfirmation() throws Exception {
        String directory=System.getProperty("cover.fixtures");
        org.junit.jupiter.api.Assumptions.assumeTrue(directory != null,"Optional real Turbo fixtures");
        var service=service();
        try(var files=Files.list(Path.of(directory))) {
            for(Path source:files.filter(Files::isRegularFile).filter(p->!p.toString().endsWith(".json")).toList()) {
                Path dest=storage.resolve("42/photos/"+source.getFileName());Files.createDirectories(dest.getParent());Files.copy(source,dest);
                String url="http://localhost:8080/media/files/42/photos/"+source.getFileName();
                if(source.getFileName().toString().startsWith("reject-")) assertThrows(ApiException.class,()->service.confirmUpload(42L,url,"COVER"),source.toString());
                else assertNotNull(service.confirmUpload(42L,url,"COVER"),source.toString());
            }
        }
    }
    @Test void realTurboImport() throws Exception {
        String url=System.getProperty("cover.importUrl");
        org.junit.jupiter.api.Assumptions.assumeTrue(url != null,"Optional live Turbo import");
        assertNotNull(service().importFromUrl(42L,url,"COVER"));
    }
}
