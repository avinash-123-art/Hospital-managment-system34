package com.medicare.repository;

import com.medicare.entity.Patient;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;

public interface PatientRepository extends JpaRepository<Patient, Long> {
    long countByActiveTrue();

    @Query("SELECT p FROM Patient p WHERE LOWER(p.fullName) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "OR LOWER(p.patientCode) LIKE LOWER(CONCAT('%', :q, '%')) " +
           "OR LOWER(p.phone) LIKE LOWER(CONCAT('%', :q, '%'))")
    List<Patient> searchPatients(@Param("q") String query);
}
