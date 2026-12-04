package com.placement.repository;
import com.placement.entity.ApplicationRecord; import org.springframework.data.jpa.repository.JpaRepository; import java.util.List;
public interface ApplicationRepository extends JpaRepository<ApplicationRecord,Long>{List<ApplicationRecord> findByStudentEmailIgnoreCase(String email);}
