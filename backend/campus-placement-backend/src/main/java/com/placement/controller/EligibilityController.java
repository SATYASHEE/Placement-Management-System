package com.placement.controller;

import com.placement.entity.*;
import com.placement.repository.*;
import org.springframework.http.*;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.math.BigDecimal;
import java.util.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/eligibility")
public class EligibilityController {
    private final StudentProfileRepository profiles;
    private final JobRoleRepository roles;

    public EligibilityController(StudentProfileRepository p, JobRoleRepository r) {
        profiles = p;
        roles = r;
    }

    @GetMapping("/job-roles/{id}")
    public Map<String, Object> evaluate(@PathVariable Long id, Authentication auth) {
        StudentProfile p = profiles.findByUserEmailIgnoreCase(auth.getName())
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Profile not found"));
        JobRole r = roles.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Role not found"));
        List<Map<String, Object>> checks = new ArrayList<>();
        check(checks, "cgpa", "CGPA", r.getMinCgpa(), p.getCgpa());
        check(checks, "tenth", "10th percentage", r.getMinTenth(), p.getTenthPercentage());
        check(checks, "twelfth", "12th percentage", r.getMinTwelfth(), p.getTwelfthPercentage());
        if (r.getMinDiploma() != null)
            check(checks, "diploma", "Diploma percentage", r.getMinDiploma(), p.getDiplomaPercentage());
        boolean backlogs = p.getActiveBacklogs() != null
                && p.getActiveBacklogs() <= (r.getMaxActiveBacklogs() == null ? 0 : r.getMaxActiveBacklogs());
        checks.add(Map.of("key", "activeBacklogs", "label", "Active backlogs", "required",
                r.getMaxActiveBacklogs() == null ? 0 : r.getMaxActiveBacklogs(), "actual",
                p.getActiveBacklogs() == null ? "Not provided" : p.getActiveBacklogs(), "passed", backlogs));
        boolean profileComplete = p.getCgpa() != null && p.getTenthPercentage() != null
                && p.getTwelfthPercentage() != null && p.getPhone() != null && p.getDepartment() != null
                && p.getGraduationYear() != null;
        boolean ok = profileComplete && checks.stream().allMatch(c -> Boolean.TRUE.equals(c.get("passed")));
        return Map.of("eligible", ok, "profileComplete", profileComplete, "checks", checks, "reasons",
                checks.stream().filter(c -> !Boolean.TRUE.equals(c.get("passed")))
                        .map(c -> c.get("label") + " requirement not met").toList());
    }

    private void check(List<Map<String, Object>> out, String key, String label, BigDecimal req, BigDecimal actual) {
        if (req == null)
            return;
        boolean pass = actual != null && actual.compareTo(req) >= 0;
        Map<String, Object> m = new LinkedHashMap<>();
        m.put("key", key);
        m.put("label", label);
        m.put("required", req);
        m.put("actual", actual == null ? "Not provided" : actual);
        m.put("passed", pass);
        out.add(m);
    }
}
