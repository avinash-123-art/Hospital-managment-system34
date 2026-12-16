export type UserRole = 'ADMIN' | 'DOCTOR' | 'RECEPTIONIST';

export interface PublicUser {
  uid: string;
  fullName: string;
  email: string;
  role: UserRole;
  doctorId?: string | null;
  active: boolean;
  createdAt: string;
}

export interface DashboardStats {
  totalPatients: number;
  totalDoctors: number;
  todaysAppointments: number;
  pendingAppointments: number;
  totalBillsCount: number;
  totalBillsAmount: number;
  pendingBillsCount: number;
  pendingPaymentsAmount: number;
  todayDate: string;
}

export interface Department {
  id: string;
  name: string;
  code: string;
  description: string;
  floor: string;
  active: boolean;
}

export interface Doctor {
  id: string;
  doctorCode: string;
  fullName: string;
  email: string;
  phone: string;
  departmentId: string;
  specialization: string;
  qualification: string;
  consultationFee: number;
  availableDays: string[];
  timeSlots: string[];
  active: boolean;
}

export type Gender = 'MALE' | 'FEMALE' | 'OTHER';

export interface Patient {
  id: string;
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
  createdByUid: string;
}

export type AppointmentStatus = 'PENDING' | 'CONFIRMED' | 'COMPLETED' | 'CANCELLED';

export interface Appointment {
  id: string;
  appointmentCode: string;
  patientId: string;
  doctorId: string;
  departmentId: string;
  appointmentDate: string;
  appointmentTime: string;
  reason: string;
  status: AppointmentStatus;
  createdByUid: string;
  createdAt: string;
}

export interface MedicalRecord {
  id: string;
  patientId: string;
  doctorId: string;
  appointmentId?: string | null;
  visitDate: string;
  diagnosis: string;
  symptoms: string;
  clinicalNotes: string;
  prescription: string;
  vitals: string;
  createdByUid: string;
  createdAt: string;
}

export interface BillServiceItem {
  id: string;
  description: string;
  category: 'CONSULTATION' | 'LAB' | 'PHARMACY' | 'PROCEDURE' | 'ROOM';
  amount: number;
}

export type BillStatus = 'PENDING' | 'PARTIAL' | 'PAID';
export type PaymentMethod = 'CASH' | 'CARD' | 'UPI' | 'INSURANCE';

export interface Payment {
  id: string;
  billId: string;
  amount: number;
  method: PaymentMethod;
  referenceNumber: string;
  paidAt: string;
  recordedByUid: string;
}

export interface Bill {
  id: string;
  invoiceNumber: string;
  patientId: string;
  appointmentId?: string | null;
  doctorId?: string | null;
  consultationFee: number;
  serviceItems: BillServiceItem[];
  totalAmount: number;
  paidAmount: number;
  status: BillStatus;
  issuedDate: string;
  notes: string;
  createdByUid: string;
  payments: Payment[];
}

export type NavTab =
  | 'dashboard'
  | 'patients'
  | 'doctors'
  | 'appointments'
  | 'medical-records'
  | 'billing'
  | 'staff'
  | 'springboot';
