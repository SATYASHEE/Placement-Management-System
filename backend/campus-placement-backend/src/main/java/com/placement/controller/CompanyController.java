package com.placement.controller;

import com.placement.entity.Company;
import com.placement.repository.CompanyRepository;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import org.springframework.http.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/companies")
public class CompanyController {
    private final CompanyRepository repo;

    public CompanyController(CompanyRepository r) {
        repo = r;
    }

    @GetMapping
    public java.util.List<Company> all() {
        return repo.findAll();
    }

    @GetMapping("/{id}")
    public Company one(@PathVariable Long id) {
        return repo.findById(id).orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
    }

    @PostMapping
    @PreAuthorize("hasRole('ADMIN')")
    public Company create(@RequestBody Company c) {
        c.setActive(true);
        return repo.save(c);
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public Company update(@PathVariable Long id, @RequestBody Company c) {
        Company old = one(id);
        old.setName(c.getName());
        old.setLogoText(c.getLogoText());
        old.setLogoColor(c.getLogoColor());
        old.setIndustry(c.getIndustry());
        old.setWebsite(c.getWebsite());
        old.setLocation(c.getLocation());
        old.setHrEmail(c.getHrEmail());
        old.setDescription(c.getDescription());
        old.setActive(c.isActive());
        return repo.save(old);
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public void delete(@PathVariable Long id) {
        repo.delete(one(id));
    }
}
