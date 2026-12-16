package com.medicare.controller;

import com.medicare.dto.BillRequest;
import com.medicare.dto.PaymentRequest;
import com.medicare.entity.Bill;
import com.medicare.service.BillingService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bills")
public class BillingController {
    private final BillingService billingService;

    public BillingController(BillingService billingService) {
        this.billingService = billingService;
    }

    @GetMapping
    public List<Bill> list() {
        return billingService.findAllBills();
    }

    @GetMapping("/{id}")
    public Bill getOne(@PathVariable Long id) {
        return billingService.findBillById(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPTIONIST')")
    public Bill create(@Valid @RequestBody BillRequest request) {
        return billingService.generateBill(request);
    }

    @PostMapping("/{id}/payments")
    @PreAuthorize("hasAnyRole('ADMIN', 'RECEPTIONIST')")
    public Bill recordPayment(@PathVariable Long id,
                              @Valid @RequestBody PaymentRequest request,
                              Authentication authentication) {
        return billingService.recordPayment(id, request, authentication.getName());
    }
}
