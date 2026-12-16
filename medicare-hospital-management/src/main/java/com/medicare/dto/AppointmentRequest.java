package com.medicare.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record AppointmentRequest(
        @NotNull Long patientId,
        @NotNull Long doctorId,
        Long departmentId,
        @NotNull LocalDate appointmentDate,
        @NotBlank String appointmentTime,
        @NotBlank String reason
) {}
