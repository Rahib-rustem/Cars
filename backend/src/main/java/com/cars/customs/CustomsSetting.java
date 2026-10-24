package com.cars.customs;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.time.LocalDateTime;

/** Rate-monitor state (see {@link CustomsRateMonitorJob}). Same shape as AiSetting, kept separate. */
@Entity
@Table(name = "customs_settings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class CustomsSetting {

    @Id
    @Column(length = 100)
    private String key;

    @Column(nullable = false, length = 1000)
    private String value;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public CustomsSetting(String key, String value) {
        this.key = key;
        this.value = value;
    }

    @PrePersist
    @PreUpdate
    void touch() {
        updatedAt = LocalDateTime.now();
    }
}
