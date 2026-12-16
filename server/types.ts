export type UserRole = 'ADMIN' | 'DOCTOR' | 'RECEPTIONIST';

export interface UserRecord {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  passwordHash: string;
  doctorId?: number | null;
  active: boolean;
  createdAt: string;
}

export interface PublicUser {
  id: number;
  fullName: string;
  email: string;
  role: UserRole;
  doctorId?: number | null;
  active: boolean;
  createdAt: string;
}

export interface Department {
  id: number;
  name: string;
  code: string;
  description: string;
  floor: string;
  active: boolean;
}

export interface Doctor {
  id: number;
  doctorCode: string;
  fullName: string;
  email: string;
  phone: string;
  departmentId: number;
  specialization: string;
  qualification: string;
  consultationFee: number;
  availableDays: string[];
  timeSlots: string[];
  active: boolean;
}

export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export interface Patient {
  id: number;
  patientCode: string;
  fullName: string;
  age: number;
  gender: Gender;
  phone: string;
  email: string;
  address: string;
  bloodGroup: string;
  registrationDate: string;
  active: boolean;
}

export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';

export interface Appointment {
  id: number;
  appointmentCode: string;
  patientId: number;
  doctorId: number;
  departmentId: number;
  appointmentDate: string;
  appointmentTime: string;
  reason: string;
  status: AppointmentStatus;
  createdAt: string;
}

export interface MedicalRecord {
  id: number;
  patientId: number;
  doctorId: number;
  appointmentId?: number | null;
  visitDate: string;
  diagnosis: string;
  symptoms: string;
  clinicalNotes: string;
  prescription: string;
  vitals: string;
  createdAt: string;
}

export interface BillServiceItem {
  id: string;
  description: string;
  category: 'CONSULTATION' | 'LAB' | 'PHARMACY' | 'PROCEDURE' | 'ROOM';
  amount: number;
}

export type BillStatus = 'PENDING' | 'PARTIAL' | 'PAID';

export interface Bill {
  id: number;
  invoiceNumber: string;
  patientId: number;
  appointmentId?: number | null;
  doctorId?: number | null;
  consultationFee: number;
  serviceItems: BillServiceItem[];
  totalAmount: number;
  paidAmount: number;
  status: BillStatus;
  issuedDate: string;
  notes: string;
}

export type PaymentMethod = 'CASH' | 'CARD' | 'UPI' | 'INSURANCE';

export interface Payment {
  id: number;
  billId: number;
  amount: number;
  method: PaymentMethod;
  referenceNumber: string;
  paidAt: string;
  recordedByUserId: number;
}

export interface MediCareDatabase {
  users: UserRecord[];
  departments: Department[];
  doctors: Doctor[];
  patients: Patient[];
  appointments: Appointment[];
  medicalRecords: MedicalRecord[];
  bills: Bill[];
  payments: Payment[];
  counters: {
    user: number;
    department: number;
    doctor: number;
    patient: number;
    appointment: number;
    medicalRecord: number;
    bill: number;
    payment: number;
  };
}
