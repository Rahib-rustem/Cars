package com.cars.admin;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "admin_permissions")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AdminPermission {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "perm_key", nullable = false, unique = true)
    private String key;

    private String description;
}
