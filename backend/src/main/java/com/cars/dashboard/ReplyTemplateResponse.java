package com.cars.dashboard;

public record ReplyTemplateResponse(Long id, String title, String body, int sortOrder) {

    static ReplyTemplateResponse from(DealerReplyTemplate t) {
        return new ReplyTemplateResponse(t.getId(), t.getTitle(), t.getBody(), t.getSortOrder());
    }
}
