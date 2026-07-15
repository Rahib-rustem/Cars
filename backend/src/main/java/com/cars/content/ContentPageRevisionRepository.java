package com.cars.content;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ContentPageRevisionRepository extends JpaRepository<ContentPageRevision, Long> {

    List<ContentPageRevision> findTop20ByContentPageIdOrderByCreatedAtDesc(Long contentPageId);

    void deleteByContentPageId(Long contentPageId);
}
