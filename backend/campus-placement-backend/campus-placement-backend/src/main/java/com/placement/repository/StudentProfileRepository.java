package com.placement.repository;
import com.placement.entity.StudentProfile; import org.springframework.data.jpa.repository.JpaRepository; import java.util.Optional;
public interface StudentProfileRepository extends JpaRepository<StudentProfile,Long>{Optional<StudentProfile> findByUserEmailIgnoreCase(String email);}
