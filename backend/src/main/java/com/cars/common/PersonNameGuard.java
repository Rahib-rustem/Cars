package com.cars.common;

import org.springframework.util.StringUtils;

import java.util.regex.Pattern;

/**
 * Blocks obvious insults / spam in person names (listing contact, profile).
 * Keep roughly aligned with packages/shared personName.ts.
 */
public final class PersonNameGuard {

    private static final Pattern PROFANE = Pattern.compile(
            "(?:^|[^\\p{L}\\p{N}])"
                    + "(?:amc[ıi]q|amciq|göt|got|sik[dt]?ir|sikim|orospu|pezevenk|pezeveng|gavad|"
                    + "axmaq|gerizekal[ıi]|mal[ıi]yasan|"
                    + "fuck(?:er|ing)?|shit|bitch|asshole|cunt|dickhead|blya+|"
                    + "сука|хуй|пизд|ебан|мудак|дебил)"
                    + "(?:$|[^\\p{L}\\p{N}])",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE
    );

    private PersonNameGuard() {}

    public static boolean isProfane(String raw) {
        if (!StringUtils.hasText(raw)) {
            return false;
        }
        String name = raw.trim().replaceAll("\\s+", " ");
        return PROFANE.matcher(name).find();
    }

    public static void assertClean(String raw) {
        if (isProfane(raw)) {
            throw ApiErrors.badRequest(ErrorCode.VALIDATION_NAME_PROFANE);
        }
    }
}
