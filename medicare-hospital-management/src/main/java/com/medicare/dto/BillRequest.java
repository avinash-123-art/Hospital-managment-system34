package com.medicare.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record BillRequest(
        @NotNull Long patientId,
        Long doctorId,
        Long appointmentId,
        @NotNull @DecimalMin("0.00") BigDecimal consultationFee,
        @NotNull @DecimalMin("0.00") BigDecimal serviceCharges,
        String serviceDetails,
        String notes
) {}
