package com.medicare;

import com.medicare.dto.AppointmentRequest;
import com.medicare.entity.*;
import com.medicare.exception.ConflictException;
import com.medicare.repository.*;
import com.medicare.service.AppointmentService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AppointmentServiceTest {

    @Mock private AppointmentRepository appointmentRepository;
    @Mock private PatientRepository patientRepository;
    @Mock private DoctorRepository doctorRepository;
    @Mock private DepartmentRepository departmentRepository;

    @InjectMocks private AppointmentService appointmentService;

    @Test
    void bookAppointment_throwsConflictWhenDoctorSlotAlreadyBooked() {
        Patient patient = new Patient();
        patient.setId(1L);
        patient.setActive(true);

        Department dept = new Department();
        dept.setId(1L);

        Doctor doctor = new Doctor();
        doctor.setId(1L);
        doctor.setFullName("Dr. Arvind Nair");
        doctor.setActive(true);
        doctor.setDepartment(dept);

        LocalDate date = LocalDate.now().plusDays(1);
        AppointmentRequest request = new AppointmentRequest(1L, 1L, 1L, date, "10:00", "Follow-up");

        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(doctorRepository.findById(1L)).thenReturn(Optional.of(doctor));
        when(departmentRepository.findById(1L)).thenReturn(Optional.of(dept));
        when(appointmentRepository.existsByDoctorIdAndAppointmentDateAndAppointmentTimeAndStatusNot(
                1L, date, "10:00", AppointmentStatus.CANCELLED)).thenReturn(true);

        assertThrows(ConflictException.class, () -> appointmentService.bookAppointment(request));
    }

    @Test
    void bookAppointment_succeedsWhenSlotIsFree() {
        Patient patient = new Patient();
        patient.setId(1L);
        patient.setActive(true);

        Department dept = new Department();
        dept.setId(1L);

        Doctor doctor = new Doctor();
        doctor.setId(1L);
        doctor.setFullName("Dr. Arvind Nair");
        doctor.setActive(true);
        doctor.setDepartment(dept);

        LocalDate date = LocalDate.now().plusDays(1);
        AppointmentRequest request = new AppointmentRequest(1L, 1L, 1L, date, "10:30", "Routine Checkup");

        when(patientRepository.findById(1L)).thenReturn(Optional.of(patient));
        when(doctorRepository.findById(1L)).thenReturn(Optional.of(doctor));
        when(departmentRepository.findById(1L)).thenReturn(Optional.of(dept));
        when(appointmentRepository.existsByDoctorIdAndAppointmentDateAndAppointmentTimeAndStatusNot(
                1L, date, "10:30", AppointmentStatus.CANCELLED)).thenReturn(false);
        when(appointmentRepository.count()).thenReturn(0L);
        when(appointmentRepository.save(any(Appointment.class))).thenAnswer(inv -> inv.getArgument(0));

        Appointment saved = appointmentService.bookAppointment(request);
        assertEquals("10:30", saved.getAppointmentTime());
        assertEquals(AppointmentStatus.PENDING, saved.getStatus());
    }
}
