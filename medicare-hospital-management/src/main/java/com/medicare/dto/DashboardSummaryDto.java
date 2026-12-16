package com.medicare.dto;

import java.math.BigDecimal;

public record DashboardSummaryDto(
        long totalPatients,
        long totalDoctors,
        long todaysAppointments,
        long pendingAppointments,
        long totalBillsCount,
        BigDecimal pendingPaymentsAmount
) {}
