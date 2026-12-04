package com.placement.controller;

import com.placement.entity.*;
import com.placement.repository.*;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/applications")
public class ApplicationController {
    private final ApplicationRepository apps;
    private final UserRepository users;
    private final JobRoleRepository roles;
    private final ApplicationHistoryRepository history;

    public ApplicationController(ApplicationRepository a, UserRepository u, JobRoleRepository r,
            ApplicationHistoryRepository h) {
        apps = a;
        users = u;
        roles = r;
        history = h;
    }

    @PostMapping
    public ApplicationRecord apply(@RequestParam Long jobRoleId, Authentication auth) {
        User student = users.findByEmailIgnoreCase(auth.getName()).orElseThrow();
        JobRole role = roles.findById(jobRoleId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Job role not found"));
        if (!role.isActive())
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Job role is inactive");
        if (apps.findByStudentEmailIgnoreCase(auth.getName()).stream()
                .anyMatch(a -> a.getJobRole().getId().equals(jobRoleId)))
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Already applied");
        ApplicationRecord a = new ApplicationRecord();
        a.setStudent(student);
        a.setJobRole(role);
        a = apps.save(a);
        saveHistory(a, "Applied", "Application submitted");
        return a;
    }

    @GetMapping("/my")
    public java.util.List<ApplicationRecord> mine(Authentication a) {
        return apps.findByStudentEmailIgnoreCase(a.getName());
    }

    @GetMapping
    @PreAuthorize("hasRole('ADMIN')")
    public java.util.List<ApplicationRecord> all() {
        return apps.findAll();
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ApplicationRecord status(@PathVariable Long id, @RequestBody StatusUpdate u) {
        ApplicationRecord a = apps.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        a.setStatus(u.status());
        a.setRemarks(u.remarks());
        a = apps.save(a);
        saveHistory(a, u.status(), u.remarks());
        return a;
    }

    private void saveHistory(ApplicationRecord a, String s, String n) {
        ApplicationHistory h = new ApplicationHistory();
        h.setApplication(a);
        h.setStatus(s);
        h.setNote(n);
        history.save(h);
    }

    public record StatusUpdate(String status, String remarks) {
    }
}
