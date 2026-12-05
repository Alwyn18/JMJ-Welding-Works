package com.jmjwelding.enquiry;

import com.jmjwelding.catalogue.Product;
import com.jmjwelding.catalogue.ProductCategory;
import com.jmjwelding.design.Design;
import com.jmjwelding.material.Material;
import com.jmjwelding.user.Address;
import com.jmjwelding.user.User;
import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;

import java.time.Instant;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Entity
@Table(name = "enquiries")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Enquiry {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "enquiry_number", nullable = false, unique = true, length = 40)
    private String enquiryNumber;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "customer_id", nullable = false)
    private User customer;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "product_id")
    private Product product;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reference_design_id")
    private Design referenceDesign;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private ProductCategory category;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "material_id")
    private Material material;

    @Column(nullable = false, length = 180)
    private String title;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(columnDefinition = "jsonb")
    @Builder.Default
    private Map<String, Object> dimensions = new LinkedHashMap<>();

    @Column(nullable = false)
    @Builder.Default
    private int quantity = 1;

    @Column(name = "finishing_preference", length = 100)
    private String finishingPreference;

    @Column(name = "installation_required", nullable = false)
    @Builder.Default
    private boolean installationRequired = true;

    @Column(name = "site_measurement_required", nullable = false)
    @Builder.Default
    private boolean siteMeasurementRequired = false;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "site_address_id")
    private Address siteAddress;

    @Column(name = "site_address_text")
    private String siteAddressText;

    @Column(name = "preferred_contact_time", length = 80)
    private String preferredContactTime;

    @Column(name = "customer_notes")
    private String customerNotes;

    @Column(name = "internal_owner_notes")
    private String internalOwnerNotes;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    @Builder.Default
    private EnquiryStatus status = EnquiryStatus.NEW;

    @OneToMany(mappedBy = "enquiry", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("id ASC")
    @Builder.Default
    private List<EnquiryAttachment> attachments = new ArrayList<>();

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;

    @Column(name = "deleted_at")
    private Instant deletedAt;

    @PrePersist
    void onCreate() {
        Instant now = Instant.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    void onUpdate() {
        this.updatedAt = Instant.now();
    }
}
