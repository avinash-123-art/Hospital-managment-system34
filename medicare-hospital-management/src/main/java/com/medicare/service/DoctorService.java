package com.medicare.service;

import com.medicare.entity.Department;
import com.medicare.entity.Doctor;
import com.medicare.exception.ConflictException;
import com.medicare.exception.ResourceNotFoundException;
import com.medicare.repository.DepartmentRepository;
import com.medicare.repository.DoctorRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@Transactional
public class DoctorService {
    private final DoctorRepository doctorRepository;
    private final DepartmentRepository departmentRepository;

    public DoctorService(DoctorRepository doctorRepository, DepartmentRepository departmentRepository) {
        this.doctorRepository = doctorRepository;
        this.departmentRepository = departmentRepository;
    }

    public List<Doctor> findAllDoctors() {
        return doctorRepository.findAll();
    }

    public List<Department> findAllDepartments() {
        return departmentRepository.findAll();
    }

    public Doctor findDoctorById(Long id) {
        return doctorRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Doctor not found with ID: " + id));
    }

    public Department createDepartment(Department dept) {
        if (departmentRepository.existsByCodeIgnoreCase(dept.getCode())) {
            throw new ConflictException("Department code already exists: " + dept.getCode());
        }
        dept.setCode(dept.getCode().trim().toUpperCase());
        return departmentRepository.save(dept);
    }

    public Doctor saveDoctor(Doctor doctor, Long departmentId) {
        Department dept = departmentRepository.findById(departmentId)
                .orElseThrow(() -> new ResourceNotFoundException("Department not found: " + departmentId));
        doctor.setDepartment(dept);
        if (doctor.getDoctorCode() == null || doctor.getDoctorCode().isBlank()) {
            doctor.setDoctorCode("DOC-" + (101 + doctorRepository.count()));
        }
        return doctorRepository.save(doctor);
    }
}
