package com.placement.controller;

import com.placement.entity.*;
import com.placement.repository.*;
import org.springframework.http.*;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/job-roles")
public class JobRoleController {
    private final JobRoleRepository roles;
    private final CompanyRepository companies;

    public JobRoleController(JobRoleRepository r, CompanyRepository c) {
        roles = r;
        companies = c;
    }

    @GetMapping
    public java.util.List<JobRole> all(@RequestParam(required = false) Long companyId) {
        return companyId == null ? roles.findAll() : roles.findByCompanyId(companyId);
    }

    @GetMapping("/{id}")
    public JobRole one(@PathVariable Long id) {
        return roles.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public JobRole create(@RequestBody JobRole r) {
        if (r.getCompany() == null || r.getCompany().getId() == null)
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "company.id is required");
        r.setCompany(companies.findById(r.getCompany().getId())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Company not found")));
        return roles.save(r);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public JobRole update(@PathVariable Long id, @RequestBody JobRole in) {
        JobRole r = one(id);
        r.setTitle(in.getTitle());
        r.setDescription(in.getDescription());
        r.setRequiredSkills(in.getRequiredSkills());
        r.setLocation(in.getLocation());
        r.setPackageLpa(in.getPackageLpa());
        r.setOpenings(in.getOpenings());
        r.setDeadline(in.getDeadline());
        r.setMinCgpa(in.getMinCgpa());
        r.setMinTenth(in.getMinTenth());
        r.setMinTwelfth(in.getMinTwelfth());
        r.setMinDiploma(in.getMinDiploma());
        r.setMaxActiveBacklogs(in.getMaxActiveBacklogs());
        r.setMaxTotalBacklogs(in.getMaxTotalBacklogs());
        r.setAllowedDepartments(in.getAllowedDepartments());
        r.setGraduationYears(in.getGraduationYears());
        r.setSelectionProcess(in.getSelectionProcess());
        r.setActive(in.isActive());
        return roles.save(r);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable Long id) {
        roles.delete(one(id));
    }
}
