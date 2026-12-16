package com.medicare.controller;

import com.medicare.dto.MedicalRecordRequest;
import com.medicare.entity.MedicalRecord;
import com.medicare.service.MedicalRecordService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/medical-records")
@PreAuthorize("hasAnyRole('ADMIN', 'DOCTOR')")
public class MedicalRecordController {
    private final MedicalRecordService medicalRecordService;

    public MedicalRecordController(MedicalRecordService medicalRecordService) {
        this.medicalRecordService = medicalRecordService;
    }

    @GetMapping
    public List<MedicalRecord> list(@RequestParam(required = false) Long patientId) {
        return medicalRecordService.findAll(patientId);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public MedicalRecord create(@Valid @RequestBody MedicalRecordRequest request) {
        return medicalRecordService.createRecord(request);
    }
}
