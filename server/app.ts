import express from 'express';
import fs from 'node:fs';
import path from 'node:path';
import dotenv from 'dotenv';
import {
  createAuthMiddleware,
  hashPassword,
  issueToken,
  requireRole,
  toPublicUser,
  verifyPassword,
  type AuthenticatedRequest,
} from './auth.ts';
import {getTodayIso, store} from './store.ts';
import type {
  AppointmentStatus,
  BillServiceItem,
  Gender,
  PaymentMethod,
  UserRole,
} from './types.ts';

dotenv.config();

const JAVA_PROJECT_ROOT = path.resolve(process.cwd(), 'medicare-hospital-management');

const VALID_ROLES: UserRole[] = ['ADMIN', 'DOCTOR', 'RECEPTIONIST'];
const VALID_GENDERS: Gender[] = ['MALE', 'FEMALE', 'OTHER'];
const VALID_APPT_STATUSES: AppointmentStatus[] = ['PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'];
const VALID_PAYMENT_METHODS: PaymentMethod[] = ['CASH', 'CARD', 'UPI', 'INSURANCE'];

function isNonEmptyString(val: unknown, maxLen = 200): val is string {
  return typeof val === 'string' && val.trim().length > 0 && val.trim().length <= maxLen;
}

function isValidEmail(val: unknown): val is string {
  return typeof val === 'string' && /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val.trim()) && val.trim().length <= 120;
}

function isValidDateIso(val: unknown): val is string {
  return typeof val === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(val.trim());
}

function isValidTimeSlot(val: unknown): val is string {
  return typeof val === 'string' && /^\d{2}:\d{2}$/.test(val.trim());
}

function listFilesRecursively(dir: string, baseDir: string): string[] {
  if (!fs.existsSync(dir)) return [];
  const entries = fs.readdirSync(dir, {withFileTypes: true});
  const files: string[] = [];
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      files.push(...listFilesRecursively(full, baseDir));
    } else {
      files.push(path.relative(baseDir, full).replace(/\\/g, '/'));
    }
  }
  return files.sort();
}

