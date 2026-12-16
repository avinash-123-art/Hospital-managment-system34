package com.medicare.controller;

import com.medicare.dto.DashboardSummaryDto;
import com.medicare.entity.AppointmentStatus;
import com.medicare.entity.Bill;
import com.medicare.entity.BillStatus;
import com.medicare.repository.AppointmentRepository;
import com.medicare.repository.BillRepository;
import com.medicare.repository.DoctorRepository;
import com.medicare.repository.PatientRepository;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.math.BigDecimal;
import java.time.LocalDate;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final AppointmentRepository appointmentRepository;
    private final BillRepository billRepository;

    public DashboardController(PatientRepository patientRepository,
                               DoctorRepository doctorRepository,
                               AppointmentRepository appointmentRepository,
                               BillRepository billRepository) {
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
        this.appointmentRepository = appointmentRepository;
        this.billRepository = billRepository;
    }

    @GetMapping
    public DashboardSummaryDto getSummary() {
        long totalPatients = patientRepository.countByActiveTrue();
        long totalDoctors = doctorRepository.countByActiveTrue();
        long todaysAppointments = appointmentRepository.countByAppointmentDateAndStatusNot(
                LocalDate.now(), AppointmentStatus.CANCELLED);
        long pendingAppointments = appointmentRepository.countByStatus(AppointmentStatus.PENDING);
        long totalBills = billRepository.count();

        BigDecimal pendingPayments = billRepository.findByStatusNot(BillStatus.PAID).stream()
                .map(b -> b.getTotalAmount().subtract(b.getPaidAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        return new DashboardSummaryDto(
                totalPatients, totalDoctors, todaysAppointments, pendingAppointments, totalBills, pendingPayments);
    }
}
