
package com.placement.controller;

import com.placement.dto.AuthDtos.*;
import com.placement.entity.*;
import com.placement.repository.*;
import com.placement.security.JwtService;

import jakarta.validation.Valid;

import org.springframework.http.*;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final UserRepository users;
    private final StudentProfileRepository profiles;
    private final PasswordEncoder encoder;
    private final JwtService jwt;

    public AuthController(
            UserRepository u,
            StudentProfileRepository p,
            PasswordEncoder e,
            JwtService j
    ) {
        users = u;
        profiles = p;
        encoder = e;
        jwt = j;
    }

    // STUDENT REGISTRATION
    @PostMapping("/register")
    @Transactional
    public AuthResponse register(
            @Valid @RequestBody RegisterRequest r
    ) {

        String email = r.email().trim().toLowerCase(Locale.ROOT);
        String registrationNumber =
                r.registrationNumber().trim().toUpperCase(Locale.ROOT);

        if (users.existsByEmailIgnoreCase(email)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Email already registered"
            );
        }

        if (users.existsByRegistrationNumber(registrationNumber)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Registration number already registered"
            );
        }

        User user = new User();

        user.setFullName(r.fullName().trim());
        user.setEmail(email);
        user.setRegistrationNumber(registrationNumber);

        // Never save the original password.
        user.setPasswordHash(
                encoder.encode(r.password())
        );

        // Public registration always creates a STUDENT.
        user.setRole("STUDENT");

        user = users.save(user);

        StudentProfile profile = new StudentProfile();

        profile.setUser(user);
        profile.setPhone(r.phone());
        profile.setDepartment(r.department());
        profile.setGraduationYear(r.graduationYear());

        profiles.save(profile);

        return response(user);
    }

    // USER LOGIN
    @PostMapping("/login")
    public AuthResponse login(
            @Valid @RequestBody LoginRequest r
    ) {

        String email = r.email().trim().toLowerCase(Locale.ROOT);

        User user = users.findByEmailIgnoreCase(email)
                .filter(User::isActive)
                .filter(u -> encoder.matches(
                        r.password(),
                        u.getPasswordHash()
                ))
                .orElseThrow(() ->
                        new ResponseStatusException(
                                HttpStatus.UNAUTHORIZED,
                                "Invalid email or password"
                        )
                );

        return response(user);
    }

    // GENERATE JWT RESPONSE
    private AuthResponse response(User user) {

        StudentProfile profile = profiles
                .findByUserEmailIgnoreCase(user.getEmail())
                .orElse(null);

        String token = jwt.generate(
                user.getEmail(),
                user.getRole()
        );

        return new AuthResponse(
                token,
                "Bearer",
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole().toLowerCase(Locale.ROOT),
                user.getRegistrationNumber(),
                profile == null ? null : profile.getPhone(),
                profile == null ? null : profile.getDepartment(),
                profile == null ? null : profile.getGraduationYear()
        );
    }
}
