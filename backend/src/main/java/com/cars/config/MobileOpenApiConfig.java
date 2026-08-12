package com.cars.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springdoc.core.models.GroupedOpenApi;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class MobileOpenApiConfig {

    public static final String BEARER_SCHEME = "mobileBearerAuth";

    @Bean
    public GroupedOpenApi mobileV1OpenApi() {
        return GroupedOpenApi.builder()
                .group("mobile-v1")
                .pathsToMatch("/api/mobile/v1/**")
                .addOpenApiCustomizer(this::customize)
                .build();
    }

    private void customize(OpenAPI openApi) {
        openApi.info(new Info()
                .title("Avtoline Mobile API")
                .version("v1")
                .description("Versioned native API contract for the Flutter application."));
        Components components = openApi.getComponents() == null ? new Components() : openApi.getComponents();
        components.addSecuritySchemes(BEARER_SCHEME, new SecurityScheme()
                .type(SecurityScheme.Type.HTTP)
                .scheme("bearer")
                .bearerFormat("JWT"));
        openApi.setComponents(components);
    }
}
