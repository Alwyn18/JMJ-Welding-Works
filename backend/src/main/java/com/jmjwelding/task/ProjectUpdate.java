package com.jmjwelding.task;

import com.jmjwelding.order.Order;
import com.jmjwelding.user.User;
import jakarta.persistence.*;
import lombok.*;

import java.time.Instant;

@Entity
@Table(name = "project_updates")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProjectUpdate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "order_id", nullable = false)
    private Order order;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "task_id")
    private ProjectTask task;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "updated_by", nullable = false)
    private User updatedBy;

    @Enumerated(EnumType.STRING)
    @Column(name = "update_type", nullable = false, length = 40)
    @Builder.Default
    private ProjectUpdateType updateType = ProjectUpdateType.PROGRESS;

    private String message;

    @Column(name = "photo_url")
    private String photoUrl;

    @Column(name = "public_id", length = 255)
    private String publicId;

    @Column(name = "visible_to_customer", nullable = false)
    @Builder.Default
    private boolean visibleToCustomer = false;

    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @PrePersist
    void onCreate() {
        this.createdAt = Instant.now();
    }
}
