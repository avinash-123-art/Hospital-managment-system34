package com.medicare.repository;

import com.medicare.entity.Bill;
import com.medicare.entity.BillStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface BillRepository extends JpaRepository<Bill, Long> {
    boolean existsByPatientIdAndStatusNot(Long patientId, BillStatus status);
    List<Bill> findByStatusNot(BillStatus status);
}
