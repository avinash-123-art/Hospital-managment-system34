# MediCare - Hospital Management System (Java 17 + Spring Boot + MySQL)

A modular MVC + REST Hospital Management System designed for college mini-projects and GitHub portfolios. It supports role-based authentication (Admin, Doctor, Receptionist), patient registration with auto-generated IDs, doctor & department schedules, conflict-free appointment booking, clinical medical records, and itemized billing with printable invoices.

---

## 1. Technology Stack
- **Backend:** Java 17, Spring Boot 3.3.5, Spring MVC, Spring Data JPA, Spring Security (BCrypt)
- **Database:** MySQL 8 (`medicare_db`)
- **Frontend:** HTML5, CSS3, Bootstrap 5, Thymeleaf, JavaScript
- **Build & Testing:** Maven, JUnit 5, Mockito, Postman

---

## 2. Windows VS Code Setup Instructions

### Prerequisites
1. Install **Java JDK 17** (Eclipse Temurin / Adoptium) and verify in PowerShell:
   ```powershell
   java -version
   ```
2. Install **Apache Maven** and add `bin` to `PATH`, then verify:
   ```powershell
   mvn -version
   ```
3. Install **MySQL Community Server 8.x** & **MySQL Workbench**.
4. Install **VS Code** with the **Extension Pack for Java** and **Spring Boot Extension Pack**.

### Step 1: Configure MySQL Database
Open **MySQL Workbench** or Windows Command Prompt (`mysql -u root -p`) and run `src/main/resources/schema.sql`:
```sql
CREATE DATABASE IF NOT EXISTS medicare_db;
USE medicare_db;
SOURCE src/main/resources/schema.sql;
```

### Step 2: Set Environment Variables in Windows PowerShell
Never commit database or admin passwords into `application.properties`. Set them in your terminal session:
```powershell
cd medicare-hospital-management
$env:DB_USERNAME="root"
$env:DB_PASSWORD="your_mysql_password"
$env:MEDICARE_ADMIN_PASSWORD="YourChosenAdminPassword"
```

### Step 3: Build, Test, and Run
```powershell
mvn clean test
mvn spring-boot:run
```
Open `http://localhost:8080/login` in your browser and sign in with `admin@medicare.local` and your `MEDICARE_ADMIN_PASSWORD`.

---

## 3. Screenshots Checklist (For Project Report & GitHub)
- [ ] Staff Login Screen (`/login`)
- [ ] Hospital Operations Dashboard (`/dashboard`) showing 6 KPI summary cards
- [ ] Patient Directory & Registration Form (`/patients`)
- [ ] Doctors & Departments Table with Consultation Fees
- [ ] Appointment Booking Screen showing double-booking conflict warning (`409 Conflict`)
- [ ] Medical Records View (demonstrating Doctor/Admin access vs Receptionist `403 Forbidden`)
- [ ] Itemized Billing & Printable Invoice Preview (`/billing`)
- [ ] Postman API Test Collection passing CRUD + Conflict + Payment checks

---

## 4. Interview Explanation Guide
- **Architecture:** Layered Spring Boot MVC (`Controller -> Service -> Repository -> Entity`) with DTO validation (`jakarta.validation`) and centralized `@RestControllerAdvice` exception handling.
- **Security:** Passwords are hashed using `BCryptPasswordEncoder`; routes use role-based guards (`@PreAuthorize("hasAnyRole('ADMIN', 'DOCTOR')")`) so sensitive clinical notes cannot be accessed by front-desk accounts.
- **Key Business Logic:**
  - *Appointment Conflict Prevention:* Queries existing non-cancelled appointments on `(doctor_id, appointment_date, appointment_time)` before persisting, returning HTTP `409 Conflict`.
  - *Billing Accuracy:* Calculates `totalAmount = consultationFee + serviceCharges` server-side using `BigDecimal`, tracks partial/paid states, and guards against overpayment.
  - *Safe Deletion:* Prevents deleting patients who have open appointments or unpaid bills, recommending deactivation instead.

---

## 5. GitHub Upload Instructions (Windows Terminal)
```powershell
cd medicare-hospital-management
git init
git add .
git commit -m "Initial commit: MediCare Hospital Management System (Spring Boot + MySQL)"
git branch -M main
git remote add origin https://github.com/<your-username>/medicare-hospital-management.git
git push -u origin main
```
