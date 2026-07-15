package com.cars.content;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface ContentPageRepository extends JpaRepository<ContentPage, Long> {

    Optional<ContentPage> findByPageIdAndLocale(String pageId, String locale);

    Optional<ContentPage> findByPageIdAndLocaleAndStatus(String pageId, String locale, ContentPageStatus status);

    List<ContentPage> findAllByOrderByPageIdAscLocaleAsc();

    List<ContentPage> findAllByStatusOrderByPageIdAscLocaleAsc(ContentPageStatus status);

    @Query("SELECT COUNT(c) FROM ContentPage c")
    long countAllPages();
}
