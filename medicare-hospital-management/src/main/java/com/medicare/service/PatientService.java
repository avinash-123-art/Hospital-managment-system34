package com.medicare.service;

import com.medicare.dto.PatientRequest;
import com.medicare.entity.AppointmentStatus;
import com.medicare.entity.BillStatus;
import com.medicare.entity.Patient;
import com.medicare.exception.ConflictException;
import com.medicare.exception.ResourceNotFoundException;
import com.medicare.repository.AppointmentRepository;
import com.medicare.repository.BillRepository;
import com.medicare.repository.PatientRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@Transactional
public class PatientService {
    private final PatientRepository patientRepository;
    private final AppointmentRepository appointmentRepository;
    private final BillRepository billRepository;

    public PatientService(PatientRepository patientRepository,
                          AppointmentRepository appointmentRepository,
                          BillRepository billRepository) {
        this.patientRepository = patientRepository;
        this.appointmentRepository = appointmentRepository;
        this.billRepository = billRepository;
    }

    public List<Patient> findAll(String query) {
        if (query != null && !query.isBlank()) {
            return patientRepository.searchPatients(query.trim());
        }
        return patientRepository.findAll();
    }

    public Patient findById(Long id) {
        return patientRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found with ID: " + id));
    }

    public Patient createPatient(PatientRequest req) {
        Patient patient = new Patient();
        long nextSeq = patientRepository.count() + 1;
        patient.setPatientCode(String.format("PAT-%d-%04d", LocalDate.now().getYear(), nextSeq));
        patient.setFullName(req.fullName().trim());
        patient.setAge(req.age());
        patient.setGender(req.gender().trim().toUpperCase());
        patient.setPhone(req.phone().trim());
        patient.setEmail(req.email() != null ? req.email().trim().toLowerCase() : null);
        patient.setAddress(req.address() != null ? req.address().trim() : "Not provided");
        patient.setBloodGroup(req.bloodGroup() != null ? req.bloodGroup().trim().toUpperCase() : "O+");
        patient.setRegistrationDate(LocalDate.now());
        patient.setActive(true);
        return patientRepository.save(patient);
    }

    public Patient updatePatient(Long id, PatientRequest req) {
        Patient patient = findById(id);
        patient.setFullName(req.fullName().trim());
        patient.setAge(req.age());
        patient.setGender(req.gender().trim().toUpperCase());
        patient.setPhone(req.phone().trim());
        patient.setEmail(req.email() != null ? req.email().trim().toLowerCase() : null);
        patient.setAddress(req.address() != null ? req.address().trim() : patient.getAddress());
        if (req.bloodGroup() != null) {
            patient.setBloodGroup(req.bloodGroup().trim().toUpperCase());
        }
        return patientRepository.save(patient);
    }

    public Patient setActive(Long id, boolean active) {
        Patient patient = findById(id);
        patient.setActive(active);
        return patientRepository.save(patient);
    }

    public void deleteSafely(Long id) {
        Patient patient = findById(id);
        boolean hasOpenAppointments = appointmentRepository.existsByPatientIdAndStatusIn(
                id, List.of(AppointmentStatus.PENDING, AppointmentStatus.CONFIRMED));
        boolean hasUnpaidBills = billRepository.existsByPatientIdAndStatusNot(id, BillStatus.PAID);
        if (hasOpenAppointments || hasUnpaidBills) {
            throw new ConflictException(
                    "Cannot delete patient with open appointments or unpaid bills. Deactivate instead.");
        }
        patientRepository.delete(patient);
    }
}
