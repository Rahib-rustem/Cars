package com.cars.media;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface CarMediaRepository extends JpaRepository<CarMedia, Long> {
    List<CarMedia> findByCarIdOrderByDisplayOrderAsc(Long carId);
    void deleteByCarId(Long carId);
    List<CarMedia> findByMediaTypeAndWidthIsNull(MediaType mediaType);
}
