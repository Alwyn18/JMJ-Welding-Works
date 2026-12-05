package com.jmjwelding.notification;

import com.jmjwelding.common.PageResponse;
import com.jmjwelding.common.SecurityUtil;
import com.jmjwelding.exception.ResourceNotFoundException;
import com.jmjwelding.notification.dto.NotificationResponse;
import com.jmjwelding.user.RoleName;
import com.jmjwelding.user.User;
import com.jmjwelding.user.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
public class NotificationService {

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final SecurityUtil securityUtil;

    @Transactional
    public void notifyUser(User user, String title, String body, String referenceType, Long referenceId) {
        if (user == null) {
            return;
        }
        Notification notification = Notification.builder()
                .user(user)
                .title(title)
                .body(body)
                .referenceType(referenceType)
                .referenceId(referenceId)
                .build();
        notificationRepository.save(notification);
    }

    @Transactional
    public void notifyOwners(String title, String body, String referenceType, Long referenceId) {
        List<User> owners = userRepository.findActiveByRole(RoleName.ROLE_OWNER);
        for (User owner : owners) {
            notifyUser(owner, title, body, referenceType, referenceId);
        }
    }

    @Transactional(readOnly = true)
    public PageResponse<NotificationResponse> listMyNotifications(Pageable pageable) {
        Long userId = securityUtil.requireCurrentUserId();
        Page<Notification> page = notificationRepository.findAllByUserIdOrderByCreatedAtDesc(userId, pageable);
        return PageResponse.from(page, NotificationResponse::from);
    }

    @Transactional(readOnly = true)
    public long getUnreadCount() {
        Long userId = securityUtil.requireCurrentUserId();
        return notificationRepository.countByUserIdAndReadFalse(userId);
    }

    @Transactional
    public NotificationResponse markAsRead(Long id) {
        Long userId = securityUtil.requireCurrentUserId();
        Notification notification = notificationRepository.findByIdAndUserId(id, userId)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found: " + id));
        notification.setRead(true);
        return NotificationResponse.from(notificationRepository.save(notification));
    }

    @Transactional
    public int markAllAsRead() {
        Long userId = securityUtil.requireCurrentUserId();
        return notificationRepository.markAllReadForUser(userId);
    }
}
