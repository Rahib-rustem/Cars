package com.cars.listingimport;

import com.cars.common.ApiErrors;
import com.cars.common.ApiException;
import com.cars.common.ErrorCode;
import org.apache.commons.csv.CSVFormat;
import org.apache.commons.csv.CSVParser;
import org.apache.commons.csv.CSVRecord;
import org.dhatim.fastexcel.reader.ReadableWorkbook;
import org.dhatim.fastexcel.reader.Row;
import org.dhatim.fastexcel.reader.Sheet;
import org.springframework.http.HttpStatus;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.Reader;
import java.nio.charset.StandardCharsets;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.Iterator;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Stream;

/**
 * Reads a dealer's CSV (UTF-8, with or without BOM, "," or ";") or the first sheet of an XLSX into
 * rows keyed by {@link ImportColumn}. Stops after {@code maxRows + 1} data rows so a huge sheet is
 * never fully loaded; empty rows are skipped. Unknown columns are ignored.
 */
final class ImportFileReader {

    record ParsedRow(int rowNumber, Map<ImportColumn, String> values) {
    }

    private ImportFileReader() {
    }

    static List<ParsedRow> read(byte[] bytes, String filename, int maxRows) {
        if (bytes == null || bytes.length == 0) {
            throw ApiErrors.badRequest(ErrorCode.IMPORT_FILE_EMPTY);
        }
        String name = filename == null ? "" : filename.toLowerCase(Locale.ROOT);
        List<List<String>> raw;
        try {
            if (name.endsWith(".xlsx")) {
                raw = readXlsx(bytes, maxRows + 2);
            } else if (name.endsWith(".csv") || name.endsWith(".txt")) {
                raw = readCsv(bytes, maxRows + 2);
            } else {
                throw ApiErrors.badRequest(ErrorCode.IMPORT_FILE_TYPE);
            }
        } catch (ApiException e) {
            throw e;
        } catch (IOException | RuntimeException e) {
            throw ApiErrors.of(ErrorCode.IMPORT_FILE_UNREADABLE, HttpStatus.BAD_REQUEST,
                    Map.of("reason", String.valueOf(e.getMessage())));
        }
        if (raw.isEmpty()) {
            throw ApiErrors.badRequest(ErrorCode.IMPORT_FILE_EMPTY);
        }
        List<String> header = raw.get(0);
        Map<Integer, ImportColumn> columnAt = new java.util.HashMap<>();
        for (int i = 0; i < header.size(); i++) {
            int index = i;
            ImportColumn.fromHeader(header.get(i)).ifPresent(c -> columnAt.putIfAbsent(index, c));
        }
        List<String> missing = Stream.of(ImportColumn.values())
                .filter(c -> c.required && !columnAt.containsValue(c))
                .map(c -> c.header)
                .toList();
        if (!missing.isEmpty()) {
            throw ApiErrors.of(ErrorCode.IMPORT_HEADER_MISSING, HttpStatus.BAD_REQUEST,
                    Map.of("columns", String.join(", ", missing)));
        }
        List<ParsedRow> rows = new ArrayList<>();
        for (int r = 1; r < raw.size(); r++) {
            List<String> cells = raw.get(r);
            if (cells.stream().allMatch(c -> c == null || c.isBlank())) {
                continue;
            }
            Map<ImportColumn, String> values = new EnumMap<>(ImportColumn.class);
            columnAt.forEach((index, column) -> {
                String v = index < cells.size() ? cells.get(index) : null;
                if (v != null && !v.isBlank()) {
                    values.put(column, v.trim());
                }
            });
            rows.add(new ParsedRow(r + 1, values));
        }
        if (rows.isEmpty()) {
            throw ApiErrors.badRequest(ErrorCode.IMPORT_FILE_EMPTY);
        }
        if (rows.size() > maxRows) {
            throw ApiErrors.of(ErrorCode.IMPORT_TOO_MANY_ROWS, HttpStatus.BAD_REQUEST, Map.of("max", maxRows));
        }
        return rows;
    }

    private static List<List<String>> readCsv(byte[] bytes, int limit) throws IOException {
        String text = new String(bytes, StandardCharsets.UTF_8);
        if (text.startsWith("﻿")) {
            text = text.substring(1);
        }
        String firstLine = text.lines().findFirst().orElse("");
        char delimiter = count(firstLine, ';') > count(firstLine, ',') ? ';' : ',';
        CSVFormat format = CSVFormat.DEFAULT.builder().setDelimiter(delimiter).setTrim(true).build();
        List<List<String>> out = new ArrayList<>();
        try (Reader reader = new java.io.StringReader(text); CSVParser parser = format.parse(reader)) {
            for (CSVRecord record : parser) {
                out.add(record.toList());
                if (out.size() >= limit) {
                    break;
                }
            }
        }
        return out;
    }

    private static List<List<String>> readXlsx(byte[] bytes, int limit) throws IOException {
        List<List<String>> out = new ArrayList<>();
        try (ReadableWorkbook wb = new ReadableWorkbook(new ByteArrayInputStream(bytes))) {
            Sheet sheet = wb.getFirstSheet();
            try (Stream<Row> rows = sheet.openStream()) {
                Iterator<Row> it = rows.iterator();
                while (it.hasNext() && out.size() < limit) {
                    Row row = it.next();
                    List<String> cells = new ArrayList<>();
                    for (int c = 0; c < row.getCellCount(); c++) {
                        cells.add(row.getCellAsString(c).orElse(null));
                    }
                    out.add(cells);
                }
            }
        }
        return out;
    }

    private static long count(String s, char ch) {
        return s.chars().filter(c -> c == ch).count();
    }
}
