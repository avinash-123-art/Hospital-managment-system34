package com.medicare.service;

import com.medicare.dto.BillRequest;
import com.medicare.dto.PaymentRequest;
import com.medicare.entity.*;
import com.medicare.exception.ConflictException;
import com.medicare.exception.ResourceNotFoundException;
import com.medicare.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Service
@Transactional
public class BillingService {
    private final BillRepository billRepository;
    private final PaymentRepository paymentRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final UserRepository userRepository;

    public BillingService(BillRepository billRepository,
                          PaymentRepository paymentRepository,
                          PatientRepository patientRepository,
                          DoctorRepository doctorRepository,
                          UserRepository userRepository) {
        this.billRepository = billRepository;
        this.paymentRepository = paymentRepository;
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
        this.userRepository = userRepository;
    }

    public List<Bill> findAllBills() {
        return billRepository.findAll();
    }

    public Bill findBillById(Long id) {
        return billRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Invoice not found: " + id));
    }

    public Bill generateBill(BillRequest req) {
        Patient patient = patientRepository.findById(req.patientId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found: " + req.patientId()));

        Bill bill = new Bill();
        long seq = billRepository.count() + 1;
        bill.setInvoiceNumber(String.format("INV-%d-%04d", LocalDate.now().getYear(), seq));
        bill.setPatient(patient);
        if (req.doctorId() != null) {
            Doctor doc = doctorRepository.findById(req.doctorId()).orElse(null);
            bill.setDoctor(doc);
        }
        bill.setConsultationFee(req.consultationFee());
        bill.setServiceCharges(req.serviceCharges());
        bill.setServiceDetails(req.serviceDetails());
        bill.setTotalAmount(req.consultationFee().add(req.serviceCharges()));
        bill.setPaidAmount(BigDecimal.ZERO);
        bill.setStatus(BillStatus.PENDING);
        bill.setIssuedDate(LocalDate.now());
        bill.setNotes(req.notes());
        return billRepository.save(bill);
    }

    public Bill recordPayment(Long billId, PaymentRequest req, String actorEmail) {
        Bill bill = findBillById(billId);
        BigDecimal remaining = bill.getTotalAmount().subtract(bill.getPaidAmount());
        if (remaining.compareTo(BigDecimal.ZERO) <= 0) {
            throw new ConflictException("Invoice is already paid in full.");
        }
        if (req.amount().compareTo(remaining) > 0) {
            throw new IllegalArgumentException("Payment exceeds remaining invoice balance of " + remaining);
        }

        User actor = userRepository.findByEmailIgnoreCase(actorEmail)
                .orElseThrow(() -> new ResourceNotFoundException("User not found: " + actorEmail));

        Payment payment = new Payment();
        payment.setBill(bill);
        payment.setAmount(req.amount());
        payment.setPaymentMethod(req.paymentMethod());
        payment.setReferenceNumber(req.referenceNumber());
        payment.setRecordedByUser(actor);
        paymentRepository.save(payment);

        BigDecimal newPaid = bill.getPaidAmount().add(req.amount());
        bill.setPaidAmount(newPaid);
        bill.setStatus(newPaid.compareTo(bill.getTotalAmount()) >= 0 ? BillStatus.PAID : BillStatus.PARTIAL);
        return billRepository.save(bill);
    }
}
