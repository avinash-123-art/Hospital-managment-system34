package com.medicare.controller;

import com.medicare.dto.DashboardSummaryDto;
import com.medicare.entity.AppointmentStatus;
import com.medicare.entity.BillStatus;
import com.medicare.repository.AppointmentRepository;
import com.medicare.repository.BillRepository;
import com.medicare.repository.DoctorRepository;
import com.medicare.repository.PatientRepository;
import com.medicare.service.AppointmentService;
import com.medicare.service.BillingService;
import com.medicare.service.DoctorService;
import com.medicare.service.PatientService;
import org.springframework.stereotype.Controller;
import org.springframework.ui.Model;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;

import java.math.BigDecimal;
import java.time.LocalDate;

@Controller
public class WebViewController {

    private final PatientService patientService;
    private final DoctorService doctorService;
    private final AppointmentService appointmentService;
    private final BillingService billingService;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final AppointmentRepository appointmentRepository;
    private final BillRepository billRepository;

    public WebViewController(PatientService patientService,
                             DoctorService doctorService,
                             AppointmentService appointmentService,
                             BillingService billingService,
                             PatientRepository patientRepository,
                             DoctorRepository doctorRepository,
                             AppointmentRepository appointmentRepository,
                             BillRepository billRepository) {
        this.patientService = patientService;
        this.doctorService = doctorService;
        this.appointmentService = appointmentService;
        this.billingService = billingService;
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
        this.appointmentRepository = appointmentRepository;
        this.billRepository = billRepository;
    }

    @GetMapping("/login")
    public String login() {
        return "login";
    }

    @GetMapping({"/", "/dashboard"})
    public String dashboard(Model model) {
        BigDecimal pending = billRepository.findByStatusNot(BillStatus.PAID).stream()
                .map(b -> b.getTotalAmount().subtract(b.getPaidAmount()))
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        DashboardSummaryDto summary = new DashboardSummaryDto(
                patientRepository.countByActiveTrue(),
                doctorRepository.countByActiveTrue(),
                appointmentRepository.countByAppointmentDateAndStatusNot(LocalDate.now(), AppointmentStatus.CANCELLED),
                appointmentRepository.countByStatus(AppointmentStatus.PENDING),
                billRepository.count(),
                pending
        );
        model.addAttribute("summary", summary);
        model.addAttribute("appointments", appointmentService.findAll());
        return "dashboard";
    }

    @GetMapping("/patients")
    public String patients(@RequestParam(required = false) String q, Model model) {
        model.addAttribute("patients", patientService.findAll(q));
        model.addAttribute("query", q);
        return "patients";
    }

    @GetMapping("/appointments")
    public String appointments(Model model) {
        model.addAttribute("appointments", appointmentService.findAll());
        model.addAttribute("patients", patientService.findAll(null));
        model.addAttribute("doctors", doctorService.findAllDoctors());
        return "appointments";
    }

    @GetMapping("/billing")
    public String billing(Model model) {
        model.addAttribute("bills", billingService.findAllBills());
        model.addAttribute("patients", patientService.findAll(null));
        return "billing";
    }
}
