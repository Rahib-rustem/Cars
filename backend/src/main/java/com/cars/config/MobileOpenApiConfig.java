package com.cars.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.media.Schema;
import io.swagger.v3.oas.models.security.SecurityScheme;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.TreeMap;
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
        sortSchemaProperties(components);
    }

    /**
     * Springdoc's reflection-based introspection of some schemas — notably
     * Spring Data's synthetic Pageable/Sort/Page&lt;T&gt; representations —
     * doesn't guarantee a stable property order across JVM/build runs. That
     * turned every regeneration of the checked-in Dart client into spurious
     * diff noise (the mobile-api-drift CI check comparing against whatever
     * order a *previous* run happened to produce). Sorting every schema's
     * properties alphabetically here makes the generated contract — and
     * everything downstream (the Dart client, its docs, its hashCode/==
     * field order) — reproducible byte-for-byte on any machine.
     */
    private void sortSchemaProperties(Components components) {
        if (components.getSchemas() == null) return;
        for (Schema<?> schema : components.getSchemas().values()) {
            sortSchemaProperties(schema);
        }
    }

    private void sortSchemaProperties(Schema<?> schema) {
        Map<String, Schema> properties = schema.getProperties();
        if (properties == null || properties.isEmpty()) return;
        schema.setProperties(new LinkedHashMap<>(new TreeMap<>(properties)));
    }
}
