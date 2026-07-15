package com.cars.content;

import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface PlatformSettingRepository extends JpaRepository<PlatformSetting, String> {

    List<PlatformSetting> findAllByOrderByKeyAsc();
}
