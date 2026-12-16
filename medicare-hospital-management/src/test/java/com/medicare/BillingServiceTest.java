package com.medicare;

import com.medicare.dto.BillRequest;
import com.medicare.entity.Bill;
import com.medicare.entity.BillStatus;
import com.medicare.entity.Patient;
import com.medicare.repository.*;
import com.medicare.service.BillingService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.math.BigDecimal;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BillingServiceTest {

    @Mock private BillRepository billRepository;
    @Mock private PaymentRepository paymentRepository;
    @Mock private PatientRepository patientRepository;
    @Mock private DoctorRepository doctorRepository;
    @Mock private UserRepository userRepository;

    @InjectMocks private BillingService billingService;

    @Test
    void generateBill_calculatesConsultationPlusServiceCharges() {
        Patient patient = new Patient();
        patient.setId(1L);

        BillRequest req = new BillRequest(
                1L, null, null,
                new BigDecimal("800.00"),
                new BigDecimal("450.00"),
                "ECG + CBC Panel",
                "Outpatient visit"
        );

        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(billRepository.count()).thenReturn(2L);
        when(billRepository.save(any(Bill.class))).thenAnswer(inv -> inv.getArgument(0));

        Bill bill = billingService.generateBill(req);
        assertEquals(new BigDecimal("1250.00"), bill.getTotalAmount());
        assertEquals(BillStatus.PENDING, bill.getStatus());
    }
}
