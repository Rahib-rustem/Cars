package com.cars.listingimport;

import java.util.Arrays;
import java.util.Locale;
import java.util.Optional;

/**
 * The bulk-import file's columns, in template order. Headers are matched case-insensitively and
 * with or without Azerbaijani letters ("Yürüş" = "yurus"), so a dealer who retypes a header still
 * matches.
 */
public enum ImportColumn {
    MAKE("marka", true, "Kataloqdakı ad, məs. Kia"),
    MODEL("model", true, "Kataloqdakı ad, məs. Sportage"),
    YEAR("il", true, "Buraxılış ili, məs. 2021"),
    PRICE("qiymet", true, "Rəqəm, məs. 32500"),
    CURRENCY("valyuta", true, "AZN, USD və ya EUR"),
    MILEAGE("yurus", true, "Km, rəqəm; yeni maşın üçün 0"),
    FUEL("yanacaq", true, "Benzin, Dizel, Hibrid, Plug-in hibrid, Elektrik, Qaz (LPG), CNG"),
    TRANSMISSION("suretler_qutusu", true, "Mexaniki, Avtomat, Yarıavtomat (Robot), Variator"),
    COLOR("reng", true, "Formdakı rəng adı, məs. Ağ"),
    BODY("ban", false, "Formdakı ban adı, məs. Sedan"),
    DRIVETRAIN("oturucu", false, "Ön, Arxa və ya Tam"),
    ENGINE("muherrik_hecmi", false, "Litr, məs. 1.6 (elektrikdə boş)"),
    CITY("seher", false, "Boşdursa salonun şəhəri"),
    VIN("vin", false, "17 simvol"),
    DESCRIPTION("tesvir", false, "Ən çox 4000 simvol"),
    BY_ORDER("sifarisle", false, "bəli və ya xeyr (defolt xeyr)");

    public final String header;
    public final boolean required;
    /** Shown in the template's second sheet and the CSV's guide. */
    public final String hint;

    ImportColumn(String header, boolean required, String hint) {
        this.header = header;
        this.required = required;
        this.hint = hint;
    }

    public static Optional<ImportColumn> fromHeader(String raw) {
        String key = fold(raw);
        return Arrays.stream(values()).filter(c -> fold(c.header).equals(key)).findFirst();
    }

    /** Lower-case, Azerbaijani letters to Latin look-alikes, spaces/dashes → underscore. */
    static String fold(String raw) {
        if (raw == null) {
            return "";
        }
        String s = raw.trim().toLowerCase(Locale.ROOT)
                .replace('ə', 'e').replace('ö', 'o').replace('ü', 'u').replace('ğ', 'g')
                .replace('ı', 'i').replace('ş', 's').replace('ç', 'c')
                .replaceAll("[\\s\\-]+", "_");
        return s.startsWith("﻿") ? s.substring(1) : s;
    }
}
