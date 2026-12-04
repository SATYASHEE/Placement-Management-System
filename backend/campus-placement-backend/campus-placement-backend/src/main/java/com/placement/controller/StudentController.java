package com.placement.controller;

import com.placement.entity.*;
import com.placement.repository.*;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/students")
public class StudentController {
    @SuppressWarnings("unused")
    private final UserRepository users;
    private final StudentProfileRepository profiles;

    public StudentController(UserRepository u, StudentProfileRepository p) {
        users = u;
        profiles = p;
    }

    @GetMapping("/me")
    public StudentProfile me(Authentication a) {
        return profiles.findByUserEmailIgnoreCase(a.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile not found"));
    }

    @PutMapping("/me")
    public StudentProfile update(@RequestBody StudentProfile incoming, Authentication a) {
        StudentProfile p = me(a);
        p.setPhone(incoming.getPhone());
        p.setDepartment(incoming.getDepartment());
        p.setGraduationYear(incoming.getGraduationYear());
        p.setDateOfBirth(incoming.getDateOfBirth());
        p.setGender(incoming.getGender());
        p.setAddress(incoming.getAddress());
        p.setTenthPercentage(incoming.getTenthPercentage());
        p.setTwelfthPercentage(incoming.getTwelfthPercentage());
        p.setDiplomaPercentage(incoming.getDiplomaPercentage());
        p.setCgpa(incoming.getCgpa());
        p.setActiveBacklogs(incoming.getActiveBacklogs());
        p.setTotalBacklogs(incoming.getTotalBacklogs());
        p.setTechnicalSkills(incoming.getTechnicalSkills());
        p.setProgrammingLanguages(incoming.getProgrammingLanguages());
        p.setProjects(incoming.getProjects());
        p.setCertifications(incoming.getCertifications());
        p.setInternships(incoming.getInternships());
        return profiles.save(p);
    }

    @GetMapping
    @org.springframework.security.access.prepost.PreAuthorize("hasRole('ADMIN')")
    public java.util.List<StudentProfile> all() {
        return profiles.findAll();
    }
}
