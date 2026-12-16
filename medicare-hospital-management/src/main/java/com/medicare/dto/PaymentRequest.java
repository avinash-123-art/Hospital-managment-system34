package com.medicare.dto;

import com.medicare.entity.PaymentMethod;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotNull;
import java.math.BigDecimal;

public record PaymentRequest(
        @NotNull @DecimalMin("1.00") BigDecimal amount,
        @NotNull PaymentMethod paymentMethod,
        String referenceNumber
) {}
