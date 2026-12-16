package com.medicare.config;

import com.medicare.entity.*;
import com.medicare.repository.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.math.BigDecimal;
import java.time.LocalDate;

@Configuration
public class DataSeeder {

    @Value("${medicare.seed.admin-password:}")
    private String adminPassword;

    @Bean
    CommandLineRunner seedDatabase(
            UserRepository userRepo,
            DepartmentRepository deptRepo,
            DoctorRepository doctorRepo,
            PatientRepository patientRepo,
            PasswordEncoder passwordEncoder
    ) {
        return args -> {
            if (deptRepo.count() == 0) {
                Department cardio = new Department();
                cardio.setName("Cardiology");
                cardio.setCode("CARD");
                cardio.setDescription("Cardiac diagnostics and heart care");
                cardio.setFloorLocation("2nd Floor - Wing A");
                deptRepo.save(cardio);

                Department genMed = new Department();
                genMed.setName("General Medicine");
                genMed.setCode("GENM");
                genMed.setDescription("Primary outpatient care");
                genMed.setFloorLocation("1st Floor - Wing B");
                deptRepo.save(genMed);

                Doctor d1 = new Doctor();
                d1.setDoctorCode("DOC-101");
                d1.setFullName("Dr. Arvind Nair");
                d1.setEmail("arvind.nair@medicare.local");
                d1.setPhone("+91 98450 11201");
                d1.setDepartment(cardio);
                d1.setSpecialization("Interventional Cardiology");
                d1.setQualification("MD, DM");
                d1.setConsultationFee(new BigDecimal("900.00"));
                d1.setAvailableDays("Mon,Tue,Wed,Thu,Fri");
                d1.setTimeSlots("09:00,09:30,10:00,10:30,11:00,14:00,14:30");
                doctorRepo.save(d1);
            }

            if (patientRepo.count() == 0) {
                Patient p = new Patient();
                p.setPatientCode("PAT-2026-0001");
                p.setFullName("Aarav Sharma");
                p.setAge(42);
                p.setGender("MALE");
                p.setPhone("+91 98111 22001");
                p.setEmail("aarav.sharma@example.com");
                p.setAddress("14 Lotus Residency, Bengaluru");
                p.setBloodGroup("O+");
                p.setRegistrationDate(LocalDate.now());
                patientRepo.save(p);
            }

            if (userRepo.count() == 0 && adminPassword != null && !adminPassword.isBlank()) {
                User admin = new User();
                admin.setFullName("Hospital Administrator");
                admin.setEmail("admin@medicare.local");
                admin.setPasswordHash(passwordEncoder.encode(adminPassword));
                admin.setRole(Role.ADMIN);
                userRepo.save(admin);
            }
        };
    }
}
