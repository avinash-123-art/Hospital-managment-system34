import fs from 'node:fs';
import path from 'node:path';
import type {MediCareDatabase} from './types.ts';

const DATA_DIR = process.env.VERCEL
  ? '/tmp/medicare-data'
  : path.resolve(process.cwd(), 'data');
const STORE_PATH = path.join(DATA_DIR, 'medicare_store.json');

function getTodayIso(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getRelativeIso(offsetDays: number): string {
  const dt = new Date();
  dt.setDate(dt.getDate() + offsetDays);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function createInitialSeed(): MediCareDatabase {
  const today = getTodayIso();
  const yesterday = getRelativeIso(-1);
  const twoDaysAgo = getRelativeIso(-2);
  const tomorrow = getRelativeIso(1);

  return {
    users: [],
    departments: [
      {
        id: 1,
        name: 'Cardiology',
        code: 'CARD',
        description: 'Cardiac diagnostics, hypertension, and non-invasive heart care.',
        floor: '2nd Floor · Wing A',
        active: true,
      },
      {
        id: 2,
        name: 'General Medicine',
        code: 'GENM',
        description: 'Primary adult consultations, preventive screenings, and acute care.',
        floor: '1st Floor · Wing B',
        active: true,
      },
      {
        id: 3,
        name: 'Orthopedics',
        code: 'ORTH',
        description: 'Joint mobility, fracture stabilization, and sports rehabilitation.',
        floor: '3rd Floor · Wing A',
        active: true,
      },
      {
        id: 4,
        name: 'Pediatrics',
        code: 'PEDI',
        description: 'Infant, child, and adolescent outpatient wellness and immunizations.',
        floor: '1st Floor · Wing C',
        active: true,
      },
      {
        id: 5,
        name: 'Neurology',
        code: 'NEUR',
        description: 'Migraine management, neuropathy evaluation, and neuro-consultations.',
        floor: '4th Floor · Wing B',
        active: true,
      },
    ],
    doctors: [
      {
        id: 1,
        doctorCode: 'DOC-101',
        fullName: 'Dr. Arvind Nair',
        email: 'arvind.nair@medicare.local',
        phone: '+91 98450 11201',
        departmentId: 1,
        specialization: 'Interventional Cardiology',
        qualification: 'MD, DM (Cardiology)',
        consultationFee: 900,
        availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        timeSlots: ['09:00', '09:30', '10:00', '10:30', '11:00', '14:00', '14:30', '15:00'],
        active: true,
      },
      {
        id: 2,
        doctorCode: 'DOC-102',
        fullName: 'Dr. Meera Kulkarni',
        email: 'meera.kulkarni@medicare.local',
        phone: '+91 98450 11202',
        departmentId: 2,
        specialization: 'Internal Medicine',
        qualification: 'MBBS, MD (General Medicine)',
        consultationFee: 600,
        availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        timeSlots: ['09:00', '09:30', '10:00', '11:00', '11:30', '16:00', '16:30'],
        active: true,
      },
      {
        id: 3,
        doctorCode: 'DOC-103',
        fullName: 'Dr. Rohan Deshmukh',
        email: 'rohan.deshmukh@medicare.local',
        phone: '+91 98450 11203',
        departmentId: 3,
        specialization: 'Orthopedic Surgery',
        qualification: 'MBBS, MS (Orthopedics)',
        consultationFee: 800,
        availableDays: ['Mon', 'Wed', 'Thu', 'Fri', 'Sat'],
        timeSlots: ['10:00', '10:30', '11:00', '11:30', '15:00', '15:30'],
        active: true,
      },
      {
        id: 4,
        doctorCode: 'DOC-104',
        fullName: 'Dr. Priya Ramanathan',
        email: 'priya.ramanathan@medicare.local',
        phone: '+91 98450 11204',
        departmentId: 4,
        specialization: 'Pediatric Care',
        qualification: 'MBBS, MD (Pediatrics)',
        consultationFee: 650,
        availableDays: ['Mon', 'Tue', 'Wed', 'Fri', 'Sat'],
        timeSlots: ['09:00', '09:30', '10:00', '10:30', '14:00', '14:30'],
        active: true,
      },
      {
        id: 5,
        doctorCode: 'DOC-105',
        fullName: 'Dr. Siddharth Verma',
        email: 'siddharth.verma@medicare.local',
        phone: '+91 98450 11205',
        departmentId: 5,
        specialization: 'Clinical Neurology',
        qualification: 'MD, DM (Neurology)',
        consultationFee: 950,
        availableDays: ['Tue', 'Wed', 'Thu', 'Fri'],
        timeSlots: ['10:00', '10:30', '11:00', '14:30', '15:00', '15:30'],
        active: true,
      },
    ],
    patients: [
      {
        id: 1,
        patientCode: 'PAT-2026-0001',
        fullName: 'Aarav Sharma',
        age: 42,
        gender: 'MALE',
        phone: '+91 98111 22001',
        email: 'aarav.sharma@example.com',
        address: '14 Lotus Residency, Indiranagar, Bengaluru',
        bloodGroup: 'O+',
        registrationDate: twoDaysAgo,
        active: true,
      },
      {
        id: 2,
        patientCode: 'PAT-2026-0002',
        fullName: 'Kavya Iyer',
        age: 29,
        gender: 'FEMALE',
        phone: '+91 98111 22002',
        email: 'kavya.iyer@example.com',
        address: '42 Parkview Apartments, Adyar, Chennai',
        bloodGroup: 'A+',
        registrationDate: twoDaysAgo,
        active: true,
      },
      {
        id: 3,
        patientCode: 'PAT-2026-0003',
        fullName: 'Vikram Patel',
        age: 56,
        gender: 'MALE',
        phone: '+91 98111 22003',
        email: 'vikram.patel@example.com',
        address: '88 Navrangpura Society, Ahmedabad',
        bloodGroup: 'B+',
        registrationDate: yesterday,
        active: true,
      },
      {
        id: 4,
        patientCode: 'PAT-2026-0004',
        fullName: 'Ananya Sen',
        age: 9,
        gender: 'FEMALE',
        phone: '+91 98111 22004',
        email: 'parent.sen@example.com',
        address: '21 Salt Lake Sector II, Kolkata',
        bloodGroup: 'AB+',
        registrationDate: yesterday,
        active: true,
      },
      {
        id: 5,
        patientCode: 'PAT-2026-0005',
        fullName: 'Nikhil Rao',
        age: 35,
        gender: 'MALE',
        phone: '+91 98111 22005',
        email: 'nikhil.rao@example.com',
        address: '7 Jubilee Hills Road 10, Hyderabad',
        bloodGroup: 'O-',
        registrationDate: today,
        active: true,
      },
    ],
    appointments: [
      {
        id: 1,
        appointmentCode: 'APT-2026-0001',
        patientId: 1,
        doctorId: 1,
        departmentId: 1,
        appointmentDate: today,
        appointmentTime: '09:30',
        reason: 'Routine ECG and blood pressure review',
        status: 'COMPLETED',
        createdAt: yesterday,
      },
      {
        id: 2,
        appointmentCode: 'APT-2026-0002',
        patientId: 2,
        doctorId: 2,
        departmentId: 2,
        appointmentDate: today,
        appointmentTime: '10:00',
        reason: 'Persistent seasonal fever and fatigue',
        status: 'CONFIRMED',
        createdAt: yesterday,
      },
      {
        id: 3,
        appointmentCode: 'APT-2026-0003',
        patientId: 3,
        doctorId: 3,
        departmentId: 3,
        appointmentDate: today,
        appointmentTime: '11:00',
        reason: 'Right knee stiffness and X-ray follow-up',
        status: 'PENDING',
        createdAt: today,
      },
      {
        id: 4,
        appointmentCode: 'APT-2026-0004',
        patientId: 4,
        doctorId: 4,
        departmentId: 4,
        appointmentDate: today,
        appointmentTime: '14:00',
        reason: 'Annual pediatric checkup and booster review',
        status: 'PENDING',
        createdAt: today,
      },
      {
        id: 5,
        appointmentCode: 'APT-2026-0005',
        patientId: 5,
        doctorId: 5,
        departmentId: 5,
        appointmentDate: tomorrow,
        appointmentTime: '10:30',
        reason: 'Recurring tension headaches evaluation',
        status: 'CONFIRMED',
        createdAt: today,
      },
    ],
    medicalRecords: [
      {
        id: 1,
        patientId: 1,
        doctorId: 1,
        appointmentId: 1,
        visitDate: today,
        diagnosis: 'Stage 1 Essential Hypertension (Controlled)',
        symptoms: 'Mild morning headache, occasional palpitations',
        clinicalNotes:
          'Resting ECG shows normal sinus rhythm. Continue low-sodium diet and brisk 30-minute daily walk. Re-evaluate lipid profile in 8 weeks.',
        prescription: 'Amlodipine 5mg OD after breakfast for 30 days',
        vitals: 'BP 128/82 mmHg · HR 74 bpm · SpO2 99%',
        createdAt: today,
      },
      {
        id: 2,
        patientId: 3,
        doctorId: 3,
        appointmentId: null,
        visitDate: twoDaysAgo,
        diagnosis: 'Early Medial Compartment Osteoarthritis (Right Knee)',
        symptoms: 'Pain ascending stairs, morning stiffness under 20 mins',
        clinicalNotes:
          'Advised quadriceps strengthening physiotherapy 3x/week and topical analgesic gel. Ordered weight-bearing AP radiograph.',
        prescription: 'Paracetamol 500mg SOS, Topical Diclofenac Gel BD',
        vitals: 'BP 132/84 mmHg · Temp 98.4 F · Weight 76 kg',
        createdAt: twoDaysAgo,
      },
    ],
    bills: [
      {
        id: 1,
        invoiceNumber: 'INV-2026-0001',
        patientId: 1,
        appointmentId: 1,
        doctorId: 1,
        consultationFee: 900,
        serviceItems: [
          {id: 'svc-1', description: '12-Lead Resting ECG', category: 'LAB', amount: 450},
          {id: 'svc-2', description: 'Lipid Profile Panel', category: 'LAB', amount: 650},
        ],
        totalAmount: 2000,
        paidAmount: 2000,
        status: 'PAID',
        issuedDate: today,
        notes: 'Settled at front desk after cardiology consultation.',
      },
      {
        id: 2,
        invoiceNumber: 'INV-2026-0002',
        patientId: 2,
        appointmentId: 2,
        doctorId: 2,
        consultationFee: 600,
        serviceItems: [
          {id: 'svc-3', description: 'Complete Blood Count (CBC)', category: 'LAB', amount: 400},
        ],
        totalAmount: 1000,
        paidAmount: 500,
        status: 'PARTIAL',
        issuedDate: today,
        notes: 'Advance deposit paid; balance due after lab report.',
      },
      {
        id: 3,
        invoiceNumber: 'INV-2026-0003',
        patientId: 3,
        appointmentId: 3,
        doctorId: 3,
        consultationFee: 800,
        serviceItems: [
          {id: 'svc-4', description: 'Digital Knee X-Ray (AP/Lat)', category: 'PROCEDURE', amount: 750},
          {id: 'svc-5', description: 'Orthopedic Knee Support Brace', category: 'PHARMACY', amount: 450},
        ],
        totalAmount: 2000,
        paidAmount: 0,
        status: 'PENDING',
        issuedDate: today,
        notes: 'Pending payment at reception.',
      },
    ],
    payments: [
      {
        id: 1,
        billId: 1,
        amount: 2000,
        method: 'CARD',
        referenceNumber: 'TXN-884120',
        paidAt: today,
        recordedByUserId: 1,
      },
      {
        id: 2,
        billId: 2,
        amount: 500,
        method: 'UPI',
        referenceNumber: 'UPI-441092',
        paidAt: today,
        recordedByUserId: 1,
      },
    ],
    counters: {
      user: 0,
      department: 5,
      doctor: 5,
      patient: 5,
      appointment: 5,
      medicalRecord: 2,
      bill: 3,
      payment: 2,
    },
  };
}

class MediCareStore {
  private data: MediCareDatabase;

  constructor() {
    this.data = this.load();
  }

  private load(): MediCareDatabase {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, {recursive: true});
    }
    if (!fs.existsSync(STORE_PATH)) {
      const seed = createInitialSeed();
      this.writeFileAtomic(seed);
      return seed;
    }
    try {
      const raw = fs.readFileSync(STORE_PATH, 'utf8');
      const parsed = JSON.parse(raw) as MediCareDatabase;
      return parsed;
    } catch {
      const seed = createInitialSeed();
      this.writeFileAtomic(seed);
      return seed;
    }
  }

  private writeFileAtomic(data: MediCareDatabase) {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, {recursive: true});
    }
    const tmpPath = `${STORE_PATH}.tmp`;
    fs.writeFileSync(tmpPath, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(tmpPath, STORE_PATH);
  }

  public save() {
    this.writeFileAtomic(this.data);
  }

  public get state(): MediCareDatabase {
    return this.data;
  }

  public resetSampleDataPreservingUsers() {
    const existingUsers = this.data.users;
    const existingUserCounter = this.data.counters.user;
    const fresh = createInitialSeed();
    fresh.users = existingUsers;
    fresh.counters.user = existingUserCounter;
    this.data = fresh;
    this.save();
  }
}

export const store = new MediCareStore();
export {getTodayIso};
