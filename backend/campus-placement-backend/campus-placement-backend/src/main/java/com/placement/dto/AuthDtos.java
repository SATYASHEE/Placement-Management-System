
package com.placement.dto;

import jakarta.validation.constraints.*;

public class AuthDtos {

    public record RegisterRequest(

        @NotBlank
        String fullName,

        @Email
        @NotBlank
        String email,

        @NotBlank
        String registrationNumber,

        @NotBlank
        @Size(min = 8, max = 72)
        String password,

        @NotBlank
        @Pattern(regexp = "^[0-9]{10}$",
                 message = "Phone number must contain 10 digits")
        String phone,

        @NotBlank
        String department,

        @NotNull
        @Min(2020)
        @Max(2100)
        Integer graduationYear

    ) {}

    public record LoginRequest(

        @Email
        @NotBlank
        String email,

        @NotBlank
        String password

    ) {}

    public record AuthResponse(

        String token,

        String tokenType,

        long userId,

        String fullName,

        String email,

        String role,

        String registrationNumber,

        String phone,

        String department,

        Integer graduationYear

    ) {}
}
