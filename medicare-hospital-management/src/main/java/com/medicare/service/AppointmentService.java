package com.medicare.service;

import com.medicare.dto.AppointmentRequest;
import com.medicare.entity.*;
import com.medicare.exception.ConflictException;
import com.medicare.exception.ResourceNotFoundException;
import com.medicare.repository.AppointmentRepository;
import com.medicare.repository.DepartmentRepository;
import com.medicare.repository.DoctorRepository;
import com.medicare.repository.PatientRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@Transactional
public class AppointmentService {
    private final AppointmentRepository appointmentRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final DepartmentRepository departmentRepository;

    public AppointmentService(AppointmentRepository appointmentRepository,
                              PatientRepository patientRepository,
                              DoctorRepository doctorRepository,
                              DepartmentRepository departmentRepository) {
        this.appointmentRepository = appointmentRepository;
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
        this.departmentRepository = departmentRepository;
    }

    public List<Appointment> findAll() {
        return appointmentRepository.findAll();
    }

    public Appointment bookAppointment(AppointmentRequest req) {
        Patient patient = patientRepository.findById(req.patientId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found: " + req.patientId()));
        if (!patient.isActive()) {
            throw new ConflictException("Cannot book appointment for an inactive patient.");
        }

        Doctor doctor = doctorRepository.findById(req.doctorId())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found: " + req.doctorId()));
        if (!doctor.isActive()) {
            throw new ConflictException("Selected doctor is currently unavailable.");
        }

        Department dept = req.departmentId() != null
                ? departmentRepository.findById(req.departmentId())
                        .orElseThrow(() -> new ResourceNotFoundException("Department not found"))
                : doctor.getDepartment();

        boolean slotConflict = appointmentRepository.existsByDoctorIdAndAppointmentDateAndAppointmentTimeAndStatusNot(
                doctor.getId(), req.appointmentDate(), req.appointmentTime().trim(), AppointmentStatus.CANCELLED);

        if (slotConflict) {
            throw new ConflictException(
                    "Scheduling conflict: " + doctor.getFullName() + " is already booked on " +
                    req.appointmentDate() + " at " + req.appointmentTime());
        }

        Appointment appt = new Appointment();
        long seq = appointmentRepository.count() + 1;
        appt.setAppointmentCode(String.format("APT-%d-%04d", LocalDate.now().getYear(), seq));
        appt.setPatient(patient);
        appt.setDoctor(doctor);
        appt.setDepartment(dept);
        appt.setAppointmentDate(req.appointmentDate());
        appt.setAppointmentTime(req.appointmentTime().trim());
        appt.setReason(req.reason().trim());
        appt.setStatus(AppointmentStatus.PENDING);

        return appointmentRepository.save(appt);
    }

    public Appointment updateStatus(Long id, AppointmentStatus newStatus) {
        Appointment appt = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Appointment not found: " + id));
        appt.setStatus(newStatus);
        return appointmentRepository.save(appt);
    }
}
