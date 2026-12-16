package com.medicare.service;

import com.medicare.dto.MedicalRecordRequest;
import com.medicare.entity.Appointment;
import com.medicare.entity.Doctor;
import com.medicare.entity.MedicalRecord;
import com.medicare.entity.Patient;
import com.medicare.exception.ResourceNotFoundException;
import com.medicare.repository.AppointmentRepository;
import com.medicare.repository.DoctorRepository;
import com.medicare.repository.MedicalRecordRepository;
import com.medicare.repository.PatientRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@Transactional
public class MedicalRecordService {
    private final MedicalRecordRepository medicalRecordRepository;
    private final PatientRepository patientRepository;
    private final DoctorRepository doctorRepository;
    private final AppointmentRepository appointmentRepository;

    public MedicalRecordService(MedicalRecordRepository medicalRecordRepository,
                                PatientRepository patientRepository,
                                DoctorRepository doctorRepository,
                                AppointmentRepository appointmentRepository) {
        this.medicalRecordRepository = medicalRecordRepository;
        this.patientRepository = patientRepository;
        this.doctorRepository = doctorRepository;
        this.appointmentRepository = appointmentRepository;
    }

    public List<MedicalRecord> findAll(Long patientId) {
        if (patientId != null) {
            return medicalRecordRepository.findByPatientIdOrderByVisitDateDesc(patientId);
        }
        return medicalRecordRepository.findAll();
    }

    public MedicalRecord createRecord(MedicalRecordRequest req) {
        Patient patient = patientRepository.findById(req.patientId())
                .orElseThrow(() -> new ResourceNotFoundException("Patient not found: " + req.patientId()));
        Doctor doctor = doctorRepository.findById(req.doctorId())
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found: " + req.doctorId()));

        MedicalRecord record = new MedicalRecord();
        record.setPatient(patient);
        record.setDoctor(doctor);
        if (req.appointmentId() != null) {
            Appointment appt = appointmentRepository.findById(req.appointmentId()).orElse(null);
            record.setAppointment(appt);
        }
        record.setVisitDate(req.visitDate() != null ? req.visitDate() : LocalDate.now());
        record.setDiagnosis(req.diagnosis().trim());
        record.setSymptoms(req.symptoms());
        record.setClinicalNotes(req.clinicalNotes().trim());
        record.setPrescription(req.prescription());
        record.setVitals(req.vitals());
        return medicalRecordRepository.save(record);
    }
}
