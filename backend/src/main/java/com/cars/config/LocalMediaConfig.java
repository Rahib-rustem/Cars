package com.cars.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.nio.file.Path;
import java.nio.file.Paths;

/** Serves locally stored uploads when AWS S3 is disabled (dev profile). */
@Configuration
@ConditionalOnProperty(name = "app.aws.enabled", havingValue = "false")
public class LocalMediaConfig implements WebMvcConfigurer {

    @Value("${app.media.local.storage-path:./data/uploads}")
    private String storagePath;

    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {
        Path absolute = Paths.get(storagePath).toAbsolutePath().normalize();
        registry.addResourceHandler("/media/files/**")
                .addResourceLocations("file:" + absolute + "/");
    }
}
