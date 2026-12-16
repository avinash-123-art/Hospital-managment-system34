package com.medicare.controller;

import com.medicare.entity.Department;
import com.medicare.entity.Doctor;
import com.medicare.service.DoctorService;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api")
public class DoctorController {
    private final DoctorService doctorService;

    public DoctorController(DoctorService doctorService) {
        this.doctorService = doctorService;
    }

    @GetMapping("/departments")
    public List<Department> listDepartments() {
        return doctorService.findAllDepartments();
    }

    @PostMapping("/departments")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public Department createDepartment(@RequestBody Department dept) {
        return doctorService.createDepartment(dept);
    }

    @GetMapping("/doctors")
    public List<Doctor> listDoctors() {
        return doctorService.findAllDoctors();
    }

    @PostMapping("/doctors")
    @ResponseStatus(HttpStatus.CREATED)
    @PreAuthorize("hasRole('ADMIN')")
    public Doctor createDoctor(@RequestBody Doctor doctor, @RequestParam Long departmentId) {
        return doctorService.saveDoctor(doctor, departmentId);
    }
}
