package com.medicare.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.time.LocalDate;

public record MedicalRecordRequest(
        @NotNull Long patientId,
        @NotNull Long doctorId,
        Long appointmentId,
        LocalDate visitDate,
        @NotBlank String diagnosis,
        String symptoms,
        @NotBlank String clinicalNotes,
        String prescription,
        String vitals
) {}
