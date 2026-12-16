package com.medicare.dto;

import jakarta.validation.constraints.*;

public record PatientRequest(
        @NotBlank(message = "Full name is required")
        @Size(max = 100)
        String fullName,

        @NotNull @Min(0) @Max(130)
        Integer age,

        @NotBlank
        String gender,

        @NotBlank(message = "Phone number is required")
        String phone,

        @Email(message = "Invalid email format")
        String email,

        String address,
        String bloodGroup
) {}