export function createApp() {
  const app = express();
  app.use(express.json({limit: '1mb'}));

  const requireAuth = createAuthMiddleware((id) =>
    store.state.users.find((u) => u.id === id)
  );

  app.get('/api/health', (_req, res) => {
    res.json({status: 'ok', service: 'MediCare Hospital Management System'});
  });

  // --- Bootstrap & Authentication ---
  app.get('/api/auth/bootstrap-status', (_req, res) => {
    const hasAdmin = store.state.users.some((u) => u.role === 'ADMIN' && u.active);
    const envPasscodeConfigured = Boolean(process.env.ADMIN_PASSCODE && process.env.ADMIN_PASSCODE.trim());
    res.json({
      initialized: hasAdmin || envPasscodeConfigured,
      hasAdminAccount: hasAdmin,
      envPasscodeConfigured,
      staffCount: store.state.users.length,
    });
  });

  app.post('/api/auth/bootstrap', (req, res) => {
    const hasAdmin = store.state.users.some((u) => u.role === 'ADMIN' && u.active);
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();
    if (hasAdmin || envPasscode) {
      res.status(409).json({error: 'Administrator account is already initialized.'});
      return;
    }

    const {fullName, email, password, doctorEmail, doctorPassword, receptionistEmail, receptionistPassword} =
      req.body ?? {};

    if (!isNonEmptyString(fullName, 80)) {
      res.status(400).json({error: 'Please enter the administrator full name.'});
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({error: 'Please enter a valid administrator email address.'});
      return;
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      res.status(400).json({error: 'Password must be between 6 and 128 characters.'});
      return;
    }

    const normalizedAdminEmail = email.trim().toLowerCase();
    const today = getTodayIso();

    store.state.counters.user += 1;
    const adminUser = {
      id: store.state.counters.user,
      fullName: fullName.trim(),
      email: normalizedAdminEmail,
      role: 'ADMIN' as UserRole,
      passwordHash: hashPassword(password),
      doctorId: null,
      active: true,
      createdAt: today,
    };
    store.state.users.push(adminUser);

    if (isValidEmail(doctorEmail) && typeof doctorPassword === 'string' && doctorPassword.length >= 6) {
      const docEmailNorm = doctorEmail.trim().toLowerCase();
      if (docEmailNorm !== normalizedAdminEmail) {
        store.state.counters.user += 1;
        store.state.users.push({
          id: store.state.counters.user,
          fullName: 'Dr. Arvind Nair',
          email: docEmailNorm,
          role: 'DOCTOR',
          passwordHash: hashPassword(doctorPassword),
          doctorId: 1,
          active: true,
          createdAt: today,
        });
      }
    }

    if (
      isValidEmail(receptionistEmail) &&
      typeof receptionistPassword === 'string' &&
      receptionistPassword.length >= 6
    ) {
      const recEmailNorm = receptionistEmail.trim().toLowerCase();
      if (!store.state.users.some((u) => u.email === recEmailNorm)) {
        store.state.counters.user += 1;
        store.state.users.push({
          id: store.state.counters.user,
          fullName: 'Sneha Menon (Front Desk)',
          email: recEmailNorm,
          role: 'RECEPTIONIST',
          passwordHash: hashPassword(receptionistPassword),
          doctorId: null,
          active: true,
          createdAt: today,
        });
      }
    }

    store.save();
    const publicUser = toPublicUser(adminUser);
    const token = issueToken(publicUser);
    res.status(201).json({token, user: publicUser});
  });

  app.post('/api/auth/login', (req, res) => {
    const {email, password} = req.body ?? {};
    if (!isValidEmail(email) || typeof password !== 'string' || !password) {
      res.status(400).json({error: 'Valid email and password are required.'});
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();

    if (envPasscode && normalizedEmail === 'admin@medicare.local' && password === envPasscode) {
      let admin = store.state.users.find((u) => u.email === 'admin@medicare.local');
      if (!admin) {
        store.state.counters.user += 1;
        admin = {
          id: store.state.counters.user,
          fullName: 'Hospital Administrator',
          email: 'admin@medicare.local',
          role: 'ADMIN',
          passwordHash: hashPassword(envPasscode),
          doctorId: null,
          active: true,
          createdAt: getTodayIso(),
        };
        store.state.users.push(admin);
        store.save();
      }
      const publicUser = toPublicUser(admin);
      res.json({token: issueToken(publicUser), user: publicUser});
      return;
    }

    const user = store.state.users.find((u) => u.email === normalizedEmail);
    if (!user || !verifyPassword(password, user.passwordHash)) {
      res.status(401).json({error: 'Invalid email or password.'});
      return;
    }
    if (!user.active) {
      res.status(403).json({error: 'This staff account has been deactivated.'});
      return;
    }

    const publicUser = toPublicUser(user);
    res.json({token: issueToken(publicUser), user: publicUser});
  });

  app.post('/api/auth/logout', (_req, res) => {
    res.json({success: true});
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    res.json({user: req.authUser});
  });

  // --- Staff Users Management (Admin only) ---
  app.get('/api/users', requireAuth, requireRole('ADMIN'), (_req, res) => {
    res.json(store.state.users.map(toPublicUser));
  });

  app.post('/api/users', requireAuth, requireRole('ADMIN'), (req, res) => {
    const {fullName, email, password, role, doctorId} = req.body ?? {};
    if (!isNonEmptyString(fullName, 80)) {
      res.status(400).json({error: 'Full name is required.'});
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({error: 'Valid email is required.'});
      return;
    }
    if (typeof password !== 'string' || password.length < 6 || password.length > 128) {
      res.status(400).json({error: 'Password must be at least 6 characters.'});
      return;
    }
    if (!VALID_ROLES.includes(role)) {
      res.status(400).json({error: 'Invalid role selected.'});
      return;
    }
    const normEmail = email.trim().toLowerCase();
    if (store.state.users.some((u) => u.email === normEmail)) {
      res.status(409).json({error: 'A staff account with this email already exists.'});
      return;
    }

    let linkedDoctorId: number | null = null;
    if (role === 'DOCTOR' && doctorId !== undefined && doctorId !== null && doctorId !== '') {
      const doc = store.state.doctors.find((d) => d.id === Number(doctorId));
      if (!doc) {
        res.status(400).json({error: 'Selected doctor profile does not exist.'});
        return;
      }
      linkedDoctorId = doc.id;
    }

    store.state.counters.user += 1;
    const newUser = {
      id: store.state.counters.user,
      fullName: fullName.trim(),
      email: normEmail,
      role: role as UserRole,
      passwordHash: hashPassword(password),
      doctorId: linkedDoctorId,
      active: true,
      createdAt: getTodayIso(),
    };
    store.state.users.push(newUser);
    store.save();
    res.status(201).json(toPublicUser(newUser));
  });

  app.patch('/api/users/:id/status', requireAuth, requireRole('ADMIN'), (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const target = store.state.users.find((u) => u.id === id);
    if (!target) {
      res.status(404).json({error: 'Staff user not found.'});
      return;
    }
    if (req.authUser?.id === id) {
      res.status(400).json({error: 'You cannot deactivate your own active session.'});
      return;
    }
    target.active = Boolean(req.body?.active);
    store.save();
    res.json(toPublicUser(target));
  });

  // --- Dashboard Metrics ---
  app.get('/api/dashboard', requireAuth, (_req, res) => {
    const today = getTodayIso();
    const activePatients = store.state.patients.filter((p) => p.active);
    const activeDoctors = store.state.doctors.filter((d) => d.active);
    const todaysAppointments = store.state.appointments.filter(
      (a) => a.appointmentDate === today && a.status !== 'CANCELLED'
    );
    const pendingAppointments = store.state.appointments.filter((a) => a.status === 'PENDING');
    const totalBillsAmount = store.state.bills.reduce((sum, b) => sum + b.totalAmount, 0);
    const pendingPaymentsAmount = store.state.bills.reduce(
      (sum, b) => sum + Math.max(0, b.totalAmount - b.paidAmount),
      0
    );
    const pendingBillsCount = store.state.bills.filter((b) => b.status !== 'PAID').length;

    res.json({
      totalPatients: activePatients.length,
      totalDoctors: activeDoctors.length,
      todaysAppointments: todaysAppointments.length,
      pendingAppointments: pendingAppointments.length,
      totalBillsCount: store.state.bills.length,
      totalBillsAmount,
      pendingBillsCount,
      pendingPaymentsAmount,
      todayDate: today,
    });
  });

  // --- Departments ---
  app.get('/api/departments', requireAuth, (_req, res) => {
    res.json(store.state.departments);
  });

  app.post('/api/departments', requireAuth, requireRole('ADMIN'), (req, res) => {
    const {name, code, description, floor} = req.body ?? {};
    if (!isNonEmptyString(name, 80) || !isNonEmptyString(code, 16)) {
      res.status(400).json({error: 'Department name and code are required.'});
      return;
    }
    const cleanCode = code.trim().toUpperCase();
    if (store.state.departments.some((d) => d.code === cleanCode || d.name.toLowerCase() === name.trim().toLowerCase())) {
      res.status(409).json({error: 'Department name or code already exists.'});
      return;
    }
    store.state.counters.department += 1;
    const dept = {
      id: store.state.counters.department,
      name: name.trim(),
      code: cleanCode,
      description: isNonEmptyString(description, 250) ? description.trim() : '',
      floor: isNonEmptyString(floor, 60) ? floor.trim() : 'Ground Floor',
      active: true,
    };
    store.state.departments.push(dept);
    store.save();
    res.status(201).json(dept);
  });

  // --- Doctors ---
  app.get('/api/doctors', requireAuth, (_req, res) => {
    res.json(store.state.doctors);
  });

  app.post('/api/doctors', requireAuth, requireRole('ADMIN'), (req, res) => {
    const {fullName, email, phone, departmentId, specialization, qualification, consultationFee, availableDays, timeSlots} =
      req.body ?? {};
    if (!isNonEmptyString(fullName, 100) || !isValidEmail(email) || !isNonEmptyString(phone, 30)) {
      res.status(400).json({error: 'Doctor name, valid email, and phone are required.'});
      return;
    }
    const dept = store.state.departments.find((d) => d.id === Number(departmentId));
    if (!dept) {
      res.status(400).json({error: 'Valid department is required.'});
      return;
    }
    const fee = Number(consultationFee);
    if (!Number.isFinite(fee) || fee < 0 || fee > 50000) {
      res.status(400).json({error: 'Consultation fee must be a valid positive number.'});
      return;
    }

    store.state.counters.doctor += 1;
    const id = store.state.counters.doctor;
    const doctor = {
      id,
      doctorCode: `DOC-${100 + id}`,
      fullName: fullName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      departmentId: dept.id,
      specialization: isNonEmptyString(specialization, 100) ? specialization.trim() : dept.name,
      qualification: isNonEmptyString(qualification, 100) ? qualification.trim() : 'MBBS, MD',
      consultationFee: fee,
      availableDays: Array.isArray(availableDays) && availableDays.length > 0 ? availableDays.map(String) : ['Mon', 'Wed', 'Fri'],
      timeSlots:
        Array.isArray(timeSlots) && timeSlots.length > 0
          ? timeSlots.map(String)
          : ['09:00', '09:30', '10:00', '10:30', '11:00', '14:00', '14:30'],
      active: true,
    };
    store.state.doctors.push(doctor);
    store.save();
    res.status(201).json(doctor);
  });

  app.put('/api/doctors/:id', requireAuth, requireRole('ADMIN'), (req, res) => {
    const id = Number(req.params.id);
    const doctor = store.state.doctors.find((d) => d.id === id);
    if (!doctor) {
      res.status(404).json({error: 'Doctor not found.'});
      return;
    }
    const {fullName, email, phone, departmentId, specialization, qualification, consultationFee, availableDays, timeSlots, active} =
      req.body ?? {};
    if (isNonEmptyString(fullName, 100)) doctor.fullName = fullName.trim();
    if (isValidEmail(email)) doctor.email = email.trim().toLowerCase();
    if (isNonEmptyString(phone, 30)) doctor.phone = phone.trim();
    if (departmentId !== undefined) {
      const dept = store.state.departments.find((d) => d.id === Number(departmentId));
      if (!dept) {
        res.status(400).json({error: 'Selected department not found.'});
        return;
      }
      doctor.departmentId = dept.id;
    }
    if (isNonEmptyString(specialization, 100)) doctor.specialization = specialization.trim();
    if (isNonEmptyString(qualification, 100)) doctor.qualification = qualification.trim();
    if (consultationFee !== undefined) {
      const fee = Number(consultationFee);
      if (!Number.isFinite(fee) || fee < 0) {
        res.status(400).json({error: 'Invalid consultation fee.'});
        return;
      }
      doctor.consultationFee = fee;
    }
    if (Array.isArray(availableDays) && availableDays.length > 0) {
      doctor.availableDays = availableDays.map(String);
    }
    if (Array.isArray(timeSlots) && timeSlots.length > 0) {
      doctor.timeSlots = timeSlots.map(String);
    }
    if (typeof active === 'boolean') {
      doctor.active = active;
    }
    store.save();
    res.json(doctor);
  });

  app.get('/api/doctors/:id/availability', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    const date = typeof req.query.date === 'string' ? req.query.date : getTodayIso();
    const doctor = store.state.doctors.find((d) => d.id === id);
    if (!doctor) {
      res.status(404).json({error: 'Doctor not found.'});
      return;
    }
    const bookedSlots = store.state.appointments
      .filter((a) => a.doctorId === id && a.appointmentDate === date && a.status !== 'CANCELLED')
      .map((a) => a.appointmentTime);
    res.json({
      doctorId: id,
      date,
      timeSlots: doctor.timeSlots.map((slot) => ({
        time: slot,
        available: !bookedSlots.includes(slot),
      })),
    });
  });

  // --- Patients ---
  app.get('/api/patients', requireAuth, (req, res) => {
    const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
    const status = typeof req.query.status === 'string' ? req.query.status : 'all';
    let list = store.state.patients;
    if (status === 'active') list = list.filter((p) => p.active);
    if (status === 'inactive') list = list.filter((p) => !p.active);
    if (q) {
      list = list.filter(
        (p) =>
          p.fullName.toLowerCase().includes(q) ||
          p.patientCode.toLowerCase().includes(q) ||
          p.phone.toLowerCase().includes(q) ||
          p.email.toLowerCase().includes(q)
      );
    }
    res.json(list);
  });

  app.post('/api/patients', requireAuth, requireRole('ADMIN', 'RECEPTIONIST'), (req, res) => {
    const {fullName, age, gender, phone, email, address, bloodGroup} = req.body ?? {};
    if (!isNonEmptyString(fullName, 100)) {
      res.status(400).json({error: 'Patient full name is required.'});
      return;
    }
    const parsedAge = Number(age);
    if (!Number.isInteger(parsedAge) || parsedAge < 0 || parsedAge > 130) {
      res.status(400).json({error: 'Patient age must be between 0 and 130.'});
      return;
    }
    if (!VALID_GENDERS.includes(gender)) {
      res.status(400).json({error: 'Please select a valid gender.'});
      return;
    }
    if (!isNonEmptyString(phone, 30)) {
      res.status(400).json({error: 'Phone number is required.'});
      return;
    }
    if (email && !isValidEmail(email)) {
      res.status(400).json({error: 'Please enter a valid email address.'});
      return;
    }

    store.state.counters.patient += 1;
    const seq = store.state.counters.patient;
    const year = new Date().getFullYear();
    const patient = {
      id: seq,
      patientCode: `PAT-${year}-${String(seq).padStart(4, '0')}`,
      fullName: fullName.trim(),
      age: parsedAge,
      gender: gender as Gender,
      phone: phone.trim(),
      email: typeof email === 'string' ? email.trim().toLowerCase() : '',
      address: isNonEmptyString(address, 250) ? address.trim() : 'Not provided',
      bloodGroup: isNonEmptyString(bloodGroup, 10) ? bloodGroup.trim().toUpperCase() : 'O+',
      registrationDate: getTodayIso(),
      active: true,
    };
    store.state.patients.unshift(patient);
    store.save();
    res.status(201).json(patient);
  });

  app.put('/api/patients/:id', requireAuth, requireRole('ADMIN', 'RECEPTIONIST'), (req, res) => {
    const id = Number(req.params.id);
    const patient = store.state.patients.find((p) => p.id === id);
    if (!patient) {
      res.status(404).json({error: 'Patient record not found.'});
      return;
    }
    const {fullName, age, gender, phone, email, address, bloodGroup, active} = req.body ?? {};
    if (isNonEmptyString(fullName, 100)) patient.fullName = fullName.trim();
    if (age !== undefined) {
      const parsedAge = Number(age);
      if (!Number.isInteger(parsedAge) || parsedAge < 0 || parsedAge > 130) {
        res.status(400).json({error: 'Age must be between 0 and 130.'});
        return;
      }
      patient.age = parsedAge;
    }
    if (gender !== undefined) {
      if (!VALID_GENDERS.includes(gender)) {
        res.status(400).json({error: 'Invalid gender value.'});
        return;
      }
      patient.gender = gender;
    }
    if (isNonEmptyString(phone, 30)) patient.phone = phone.trim();
    if (typeof email === 'string') {
      if (email.trim() && !isValidEmail(email)) {
        res.status(400).json({error: 'Invalid email address.'});
        return;
      }
      patient.email = email.trim().toLowerCase();
    }
    if (isNonEmptyString(address, 250)) patient.address = address.trim();
    if (isNonEmptyString(bloodGroup, 10)) patient.bloodGroup = bloodGroup.trim().toUpperCase();
    if (typeof active === 'boolean') patient.active = active;

    store.save();
    res.json(patient);
  });

  app.patch('/api/patients/:id/deactivate', requireAuth, requireRole('ADMIN', 'RECEPTIONIST'), (req, res) => {
    const id = Number(req.params.id);
    const patient = store.state.patients.find((p) => p.id === id);
    if (!patient) {
      res.status(404).json({error: 'Patient not found.'});
      return;
    }
    patient.active = Boolean(req.body?.active ?? false);
    store.save();
    res.json(patient);
  });

  app.delete('/api/patients/:id', requireAuth, requireRole('ADMIN'), (req, res) => {
    const id = Number(req.params.id);
    const idx = store.state.patients.findIndex((p) => p.id === id);
    if (idx === -1) {
      res.status(404).json({error: 'Patient not found.'});
      return;
    }
    const hasOpenAppts = store.state.appointments.some(
      (a) => a.patientId === id && (a.status === 'PENDING' || a.status === 'CONFIRMED')
    );
    const hasUnpaidBills = store.state.bills.some((b) => b.patientId === id && b.status !== 'PAID');
    if (hasOpenAppts || hasUnpaidBills) {
      res.status(409).json({
        error: 'Cannot delete patient with open appointments or unpaid bills. Deactivate the record instead.',
      });
      return;
    }
    store.state.patients.splice(idx, 1);
    store.save();
    res.json({deleted: true});
  });

  // --- Appointments ---
  app.get('/api/appointments', requireAuth, (_req, res) => {
    res.json(store.state.appointments);
  });

  app.post('/api/appointments', requireAuth, requireRole('ADMIN', 'RECEPTIONIST', 'DOCTOR'), (req, res) => {
    const {patientId, doctorId, departmentId, appointmentDate, appointmentTime, reason} = req.body ?? {};
    const patient = store.state.patients.find((p) => p.id === Number(patientId));
    if (!patient || !patient.active) {
      res.status(400).json({error: 'Please select an active registered patient.'});
      return;
    }
    const doctor = store.state.doctors.find((d) => d.id === Number(doctorId));
    if (!doctor || !doctor.active) {
      res.status(400).json({error: 'Please select an active doctor.'});
      return;
    }
    const resolvedDeptId = departmentId ? Number(departmentId) : doctor.departmentId;
    const dept = store.state.departments.find((d) => d.id === resolvedDeptId);
    if (!dept) {
      res.status(400).json({error: 'Invalid department selected.'});
      return;
    }
    if (!isValidDateIso(appointmentDate) || !isValidTimeSlot(appointmentTime)) {
      res.status(400).json({error: 'Valid appointment date (YYYY-MM-DD) and time slot (HH:MM) are required.'});
      return;
    }
    if (!isNonEmptyString(reason, 250)) {
      res.status(400).json({error: 'Please enter a visit reason or chief complaint.'});
      return;
    }

    const conflict = store.state.appointments.find(
      (a) =>
        a.doctorId === doctor.id &&
        a.appointmentDate === appointmentDate.trim() &&
        a.appointmentTime === appointmentTime.trim() &&
        a.status !== 'CANCELLED'
    );
    if (conflict) {
      res.status(409).json({
        error: `Scheduling conflict: ${doctor.fullName} is already booked on ${appointmentDate} at ${appointmentTime}.`,
      });
      return;
    }

    const patientConflict = store.state.appointments.find(
      (a) =>
        a.patientId === patient.id &&
        a.appointmentDate === appointmentDate.trim() &&
        a.appointmentTime === appointmentTime.trim() &&
        a.status !== 'CANCELLED'
    );
    if (patientConflict) {
      res.status(409).json({
        error: `${patient.fullName} already has an appointment scheduled at ${appointmentDate} ${appointmentTime}.`,
      });
      return;
    }

    store.state.counters.appointment += 1;
    const seq = store.state.counters.appointment;
    const appt = {
      id: seq,
      appointmentCode: `APT-${new Date().getFullYear()}-${String(seq).padStart(4, '0')}`,
      patientId: patient.id,
      doctorId: doctor.id,
      departmentId: dept.id,
      appointmentDate: appointmentDate.trim(),
      appointmentTime: appointmentTime.trim(),
      reason: reason.trim(),
      status: 'PENDING' as AppointmentStatus,
      createdAt: getTodayIso(),
    };
    store.state.appointments.unshift(appt);
    store.save();
    res.status(201).json(appt);
  });

  app.patch('/api/appointments/:id/status', requireAuth, (req, res) => {
    const id = Number(req.params.id);
    const appt = store.state.appointments.find((a) => a.id === id);
    if (!appt) {
      res.status(404).json({error: 'Appointment not found.'});
      return;
    }
    const {status, appointmentDate, appointmentTime} = req.body ?? {};
    if (status !== undefined) {
      if (!VALID_APPT_STATUSES.includes(status)) {
        res.status(400).json({error: 'Invalid appointment status.'});
        return;
      }
      appt.status = status;
    }
    if (appointmentDate !== undefined || appointmentTime !== undefined) {
      const nextDate = appointmentDate ? String(appointmentDate).trim() : appt.appointmentDate;
      const nextTime = appointmentTime ? String(appointmentTime).trim() : appt.appointmentTime;
      if (!isValidDateIso(nextDate) || !isValidTimeSlot(nextTime)) {
        res.status(400).json({error: 'Invalid date or time slot.'});
        return;
      }
      const conflict = store.state.appointments.find(
        (a) =>
          a.id !== id &&
          a.doctorId === appt.doctorId &&
          a.appointmentDate === nextDate &&
          a.appointmentTime === nextTime &&
          a.status !== 'CANCELLED'
      );
      if (conflict) {
        res.status(409).json({
          error: `Scheduling conflict at ${nextDate} ${nextTime}. Please pick another slot.`,
        });
        return;
      }
      appt.appointmentDate = nextDate;
      appt.appointmentTime = nextTime;
    }
    store.save();
    res.json(appt);
  });

  // --- Medical Records (Strictly Admin & Doctor only) ---
  app.get('/api/medical-records', requireAuth, requireRole('ADMIN', 'DOCTOR'), (req, res) => {
    const patientId = req.query.patientId ? Number(req.query.patientId) : null;
    const records = patientId
      ? store.state.medicalRecords.filter((r) => r.patientId === patientId)
      : store.state.medicalRecords;
    res.json(records);
  });

  app.post('/api/medical-records', requireAuth, requireRole('ADMIN', 'DOCTOR'), (req, res) => {
    const {patientId, doctorId, appointmentId, visitDate, diagnosis, symptoms, clinicalNotes, prescription, vitals} =
      req.body ?? {};
    const patient = store.state.patients.find((p) => p.id === Number(patientId));
    if (!patient) {
      res.status(400).json({error: 'Valid patient is required.'});
      return;
    }
    const doctor = store.state.doctors.find((d) => d.id === Number(doctorId));
    if (!doctor) {
      res.status(400).json({error: 'Attending doctor is required.'});
      return;
    }
    if (!isNonEmptyString(diagnosis, 200) || !isNonEmptyString(clinicalNotes, 1000)) {
      res.status(400).json({error: 'Diagnosis and clinical notes are required.'});
      return;
    }

    store.state.counters.medicalRecord += 1;
    const record = {
      id: store.state.counters.medicalRecord,
      patientId: patient.id,
      doctorId: doctor.id,
      appointmentId: appointmentId ? Number(appointmentId) : null,
      visitDate: isValidDateIso(visitDate) ? visitDate.trim() : getTodayIso(),
      diagnosis: diagnosis.trim(),
      symptoms: isNonEmptyString(symptoms, 400) ? symptoms.trim() : 'Not documented',
      clinicalNotes: clinicalNotes.trim(),
      prescription: isNonEmptyString(prescription, 500) ? prescription.trim() : 'None prescribed',
      vitals: isNonEmptyString(vitals, 200) ? vitals.trim() : 'Vitals within normal limits',
      createdAt: getTodayIso(),
    };
    store.state.medicalRecords.unshift(record);
    store.save();
    res.status(201).json(record);
  });

  // --- Billing & Payments ---
  app.get('/api/bills', requireAuth, (_req, res) => {
    const billsWithPayments = store.state.bills.map((b) => ({
      ...b,
      payments: store.state.payments.filter((p) => p.billId === b.id),
    }));
    res.json(billsWithPayments);
  });

  app.post('/api/bills', requireAuth, requireRole('ADMIN', 'RECEPTIONIST'), (req, res) => {
    const {patientId, doctorId, appointmentId, consultationFee, serviceItems, notes} = req.body ?? {};
    const patient = store.state.patients.find((p) => p.id === Number(patientId));
    if (!patient) {
      res.status(400).json({error: 'Valid patient is required.'});
      return;
    }

    const parsedFee = Number(consultationFee ?? 0);
    if (!Number.isFinite(parsedFee) || parsedFee < 0 || parsedFee > 100000) {
      res.status(400).json({error: 'Consultation fee must be a valid non-negative number.'});
      return;
    }

    const sanitizedItems: BillServiceItem[] = [];
    if (Array.isArray(serviceItems)) {
      for (const rawItem of serviceItems) {
        if (!isNonEmptyString(rawItem?.description, 120)) continue;
        const amt = Number(rawItem?.amount);
        if (!Number.isFinite(amt) || amt < 0 || amt > 500000) {
          res.status(400).json({error: 'Service item amounts must be valid non-negative numbers.'});
          return;
        }
        const category = ['CONSULTATION', 'LAB', 'PHARMACY', 'PROCEDURE', 'ROOM'].includes(rawItem?.category)
          ? rawItem.category
          : 'PROCEDURE';
        sanitizedItems.push({
          id: `svc-${Date.now()}-${sanitizedItems.length + 1}`,
          description: rawItem.description.trim(),
          category,
          amount: amt,
        });
      }
    }

    const totalAmount = parsedFee + sanitizedItems.reduce((sum, item) => sum + item.amount, 0);
    if (totalAmount <= 0) {
      res.status(400).json({error: 'Invoice total must be greater than zero.'});
      return;
    }

    store.state.counters.bill += 1;
    const seq = store.state.counters.bill;
    const bill = {
      id: seq,
      invoiceNumber: `INV-${new Date().getFullYear()}-${String(seq).padStart(4, '0')}`,
      patientId: patient.id,
      appointmentId: appointmentId ? Number(appointmentId) : null,
      doctorId: doctorId ? Number(doctorId) : null,
      consultationFee: parsedFee,
      serviceItems: sanitizedItems,
      totalAmount,
      paidAmount: 0,
      status: 'PENDING' as const,
      issuedDate: getTodayIso(),
      notes: isNonEmptyString(notes, 300) ? notes.trim() : '',
    };
    store.state.bills.unshift(bill);
    store.save();
    res.status(201).json({...bill, payments: []});
  });

  app.post('/api/bills/:id/payments', requireAuth, requireRole('ADMIN', 'RECEPTIONIST'), (req: AuthenticatedRequest, res) => {
    const id = Number(req.params.id);
    const bill = store.state.bills.find((b) => b.id === id);
    if (!bill) {
      res.status(404).json({error: 'Invoice not found.'});
      return;
    }
    const remaining = bill.totalAmount - bill.paidAmount;
    if (remaining <= 0) {
      res.status(400).json({error: 'This invoice is already paid in full.'});
      return;
    }

    const amount = Number(req.body?.amount);
    if (!Number.isFinite(amount) || amount <= 0 || amount > remaining) {
      res.status(400).json({
        error: `Payment amount must be between 1 and the remaining balance (${remaining}).`,
      });
      return;
    }
    const method = req.body?.method;
    if (!VALID_PAYMENT_METHODS.includes(method)) {
      res.status(400).json({error: 'Valid payment method is required (CASH, CARD, UPI, INSURANCE).'});
      return;
    }

    store.state.counters.payment += 1;
    const payment = {
      id: store.state.counters.payment,
      billId: bill.id,
      amount,
      method: method as PaymentMethod,
      referenceNumber: isNonEmptyString(req.body?.referenceNumber, 60)
        ? req.body.referenceNumber.trim()
        : `PAY-${Date.now().toString().slice(-6)}`,
      paidAt: getTodayIso(),
      recordedByUserId: req.authUser!.id,
    };
    store.state.payments.push(payment);
    bill.paidAmount += amount;
    bill.status = bill.paidAmount >= bill.totalAmount ? 'PAID' : 'PARTIAL';
    store.save();
    res.status(201).json({
      bill: {
        ...bill,
        payments: store.state.payments.filter((p) => p.billId === bill.id),
      },
      payment,
    });
  });

  // --- Java Spring Boot Blueprint Explorer (Path-confined read-only) ---
  app.get('/api/java-project/tree', (_req, res) => {
    const files = listFilesRecursively(JAVA_PROJECT_ROOT, JAVA_PROJECT_ROOT);
    res.json({root: 'medicare-hospital-management', files});
  });

  app.get('/api/java-project/file', (req, res) => {
    const rel = typeof req.query.path === 'string' ? req.query.path : '';
    if (!rel) {
      res.status(400).json({error: 'File path query parameter is required.'});
      return;
    }
    const resolved = path.resolve(JAVA_PROJECT_ROOT, rel);
    if (!resolved.startsWith(JAVA_PROJECT_ROOT + path.sep)) {
      res.status(403).json({error: 'Invalid file path.'});
      return;
    }
    if (!fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
      res.status(404).json({error: 'File not found.'});
      return;
    }
    const content = fs.readFileSync(resolved, 'utf8');
    res.json({path: rel, content});
  });

  return app;
}
