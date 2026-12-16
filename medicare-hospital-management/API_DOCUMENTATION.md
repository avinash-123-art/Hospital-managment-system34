# MediCare REST API Documentation

Base URL: `http://localhost:8080/api` (Spring Boot) or `/api` (Live Web Preview)

## 1. Dashboard
- `GET /api/dashboard` — Returns total active patients, active doctors, today's appointments, pending appointments, total bills, and pending payments.

## 2. Patients
- `GET /api/patients?q=Aarav` — Search patients by ID, name, phone, or email.
- `POST /api/patients` *(ADMIN, RECEPTIONIST)* — Register a new patient and auto-generate `PAT-YYYY-NNNN`.
  ```json
  {
    "fullName": "Aarav Sharma",
    "age": 42,
    "gender": "MALE",
    "phone": "+91 98111 22001",
    "email": "aarav.sharma@example.com",
    "address": "14 Lotus Residency, Bengaluru",
    "bloodGroup": "O+"
  }
  ```
- `PUT /api/patients/{id}` *(ADMIN, RECEPTIONIST)* — Update patient details.
- `PATCH /api/patients/{id}/status` *(ADMIN, RECEPTIONIST)* — Deactivate or reactivate a patient.
- `DELETE /api/patients/{id}` *(ADMIN only)* — Deletes only if no active appointments or unpaid bills exist (`409 Conflict` otherwise).

## 3. Doctors & Departments
- `GET /api/departments` — List all hospital departments.
- `POST /api/departments` *(ADMIN only)* — Create a new department.
- `GET /api/doctors` — List all doctors with schedules and consultation fees.
- `POST /api/doctors?departmentId=1` *(ADMIN only)* — Add a doctor to a department.

## 4. Appointments
- `GET /api/appointments` — List all appointments.
- `POST /api/appointments` — Book appointment (returns `409 Conflict` if doctor already booked at that date & time).
  ```json
  {
    "patientId": 1,
    "doctorId": 1,
    "departmentId": 1,
    "appointmentDate": "2026-12-17",
    "appointmentTime": "10:30",
    "reason": "Routine ECG checkup"
  }
  ```
- `PATCH /api/appointments/{id}/status` — Update status (`PENDING`, `CONFIRMED`, `COMPLETED`, `CANCELLED`).

## 5. Medical Records (RBAC Protected)
- `GET /api/medical-records?patientId=1` *(ADMIN, DOCTOR only — 403 for RECEPTIONIST)*
- `POST /api/medical-records` *(ADMIN, DOCTOR only)* — Store diagnosis, symptoms, clinical notes, vitals, and prescription.

## 6. Billing & Payments
- `GET /api/bills` — List all invoices and payment records.
- `POST /api/bills` *(ADMIN, RECEPTIONIST)* — Generate invoice (`totalAmount = consultationFee + serviceCharges`).
- `POST /api/bills/{id}/payments` *(ADMIN, RECEPTIONIST)* — Record payment (`CASH`, `CARD`, `UPI`, `INSURANCE`) and update `PAID` / `PARTIAL` status.
