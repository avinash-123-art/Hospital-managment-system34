-- MediCare Hospital Management System - MySQL Schema
-- Run in MySQL Workbench or MySQL CLI before starting if not using ddl-auto=update

CREATE DATABASE IF NOT EXISTS medicare_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE medicare_db;

-- 1. Users table (Authentication & RBAC)
CREATE TABLE IF NOT EXISTS users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    role ENUM('ADMIN', 'DOCTOR', 'RECEPTIONIST') NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- 2. Departments table
CREATE TABLE IF NOT EXISTS departments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(80) NOT NULL UNIQUE,
    code VARCHAR(16) NOT NULL UNIQUE,
    description VARCHAR(255),
    floor_location VARCHAR(60),
    active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 3. Doctors table
CREATE TABLE IF NOT EXISTS doctors (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    doctor_code VARCHAR(20) NOT NULL UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    phone VARCHAR(25) NOT NULL,
    department_id BIGINT NOT NULL,
    specialization VARCHAR(100) NOT NULL,
    qualification VARCHAR(100),
    consultation_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    available_days VARCHAR(100) NOT NULL,
    time_slots VARCHAR(255) NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE,
    CONSTRAINT fk_doctor_department FOREIGN KEY (department_id) REFERENCES departments(id)
);

-- 4. Patients table
CREATE TABLE IF NOT EXISTS patients (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    patient_code VARCHAR(25) NOT NULL UNIQUE,
    full_name VARCHAR(100) NOT NULL,
    age INT NOT NULL,
    gender ENUM('MALE', 'FEMALE', 'OTHER') NOT NULL,
    phone VARCHAR(25) NOT NULL,
    email VARCHAR(120),
    address VARCHAR(255),
    blood_group VARCHAR(10),
    registration_date DATE NOT NULL,
    active BOOLEAN NOT NULL DEFAULT TRUE
);

-- 5. Appointments table (includes unique composite constraint to prevent double-booking)
CREATE TABLE IF NOT EXISTS appointments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    appointment_code VARCHAR(25) NOT NULL UNIQUE,
    patient_id BIGINT NOT NULL,
    doctor_id BIGINT NOT NULL,
    department_id BIGINT NOT NULL,
    appointment_date DATE NOT NULL,
    appointment_time VARCHAR(10) NOT NULL,
    reason VARCHAR(255) NOT NULL,
    status ENUM('PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED') NOT NULL DEFAULT 'PENDING',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_appt_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
    CONSTRAINT fk_appt_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id),
    CONSTRAINT fk_appt_department FOREIGN KEY (department_id) REFERENCES departments(id)
);

-- 6. Medical Records table
CREATE TABLE IF NOT EXISTS medical_records (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    patient_id BIGINT NOT NULL,
    doctor_id BIGINT NOT NULL,
    appointment_id BIGINT NULL,
    visit_date DATE NOT NULL,
    diagnosis VARCHAR(255) NOT NULL,
    symptoms VARCHAR(400),
    clinical_notes TEXT NOT NULL,
    prescription TEXT,
    vitals VARCHAR(200),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_mr_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
    CONSTRAINT fk_mr_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id),
    CONSTRAINT fk_mr_appointment FOREIGN KEY (appointment_id) REFERENCES appointments(id)
);

-- 7. Bills table
CREATE TABLE IF NOT EXISTS bills (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    invoice_number VARCHAR(30) NOT NULL UNIQUE,
    patient_id BIGINT NOT NULL,
    doctor_id BIGINT NULL,
    appointment_id BIGINT NULL,
    consultation_fee DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    service_charges DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    service_details TEXT,
    total_amount DECIMAL(10, 2) NOT NULL,
    paid_amount DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
    status ENUM('PENDING', 'PARTIAL', 'PAID') NOT NULL DEFAULT 'PENDING',
    issued_date DATE NOT NULL,
    notes VARCHAR(300),
    CONSTRAINT fk_bill_patient FOREIGN KEY (patient_id) REFERENCES patients(id),
    CONSTRAINT fk_bill_doctor FOREIGN KEY (doctor_id) REFERENCES doctors(id),
    CONSTRAINT fk_bill_appointment FOREIGN KEY (appointment_id) REFERENCES appointments(id)
);

-- 8. Payments table
CREATE TABLE IF NOT EXISTS payments (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    bill_id BIGINT NOT NULL,
    amount DECIMAL(10, 2) NOT NULL,
    payment_method ENUM('CASH', 'CARD', 'UPI', 'INSURANCE') NOT NULL,
    reference_number VARCHAR(60),
    paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    recorded_by_user_id BIGINT NOT NULL,
    CONSTRAINT fk_payment_bill FOREIGN KEY (bill_id) REFERENCES bills(id),
    CONSTRAINT fk_payment_user FOREIGN KEY (recorded_by_user_id) REFERENCES users(id)
);

-- Sample Seed Departments
INSERT INTO departments (name, code, description, floor_location) VALUES
('Cardiology', 'CARD', 'Cardiac diagnostics and heart care', '2nd Floor - Wing A'),
('General Medicine', 'GENM', 'Primary outpatient consultations', '1st Floor - Wing B'),
('Orthopedics', 'ORTH', 'Bone and joint rehabilitation', '3rd Floor - Wing A');
