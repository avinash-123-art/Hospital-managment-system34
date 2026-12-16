package com.medicare.repository;

import com.medicare.entity.Appointment;
import com.medicare.entity.AppointmentStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDate;
import java.util.List;

public interface AppointmentRepository extends JpaRepository<Appointment, Long> {
    boolean existsByDoctorIdAndAppointmentDateAndAppointmentTimeAndStatusNot(
            Long doctorId, LocalDate appointmentDate, String appointmentTime, AppointmentStatus excludedStatus);

    long countByAppointmentDateAndStatusNot(LocalDate date, AppointmentStatus excludedStatus);

    long countByStatus(AppointmentStatus status);

    boolean existsByPatientIdAndStatusIn(Long patientId, List<AppointmentStatus> statuses);

    List<Appointment> findByDoctorIdAndAppointmentDateAndStatusNot(
            Long doctorId, LocalDate appointmentDate, AppointmentStatus excludedStatus);
}
