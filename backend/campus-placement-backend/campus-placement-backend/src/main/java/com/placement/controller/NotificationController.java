package com.placement.controller;

import com.placement.entity.*;
import com.placement.repository.*;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {
    private final NotificationRepository notifications;
    private final NotificationReadRepository reads;
    private final UserRepository users;

    public NotificationController(NotificationRepository n, NotificationReadRepository r, UserRepository u) {
        notifications = n;
        reads = r;
        users = u;
    }

    @GetMapping
    public java.util.List<Notification> list(Authentication a) {
        User u = users.findByEmailIgnoreCase(a.getName()).orElseThrow();
        return notifications.findByAudienceInOrderByCreatedAtDesc(
                java.util.List.of("all", u.getId().toString(), u.getRole().equals("ADMIN") ? "admin" : "__none__"));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<Void> markRead(@PathVariable Long id, Authentication a) {
        User u = users.findByEmailIgnoreCase(a.getName()).orElseThrow();
        Notification n = notifications.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (reads.findByNotificationIdAndUserId(id, u.getId()).isEmpty()) {
            NotificationRead r = new NotificationRead();
            r.setNotification(n);
            r.setUser(u);
            reads.save(r);
        }
        return ResponseEntity.noContent().build();
    }
}
