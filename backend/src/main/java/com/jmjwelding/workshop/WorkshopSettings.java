package com.jmjwelding.workshop;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.List;

@Entity
@Table(name = "workshop_settings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class WorkshopSettings {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "workshop_name", nullable = false, length = 150)
    private String workshopName;

    @Column(name = "owner_name", nullable = false, length = 120)
    private String ownerName;

    @Column(length = 200)
    private String tagline;

    @Column(name = "about_text")
    private String aboutText;

    @Column(name = "experience_years")
    private Integer experienceYears;

    @Column(name = "address_line", nullable = false)
    private String addressLine;

    @Column(nullable = false, length = 100)
    private String city;

    @Column(nullable = false, length = 100)
    private String district;

    @Column(nullable = false, length = 100)
    private String state;

    @Column(nullable = false, length = 80)
    private String country;

    @Column(name = "phone_number", length = 30)
    private String phoneNumber;

    @Column(name = "whatsapp_number", length = 30)
    private String whatsappNumber;

    @Column(name = "google_maps_url")
    private String googleMapsUrl;

    @Column(name = "working_hours", length = 150)
    private String workingHours;

    @Column(name = "upi_id", length = 120)
    private String upiId;

    @Column(name = "upi_display_name", length = 120)
    private String upiDisplayName;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    private List<String> specialities;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }
}
