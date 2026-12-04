package com.placement.controller;

import com.placement.repository.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.*;

@RestController
@RequestMapping("/api/admin")
@PreAuthorize("hasRole('ADMIN')")
public class AdminDashboardController {
    private final UserRepository users;
    private final CompanyRepository companies;
    private final JobRoleRepository roles;
    private final ApplicationRepository apps;

    public AdminDashboardController(UserRepository u, CompanyRepository c, JobRoleRepository r,
            ApplicationRepository a) {
        users = u;
        companies = c;
        roles = r;
        apps = a;
    }

    @GetMapping("/dashboard")
    public Map<String, Long> dashboard() {
        long students = users.findAll().stream().filter(u -> u.getRole().equals("STUDENT")).count();
        long selected = apps.findAll().stream().filter(a -> a.getStatus().equals("Selected")).count();
        long rejected = apps.findAll().stream().filter(a -> a.getStatus().equals("Rejected")).count();
        return Map.of("totalStudents", students, "totalCompanies", companies.count(), "totalJobRoles", roles.count(),
                "totalApplications", apps.count(), "selectedStudents", selected, "rejectedApplications", rejected);
    }
}
