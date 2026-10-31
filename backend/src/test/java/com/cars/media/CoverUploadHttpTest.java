package com.cars.media;

import com.cars.common.GlobalExceptionHandler;
import com.cars.user.User;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.core.MethodParameter;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.request.NativeWebRequest;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.method.support.ModelAndViewContainer;
import org.springframework.web.bind.support.WebDataBinderFactory;
import java.nio.file.Path;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

class CoverUploadHttpTest {
    @TempDir Path storage;
    @Test void putAndConfirmEnforceBackendRulesWithoutFrontend() throws Exception {
        var service = new MediaService(null,null,null,null,null,null,null, org.mockito.Mockito.mock(MediaUploadRegistry.class), null);
        ReflectionTestUtils.setField(service,"localStoragePath",storage.toString());
        ReflectionTestUtils.setField(service,"localPublicUrl","http://localhost:8080/media/files");
        var local = new LocalMediaController(org.mockito.Mockito.mock(MediaUploadRegistry.class));
        ReflectionTestUtils.setField(local,"storagePath",storage.toString());
        var mvc=MockMvcBuilders.standaloneSetup(local,new MediaPresignController(service))
            .setControllerAdvice(new GlobalExceptionHandler())
            .setMessageConverters(new org.springframework.http.converter.ByteArrayHttpMessageConverter(), new org.springframework.http.converter.json.MappingJackson2HttpMessageConverter(new com.fasterxml.jackson.databind.ObjectMapper().findAndRegisterModules()))
            .setCustomArgumentResolvers(new HandlerMethodArgumentResolver() {
                public boolean supportsParameter(MethodParameter p) {return p.getParameterType()==User.class;}
                public Object resolveArgument(MethodParameter p, ModelAndViewContainer c, NativeWebRequest r, WebDataBinderFactory b) { return User.builder().id(42L).build(); }
            }).build();
        String putUrl="/api/media/local/42/photos/test.png";
        String confirm="{\"publicUrl\":\"http://localhost:8080/media/files/42/photos/test.png\",\"mediaType\":\"COVER\"}";
        mvc.perform(put(putUrl).contentType("image/png").content(CoverImageValidatorTest.image(1010,323,"png"))).andExpect(status().isOk());
        mvc.perform(post("/api/media/confirm").contentType("application/json").content(confirm)).andExpect(status().isOk());
        mvc.perform(put(putUrl).contentType("image/png").content(CoverImageValidatorTest.image(1009,323,"png"))).andExpect(status().isOk());
        mvc.perform(post("/api/media/confirm").contentType("application/json").content(confirm)).andExpect(status().isBadRequest()).andExpect(jsonPath("$.code").value("media.cover_dimensions"));
        mvc.perform(put(putUrl).contentType("image/png").content("<svg onload='alert(1)'/>")) .andExpect(status().isBadRequest());
        mvc.perform(put(putUrl).contentType("image/png").content(new byte[(int)ListingMediaLimits.MAX_IMAGE_BYTES+1])).andExpect(status().isBadRequest());
        mvc.perform(put("/api/media/local/42/photos/attack.html").contentType("image/png").content(CoverImageValidatorTest.image(1010,323,"png"))).andExpect(status().isBadRequest());
        mvc.perform(put("/api/media/local/42/../99/photos/test.png").contentType("image/png").content(CoverImageValidatorTest.image(1010,323,"png"))).andExpect(status().isBadRequest());
        mvc.perform(put("/api/media/local/99/photos/test.png").contentType("image/png").content(CoverImageValidatorTest.image(1010,323,"png"))).andExpect(status().isForbidden());
    }
}
