package com.cars.listingimport;

import org.dhatim.fastexcel.Workbook;
import org.dhatim.fastexcel.Worksheet;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

/** The downloadable bulk-import template: header row + one example row (+ a guide sheet in XLSX). */
final class ImportTemplate {

    /** A row that passes every check — a dealer can upload the untouched template and see one draft. */
    static final List<String> EXAMPLE = List.of(
            "Hyundai", "Elantra", "2021", "21500", "USD", "48000", "Benzin", "Avtomat", "Ağ",
            "Sedan", "Ön", "1.6", "Bakı", "", "Bir sahibdən, servis kitabçası ilə.", "xeyr");

    private ImportTemplate() {
    }

    /** UTF-8 with BOM and ";" — opens straight in Excel in Azerbaijani/Russian locales. */
    static byte[] csv() {
        String header = Stream.of(ImportColumn.values()).map(c -> c.header).collect(Collectors.joining(";"));
        String example = EXAMPLE.stream().map(ImportTemplate::csvCell).collect(Collectors.joining(";"));
        return ("﻿" + header + "\r\n" + example + "\r\n").getBytes(StandardCharsets.UTF_8);
    }

    static byte[] xlsx() {
        ByteArrayOutputStream out = new ByteArrayOutputStream();
        try {
            Workbook wb = new Workbook(out, "Avtoline", "1.0");
            Worksheet sheet = wb.newWorksheet("Elanlar");
            ImportColumn[] columns = ImportColumn.values();
            for (int c = 0; c < columns.length; c++) {
                sheet.value(0, c, columns[c].header);
                sheet.style(0, c).bold().set();
                sheet.value(1, c, EXAMPLE.get(c));
                sheet.width(c, Math.max(12, columns[c].header.length() + 4));
            }
            Worksheet guide = wb.newWorksheet("İzah");
            guide.value(0, 0, "Sütun");
            guide.value(0, 1, "Məcburi");
            guide.value(0, 2, "Nə yazılır");
            guide.style(0, 0).bold().set();
            guide.style(0, 1).bold().set();
            guide.style(0, 2).bold().set();
            for (int i = 0; i < columns.length; i++) {
                guide.value(i + 1, 0, columns[i].header);
                guide.value(i + 1, 1, columns[i].required ? "bəli" : "xeyr");
                guide.value(i + 1, 2, columns[i].hint);
            }
            guide.value(columns.length + 2, 0,
                    "Ən çox " + ListingImportService.MAX_ROWS + " sətir. Elanlar qaralama kimi yaranır — foto əlavə edib yayımlayın.");
            guide.width(0, 18);
            guide.width(2, 60);
            wb.finish();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        return out.toByteArray();
    }

    private static String csvCell(String value) {
        return value.contains(";") || value.contains("\"") || value.contains(",")
                ? "\"" + value.replace("\"", "\"\"") + "\""
                : value;
    }
}
