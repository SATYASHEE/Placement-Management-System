package com.placement.repository;
import com.placement.entity.NotificationRead; import org.springframework.data.jpa.repository.JpaRepository; import java.util.Optional;
public interface NotificationReadRepository extends JpaRepository<NotificationRead,Long>{Optional<NotificationRead> findByNotificationIdAndUserId(Long n,Long u);long countByUserId(Long u);}
