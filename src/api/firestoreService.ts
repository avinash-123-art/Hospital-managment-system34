import type {User as FirebaseUser} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {db, handleFirestoreError, OperationType} from '../firebase';
import type {
  Appointment,
  AppointmentStatus,
  Bill,
  BillServiceItem,
  DashboardStats,
  Department,
  Doctor,
  Gender,
  MedicalRecord,
  Patient,
  PaymentMethod,
  PublicUser,
  UserRole,
} from '../types/hospital';

const BOOTSTRAP_ADMIN_EMAIL = 'avinashbrother45@gmail.com';

export function getTodayIso(): string {
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function formatDateFromField(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString().slice(0, 10);
  }
  if (typeof val === 'string' && val.length >= 10) {
    return val.slice(0, 10);
  }
  return getTodayIso();
}

function makeSlotKey(doctorId: string, appointmentDate: string, appointmentTime: string): string {
  return `${doctorId}_${appointmentDate}_${appointmentTime.replace(':', '')}`;
}

function nextSequentialCode(prefix: string, existingCodes: string[], startAt = 1001): string {
  let maxNum = startAt - 1;
  for (const code of existingCodes) {
    const parts = code.split('-');
    const tail = Number(parts[parts.length - 1]);
    if (Number.isFinite(tail) && tail > maxNum) {
      maxNum = tail;
    }
  }
  const next = String(maxNum + 1).padStart(4, '0');
  return `${prefix}-${next}`;
}

function nextDoctorCode(existingCodes: string[]): string {
  let maxNum = 100;
  for (const code of existingCodes) {
    const tail = Number(code.replace('DOC-', ''));
    if (Number.isFinite(tail) && tail > maxNum) {
      maxNum = tail;
    }
  }
  return `DOC-${maxNum + 1}`;
}

export async function ensureStaffProfile(firebaseUser: FirebaseUser): Promise<PublicUser> {
  const path = `staffUsers/${firebaseUser.uid}`;
  const ref = doc(db, 'staffUsers', firebaseUser.uid);

  let snap;
  try {
    snap = await getDoc(ref);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, path);
  }

  if (snap.exists()) {
    const data = snap.data();
    if (data.active === false) {
      throw new Error('Your staff account has been deactivated by an administrator.');
    }
    return {
      uid: firebaseUser.uid,
      fullName: String(data.fullName || firebaseUser.displayName || 'Hospital Staff'),
      email: String(data.email || firebaseUser.email || ''),
      role: (data.role as UserRole) || 'RECEPTIONIST',
      doctorId: (data.doctorId as string | null | undefined) ?? null,
      active: Boolean(data.active),
      createdAt: formatDateFromField(data.createdAt),
    };
  }

  const email = (firebaseUser.email || '').trim().toLowerCase();
  const role: UserRole = email === BOOTSTRAP_ADMIN_EMAIL ? 'ADMIN' : 'RECEPTIONIST';
  const fullName = (firebaseUser.displayName || email.split('@')[0] || 'MediCare Staff').slice(0, 100);

  try {
    await setDoc(ref, {
      uid: firebaseUser.uid,
      fullName,
      email,
      role,
      doctorId: null,
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }

  return {
    uid: firebaseUser.uid,
    fullName,
    email,
    role,
    doctorId: null,
    active: true,
    createdAt: getTodayIso(),
  };
}

export async function seedSampleHospitalDataIfEmpty(adminUid: string): Promise<boolean> {
  const seedRef = doc(db, 'meta', 'seedState');
  let seedSnap;
  try {
    seedSnap = await getDoc(seedRef);
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, 'meta/seedState');
  }

  if (seedSnap.exists()) {
    return false;
  }

  const today = getTodayIso();
  const year = new Date().getFullYear();

  try {
    // Batch 1: Departments & Patients
    const batch1 = writeBatch(db);
    const departmentsData = [
      {
        id: 'dept_card',
        name: 'Cardiology',
        code: 'CARD',
        description: 'Heart, vascular diagnostics, ECG, and cardiac outpatient care.',
        floor: '2nd Floor · Wing A',
      },
      {
        id: 'dept_ortho',
        name: 'Orthopedics',
        code: 'ORTHO',
        description: 'Bone, joint, sports injury, and rehabilitation clinic.',
        floor: '1st Floor · Wing B',
      },
      {
        id: 'dept_peds',
        name: 'Pediatrics',
        code: 'PEDS',
        description: 'Infant, child, and adolescent preventive and acute medicine.',
        floor: '1st Floor · Wing A',
      },
      {
        id: 'dept_neuro',
        name: 'Neurology',
        code: 'NEURO',
        description: 'Neurological disorders, migraine clinic, and nerve diagnostics.',
        floor: '3rd Floor · Wing A',
      },
      {
        id: 'dept_gen',
        name: 'General Medicine',
        code: 'GENMED',
        description: 'Primary adult medicine, chronic disease management, and triage.',
        floor: 'Ground Floor · Wing C',
      },
    ];

    for (const d of departmentsData) {
      batch1.set(doc(db, 'departments', d.id), {
        name: d.name,
        code: d.code,
        description: d.description,
        floor: d.floor,
        active: true,
        createdAt: serverTimestamp(),
      });
    }

    const patientsData = [
      {
        id: 'pat_1001',
        patientCode: `PAT-${year}-1001`,
        fullName: 'Aarav Mehta',
        age: 42,
        gender: 'MALE' as Gender,
        phone: '+91 98201 44120',
        email: 'aarav.mehta@example.com',
        address: '402 Palm Grove, Indiranagar, Bengaluru',
        bloodGroup: 'O+',
      },
      {
        id: 'pat_1002',
        patientCode: `PAT-${year}-1002`,
        fullName: 'Priya Nair',
        age: 34,
        gender: 'FEMALE' as Gender,
        phone: '+91 98450 22918',
        email: 'priya.nair@example.com',
        address: '19 MG Road, Ashok Nagar, Bengaluru',
        bloodGroup: 'A+',
      },
      {
        id: 'pat_1003',
        patientCode: `PAT-${year}-1003`,
        fullName: 'Vikram Singhania',
        age: 58,
        gender: 'MALE' as Gender,
        phone: '+91 98112 77834',
        email: 'vikram.s@example.com',
        address: '78 Koramangala 4th Block, Bengaluru',
        bloodGroup: 'B+',
      },
      {
        id: 'pat_1004',
        patientCode: `PAT-${year}-1004`,
        fullName: 'Meera Krishnan',
        age: 29,
        gender: 'FEMALE' as Gender,
        phone: '+91 97410 55321',
        email: 'meera.k@example.com',
        address: '12 Jayanagar 3rd Block, Bengaluru',
        bloodGroup: 'AB+',
      },
      {
        id: 'pat_1005',
        patientCode: `PAT-${year}-1005`,
        fullName: 'Kabir Deshmukh',
        age: 11,
        gender: 'MALE' as Gender,
        phone: '+91 99001 88745',
        email: 'parent.deshmukh@example.com',
        address: '214 Whitefield Main Rd, Bengaluru',
        bloodGroup: 'O-',
      },
    ];

    for (const p of patientsData) {
      batch1.set(doc(db, 'patients', p.id), {
        patientCode: p.patientCode,
        fullName: p.fullName,
        age: p.age,
        gender: p.gender,
        phone: p.phone,
        email: p.email,
        address: p.address,
        bloodGroup: p.bloodGroup,
        registrationDate: today,
        active: true,
        createdByUid: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch1.commit();

    // Batch 2: Doctors (requires departments to exist)
    const batch2 = writeBatch(db);
    const doctorsData = [
      {
        id: 'doc_101',
        doctorCode: 'DOC-101',
        fullName: 'Dr. Ananya Sharma',
        email: 'ananya.sharma@medicare.local',
        phone: '+91 98800 10101',
        departmentId: 'dept_card',
        specialization: 'Interventional Cardiology',
        qualification: 'MD, DM (Cardiology)',
        consultationFee: 900,
        availableDays: ['Mon', 'Tue', 'Thu', 'Fri'],
        timeSlots: ['09:00', '09:30', '10:00', '10:30', '11:00', '14:00', '14:30'],
      },
      {
        id: 'doc_102',
        doctorCode: 'DOC-102',
        fullName: 'Dr. Rajesh Iyer',
        email: 'rajesh.iyer@medicare.local',
        phone: '+91 98800 10102',
        departmentId: 'dept_ortho',
        specialization: 'Joint Replacement & Spine',
        qualification: 'MS (Orthopedics)',
        consultationFee: 800,
        availableDays: ['Mon', 'Wed', 'Fri', 'Sat'],
        timeSlots: ['09:30', '10:00', '10:30', '11:30', '15:00', '15:30'],
      },
      {
        id: 'doc_103',
        doctorCode: 'DOC-103',
        fullName: 'Dr. Sneha Kulkarni',
        email: 'sneha.kulkarni@medicare.local',
        phone: '+91 98800 10103',
        departmentId: 'dept_peds',
        specialization: 'Pediatric Care & Immunization',
        qualification: 'MD (Pediatrics)',
        consultationFee: 650,
        availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
        timeSlots: ['09:00', '09:30', '10:00', '11:00', '16:00', '16:30'],
      },
      {
        id: 'doc_104',
        doctorCode: 'DOC-104',
        fullName: 'Dr. Arjun Menon',
        email: 'arjun.menon@medicare.local',
        phone: '+91 98800 10104',
        departmentId: 'dept_neuro',
        specialization: 'Clinical Neurology',
        qualification: 'MD, DM (Neurology)',
        consultationFee: 1000,
        availableDays: ['Tue', 'Thu', 'Sat'],
        timeSlots: ['10:00', '10:30', '11:00', '14:00', '14:30', '15:00'],
      },
      {
        id: 'doc_105',
        doctorCode: 'DOC-105',
        fullName: 'Dr. Farah Siddiqui',
        email: 'farah.siddiqui@medicare.local',
        phone: '+91 98800 10105',
        departmentId: 'dept_gen',
        specialization: 'Internal Medicine',
        qualification: 'MBBS, MD (General Medicine)',
        consultationFee: 600,
        availableDays: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'],
        timeSlots: ['09:00', '09:30', '10:00', '10:30', '11:00', '14:00', '15:00'],
      },
    ];

    for (const d of doctorsData) {
      batch2.set(doc(db, 'doctors', d.id), {
        doctorCode: d.doctorCode,
        fullName: d.fullName,
        email: d.email,
        phone: d.phone,
        departmentId: d.departmentId,
        specialization: d.specialization,
        qualification: d.qualification,
        consultationFee: d.consultationFee,
        availableDays: d.availableDays,
        timeSlots: d.timeSlots,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    await batch2.commit();

    // Batch 3: Appointments (created as PENDING), Slots, Medical Records, Bills (created as PENDING with paidAmount 0)
    const batch3 = writeBatch(db);
    const apptsData = [
      {
        id: 'apt_1001',
        appointmentCode: `APT-${year}-1001`,
        patientId: 'pat_1001',
        doctorId: 'doc_101',
        departmentId: 'dept_card',
        appointmentDate: today,
        appointmentTime: '09:30',
        reason: 'Routine cardiac follow-up & ECG review',
        finalStatus: 'CONFIRMED' as AppointmentStatus,
      },
      {
        id: 'apt_1002',
        appointmentCode: `APT-${year}-1002`,
        patientId: 'pat_1002',
        doctorId: 'doc_105',
        departmentId: 'dept_gen',
        appointmentDate: today,
        appointmentTime: '10:00',
        reason: 'Persistent fever and seasonal fatigue',
        finalStatus: 'PENDING' as AppointmentStatus,
      },
      {
        id: 'apt_1003',
        appointmentCode: `APT-${year}-1003`,
        patientId: 'pat_1003',
        doctorId: 'doc_102',
        departmentId: 'dept_ortho',
        appointmentDate: today,
        appointmentTime: '10:30',
        reason: 'Right knee osteoarthritis assessment',
        finalStatus: 'COMPLETED' as AppointmentStatus,
      },
      {
        id: 'apt_1004',
        appointmentCode: `APT-${year}-1004`,
        patientId: 'pat_1004',
        doctorId: 'doc_104',
        departmentId: 'dept_neuro',
        appointmentDate: today,
        appointmentTime: '14:00',
        reason: 'Recurring migraine consultation',
        finalStatus: 'PENDING' as AppointmentStatus,
      },
      {
        id: 'apt_1005',
        appointmentCode: `APT-${year}-1005`,
        patientId: 'pat_1005',
        doctorId: 'doc_103',
        departmentId: 'dept_peds',
        appointmentDate: today,
        appointmentTime: '16:00',
        reason: 'Annual immunization & growth check',
        finalStatus: 'CONFIRMED' as AppointmentStatus,
      },
    ];

    for (const a of apptsData) {
      batch3.set(doc(db, 'appointments', a.id), {
        appointmentCode: a.appointmentCode,
        patientId: a.patientId,
        doctorId: a.doctorId,
        departmentId: a.departmentId,
        appointmentDate: a.appointmentDate,
        appointmentTime: a.appointmentTime,
        reason: a.reason,
        status: 'PENDING',
        createdByUid: adminUid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      batch3.set(
        doc(db, 'appointmentSlots', makeSlotKey(a.doctorId, a.appointmentDate, a.appointmentTime)),
        {
          doctorId: a.doctorId,
          appointmentDate: a.appointmentDate,
          appointmentTime: a.appointmentTime,
          appointmentId: a.id,
          active: true,
          createdAt: serverTimestamp(),
        }
      );
    }

    batch3.set(doc(db, 'medicalRecords', 'rec_1001'), {
      patientId: 'pat_1003',
      doctorId: 'doc_102',
      appointmentId: 'apt_1003',
      visitDate: today,
      diagnosis: 'Early Medial Compartment Osteoarthritis (Right Knee)',
      symptoms: 'Morning stiffness lasting 20 minutes, discomfort ascending stairs.',
      clinicalNotes:
        'No joint effusion. Mild crepitus on flexion. Recommended quadriceps strengthening physiotherapy.',
      prescription: 'Tab. Acetaminophen 650mg SOS; Topical Diclofenac Gel BD x 14 days',
      vitals: 'BP 128/82 mmHg · HR 76 bpm · SpO2 98%',
      createdByUid: adminUid,
      createdAt: serverTimestamp(),
    });

    batch3.set(doc(db, 'medicalRecords', 'rec_1002'), {
      patientId: 'pat_1001',
      doctorId: 'doc_101',
      appointmentId: 'apt_1001',
      visitDate: today,
      diagnosis: 'Controlled Essential Hypertension',
      symptoms: 'Asymptomatic on current regimen.',
      clinicalNotes: '12-lead ECG normal sinus rhythm. Continue low-sodium diet and monitor weekly.',
      prescription: 'Tab. Telmisartan 40mg OD morning',
      vitals: 'BP 122/78 mmHg · HR 72 bpm · Temp 98.4 F',
      createdByUid: adminUid,
      createdAt: serverTimestamp(),
    });

    batch3.set(doc(db, 'bills', 'bill_1001'), {
      invoiceNumber: `INV-${year}-1001`,
      patientId: 'pat_1003',
      appointmentId: 'apt_1003',
      doctorId: 'doc_102',
      consultationFee: 800,
      serviceItems: [
        {id: 'si-1', description: 'Digital X-Ray Knee AP/Lateral', category: 'LAB', amount: 650},
        {id: 'si-2', description: 'Orthopedic Brace & Dressing', category: 'PROCEDURE', amount: 350},
      ],
      totalAmount: 1800,
      paidAmount: 0,
      status: 'PENDING',
      issuedDate: today,
      notes: 'Settled at front desk via Card.',
      createdByUid: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch3.set(doc(db, 'bills', 'bill_1002'), {
      invoiceNumber: `INV-${year}-1002`,
      patientId: 'pat_1001',
      appointmentId: 'apt_1001',
      doctorId: 'doc_101',
      consultationFee: 900,
      serviceItems: [
        {id: 'si-3', description: '12-Lead ECG Screening', category: 'LAB', amount: 450},
        {id: 'si-4', description: 'Lipid Profile Panel', category: 'LAB', amount: 750},
      ],
      totalAmount: 2100,
      paidAmount: 0,
      status: 'PENDING',
      issuedDate: today,
      notes: 'Partial advance collected; balance due after lab report.',
      createdByUid: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    batch3.set(doc(db, 'bills', 'bill_1003'), {
      invoiceNumber: `INV-${year}-1003`,
      patientId: 'pat_1004',
      appointmentId: 'apt_1004',
      doctorId: 'doc_104',
      consultationFee: 1000,
      serviceItems: [
        {id: 'si-5', description: 'Neurology Initial Consultation Kit', category: 'PROCEDURE', amount: 250},
      ],
      totalAmount: 1250,
      paidAmount: 0,
      status: 'PENDING',
      issuedDate: today,
      notes: 'Awaiting patient checkout.',
      createdByUid: adminUid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await batch3.commit();

    // Batch 4: Set realistic appointment statuses, record initial bill payments, and write seed sentinel
    const batch4 = writeBatch(db);
    for (const a of apptsData) {
      if (a.finalStatus !== 'PENDING') {
        batch4.update(doc(db, 'appointments', a.id), {
          status: a.finalStatus,
          updatedAt: serverTimestamp(),
        });
      }
    }

    batch4.update(doc(db, 'bills', 'bill_1001'), {
      paidAmount: 1800,
      status: 'PAID',
      updatedAt: serverTimestamp(),
    });
    batch4.set(doc(db, 'bills', 'bill_1001', 'payments', 'pay_1001'), {
      billId: 'bill_1001',
      amount: 1800,
      method: 'CARD',
      referenceNumber: 'TXN-884120',
      paidAt: today,
      recordedByUid: adminUid,
      createdAt: serverTimestamp(),
    });

    batch4.update(doc(db, 'bills', 'bill_1002'), {
      paidAmount: 1000,
      status: 'PARTIAL',
      updatedAt: serverTimestamp(),
    });
    batch4.set(doc(db, 'bills', 'bill_1002', 'payments', 'pay_1002'), {
      billId: 'bill_1002',
      amount: 1000,
      method: 'UPI',
      referenceNumber: 'UPI-552091',
      paidAt: today,
      recordedByUid: adminUid,
      createdAt: serverTimestamp(),
    });

    batch4.set(seedRef, {
      seeded: true,
      seededByUid: adminUid,
      seededAt: serverTimestamp(),
    });

    await batch4.commit();
    return true;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'seedSampleHospitalData');
  }
}

export interface HospitalWorkspaceData {
  stats: DashboardStats;
  patients: Patient[];
  doctors: Doctor[];
  departments: Department[];
  appointments: Appointment[];
  medicalRecords: MedicalRecord[];
  bills: Bill[];
}

export async function fetchHospitalWorkspaceData(role: UserRole): Promise<HospitalWorkspaceData> {
  const today = getTodayIso();

  try {
    const [deptSnap, docSnap, patSnap, apptSnap, billSnap] = await Promise.all([
      getDocs(query(collection(db, 'departments'), limit(100))),
      getDocs(query(collection(db, 'doctors'), limit(100))),
      getDocs(query(collection(db, 'patients'), limit(100))),
      getDocs(query(collection(db, 'appointments'), limit(100))),
      getDocs(query(collection(db, 'bills'), limit(100))),
    ]);

    const departments: Department[] = deptSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          name: String(data.name || ''),
          code: String(data.code || ''),
          description: String(data.description || ''),
          floor: String(data.floor || ''),
          active: Boolean(data.active),
        };
      })
      .sort((a, b) => a.name.localeCompare(b.name));

    const doctors: Doctor[] = docSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          doctorCode: String(data.doctorCode || ''),
          fullName: String(data.fullName || ''),
          email: String(data.email || ''),
          phone: String(data.phone || ''),
          departmentId: String(data.departmentId || ''),
          specialization: String(data.specialization || ''),
          qualification: String(data.qualification || ''),
          consultationFee: Number(data.consultationFee || 0),
          availableDays: Array.isArray(data.availableDays) ? data.availableDays.map(String) : [],
          timeSlots: Array.isArray(data.timeSlots) ? data.timeSlots.map(String) : [],
          active: Boolean(data.active),
        };
      })
      .sort((a, b) => a.doctorCode.localeCompare(b.doctorCode));

    const patients: Patient[] = patSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          patientCode: String(data.patientCode || ''),
          fullName: String(data.fullName || ''),
          age: Number(data.age || 0),
          gender: (data.gender as Gender) || 'OTHER',
          phone: String(data.phone || ''),
          email: String(data.email || ''),
          address: String(data.address || ''),
          bloodGroup: String(data.bloodGroup || ''),
          registrationDate: String(data.registrationDate || today),
          active: Boolean(data.active),
          createdByUid: String(data.createdByUid || ''),
        };
      })
      .sort((a, b) => b.patientCode.localeCompare(a.patientCode));

    const appointments: Appointment[] = apptSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          appointmentCode: String(data.appointmentCode || ''),
          patientId: String(data.patientId || ''),
          doctorId: String(data.doctorId || ''),
          departmentId: String(data.departmentId || ''),
          appointmentDate: String(data.appointmentDate || today),
          appointmentTime: String(data.appointmentTime || '09:00'),
          reason: String(data.reason || ''),
          status: (data.status as AppointmentStatus) || 'PENDING',
          createdByUid: String(data.createdByUid || ''),
          createdAt: formatDateFromField(data.createdAt),
        };
      })
      .sort((a, b) =>
        `${b.appointmentDate} ${b.appointmentTime}`.localeCompare(
          `${a.appointmentDate} ${a.appointmentTime}`
        )
      );

    const bills: Bill[] = billSnap.docs
      .map((d) => {
        const data = d.data();
        return {
          id: d.id,
          invoiceNumber: String(data.invoiceNumber || ''),
          patientId: String(data.patientId || ''),
          appointmentId: (data.appointmentId as string | null | undefined) ?? null,
          doctorId: (data.doctorId as string | null | undefined) ?? null,
          consultationFee: Number(data.consultationFee || 0),
          serviceItems: Array.isArray(data.serviceItems)
            ? (data.serviceItems as BillServiceItem[])
            : [],
          totalAmount: Number(data.totalAmount || 0),
          paidAmount: Number(data.paidAmount || 0),
          status: (data.status as Bill['status']) || 'PENDING',
          issuedDate: String(data.issuedDate || today),
          notes: String(data.notes || ''),
          createdByUid: String(data.createdByUid || ''),
          payments: [],
        };
      })
      .sort((a, b) => b.invoiceNumber.localeCompare(a.invoiceNumber));

    let medicalRecords: MedicalRecord[] = [];
    if (role === 'ADMIN' || role === 'DOCTOR') {
      const recSnap = await getDocs(query(collection(db, 'medicalRecords'), limit(100)));
      medicalRecords = recSnap.docs
        .map((d) => {
          const data = d.data();
          return {
            id: d.id,
            patientId: String(data.patientId || ''),
            doctorId: String(data.doctorId || ''),
            appointmentId: (data.appointmentId as string | null | undefined) ?? null,
            visitDate: String(data.visitDate || today),
            diagnosis: String(data.diagnosis || ''),
            symptoms: String(data.symptoms || ''),
            clinicalNotes: String(data.clinicalNotes || ''),
            prescription: String(data.prescription || ''),
            vitals: String(data.vitals || ''),
            createdByUid: String(data.createdByUid || ''),
            createdAt: formatDateFromField(data.createdAt),
          };
        })
        .sort((a, b) => b.visitDate.localeCompare(a.visitDate));
    }

    const activePatients = patients.filter((p) => p.active);
    const activeDoctors = doctors.filter((d) => d.active);
    const todaysAppointments = appointments.filter(
      (a) => a.appointmentDate === today && a.status !== 'CANCELLED'
    );
    const pendingAppointments = appointments.filter((a) => a.status === 'PENDING');
    const totalBillsAmount = bills.reduce((sum, b) => sum + b.totalAmount, 0);
    const pendingPaymentsAmount = bills.reduce(
      (sum, b) => sum + Math.max(0, b.totalAmount - b.paidAmount),
      0
    );
    const pendingBillsCount = bills.filter((b) => b.status !== 'PAID').length;

    const stats: DashboardStats = {
      totalPatients: activePatients.length,
      totalDoctors: activeDoctors.length,
      todaysAppointments: todaysAppointments.length,
      pendingAppointments: pendingAppointments.length,
      totalBillsCount: bills.length,
      totalBillsAmount,
      pendingBillsCount,
      pendingPaymentsAmount,
      todayDate: today,
    };

    return {
      stats,
      patients,
      doctors,
      departments,
      appointments,
      medicalRecords,
      bills,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'hospitalWorkspace');
  }
}

export async function createPatient(
  uid: string,
  existingPatients: Patient[],
  input: {
    fullName: string;
    age: number;
    gender: Gender;
    phone: string;
    email: string;
    address: string;
    bloodGroup: string;
  }
): Promise<{id: string; patientCode: string; fullName: string}> {
  const year = new Date().getFullYear();
  const patientCode = nextSequentialCode(
    `PAT-${year}`,
    existingPatients.map((p) => p.patientCode),
    1001
  );
  const id = `pat_${Date.now()}`;
  const path = `patients/${id}`;

  try {
    await setDoc(doc(db, 'patients', id), {
      patientCode,
      fullName: input.fullName.trim().slice(0, 100),
      age: Math.max(0, Math.min(130, Number(input.age))),
      gender: input.gender,
      phone: input.phone.trim().slice(0, 30),
      email: input.email.trim().slice(0, 120),
      address: input.address.trim().slice(0, 250),
      bloodGroup: (input.bloodGroup || 'O+').trim().slice(0, 10),
      registrationDate: getTodayIso(),
      active: true,
      createdByUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {id, patientCode, fullName: input.fullName.trim()};
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updatePatient(
  id: string,
  input: {
    fullName: string;
    age: number;
    gender: Gender;
    phone: string;
    email: string;
    address: string;
    bloodGroup: string;
  }
): Promise<void> {
  const path = `patients/${id}`;
  try {
    await updateDoc(doc(db, 'patients', id), {
      fullName: input.fullName.trim().slice(0, 100),
      age: Math.max(0, Math.min(130, Number(input.age))),
      gender: input.gender,
      phone: input.phone.trim().slice(0, 30),
      email: input.email.trim().slice(0, 120),
      address: input.address.trim().slice(0, 250),
      bloodGroup: (input.bloodGroup || 'O+').trim().slice(0, 10),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function togglePatientActive(id: string, active: boolean): Promise<void> {
  const path = `patients/${id}`;
  try {
    await updateDoc(doc(db, 'patients', id), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function deletePatient(id: string): Promise<void> {
  try {
    const [appts, recs, bills] = await Promise.all([
      getDocs(query(collection(db, 'appointments'), where('patientId', '==', id), limit(1))),
      getDocs(query(collection(db, 'medicalRecords'), where('patientId', '==', id), limit(1))),
      getDocs(query(collection(db, 'bills'), where('patientId', '==', id), limit(1))),
    ]);

    if (!appts.empty || !recs.empty || !bills.empty) {
      throw new Error(
        'Cannot delete patient with existing appointments, medical records, or bills. Deactivate the patient instead.'
      );
    }

    await deleteDoc(doc(db, 'patients', id));
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Cannot delete patient')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.DELETE, `patients/${id}`);
  }
}

export async function createDepartment(input: {
  name: string;
  code: string;
  floor: string;
  description: string;
}): Promise<void> {
  const cleanCode = input.code
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 16);
  if (cleanCode.length < 2) {
    throw new Error('Department code must be at least 2 alphanumeric characters.');
  }
  const id = `dept_${cleanCode.toLowerCase()}_${Date.now().toString().slice(-4)}`;
  const path = `departments/${id}`;
  try {
    await setDoc(doc(db, 'departments', id), {
      name: input.name.trim().slice(0, 80),
      code: cleanCode,
      floor: (input.floor.trim() || 'Ground Floor').slice(0, 60),
      description: input.description.trim().slice(0, 300),
      active: true,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function createDoctor(
  existingDoctors: Doctor[],
  input: {
    fullName: string;
    email: string;
    phone: string;
    departmentId: string;
    specialization: string;
    qualification: string;
    consultationFee: number;
    availableDays: string[];
    timeSlots: string[];
  }
): Promise<void> {
  const doctorCode = nextDoctorCode(existingDoctors.map((d) => d.doctorCode));
  const id = `doc_${Date.now()}`;
  const path = `doctors/${id}`;
  try {
    await setDoc(doc(db, 'doctors', id), {
      doctorCode,
      fullName: input.fullName.trim().slice(0, 100),
      email: input.email.trim().toLowerCase().slice(0, 120),
      phone: input.phone.trim().slice(0, 30),
      departmentId: input.departmentId,
      specialization: input.specialization.trim().slice(0, 100),
      qualification: (input.qualification.trim() || 'MBBS, MD').slice(0, 100),
      consultationFee: Math.max(0, Math.min(50000, Number(input.consultationFee))),
      availableDays: input.availableDays.length ? input.availableDays.slice(0, 7) : ['Mon', 'Wed', 'Fri'],
      timeSlots: input.timeSlots.length ? input.timeSlots.slice(0, 24) : ['09:00', '10:00', '14:00'],
      active: true,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function updateDoctor(
  id: string,
  input: {
    fullName: string;
    email: string;
    phone: string;
    departmentId: string;
    specialization: string;
    qualification: string;
    consultationFee: number;
    availableDays: string[];
  }
): Promise<void> {
  const path = `doctors/${id}`;
  try {
    await updateDoc(doc(db, 'doctors', id), {
      fullName: input.fullName.trim().slice(0, 100),
      email: input.email.trim().toLowerCase().slice(0, 120),
      phone: input.phone.trim().slice(0, 30),
      departmentId: input.departmentId,
      specialization: input.specialization.trim().slice(0, 100),
      qualification: (input.qualification.trim() || 'MBBS, MD').slice(0, 100),
      consultationFee: Math.max(0, Math.min(50000, Number(input.consultationFee))),
      availableDays: input.availableDays.length ? input.availableDays.slice(0, 7) : ['Mon', 'Wed', 'Fri'],
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}

export async function getDoctorAvailability(
  doctor: Doctor,
  date: string
): Promise<{time: string; available: boolean}[]> {
  try {
    const snap = await getDocs(
      query(collection(db, 'appointmentSlots'), where('doctorId', '==', doctor.id), limit(100))
    );
    const bookedTimes = new Set<string>();
    for (const d of snap.docs) {
      const data = d.data();
      if (data.appointmentDate === date && data.active === true) {
        bookedTimes.add(String(data.appointmentTime));
      }
    }
    return doctor.timeSlots.map((time) => ({
      time,
      available: !bookedTimes.has(time),
    }));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'appointmentSlots');
  }
}

export async function createAppointment(
  uid: string,
  existingAppointments: Appointment[],
  input: {
    patientId: string;
    doctorId: string;
    departmentId: string;
    appointmentDate: string;
    appointmentTime: string;
    reason: string;
  }
): Promise<{appointmentCode: string; appointmentDate: string; appointmentTime: string}> {
  const year = new Date().getFullYear();
  const appointmentCode = nextSequentialCode(
    `APT-${year}`,
    existingAppointments.map((a) => a.appointmentCode),
    1001
  );
  const id = `apt_${Date.now()}`;
  const slotKey = makeSlotKey(input.doctorId, input.appointmentDate, input.appointmentTime);
  const apptRef = doc(db, 'appointments', id);
  const slotRef = doc(db, 'appointmentSlots', slotKey);

  try {
    await runTransaction(db, async (tx) => {
      const slotSnap = await tx.get(slotRef);
      if (slotSnap.exists() && slotSnap.data().active === true) {
        throw new Error(
          `Double-booking prevented: Doctor already has an appointment on ${input.appointmentDate} at ${input.appointmentTime}.`
        );
      }

      tx.set(apptRef, {
        appointmentCode,
        patientId: input.patientId,
        doctorId: input.doctorId,
        departmentId: input.departmentId,
        appointmentDate: input.appointmentDate,
        appointmentTime: input.appointmentTime,
        reason: input.reason.trim().slice(0, 250),
        status: 'PENDING',
        createdByUid: uid,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      if (slotSnap.exists()) {
        tx.update(slotRef, {
          active: true,
          appointmentId: id,
        });
      } else {
        tx.set(slotRef, {
          doctorId: input.doctorId,
          appointmentDate: input.appointmentDate,
          appointmentTime: input.appointmentTime,
          appointmentId: id,
          active: true,
          createdAt: serverTimestamp(),
        });
      }
    });

    return {
      appointmentCode,
      appointmentDate: input.appointmentDate,
      appointmentTime: input.appointmentTime,
    };
  } catch (err) {
    if (err instanceof Error && err.message.startsWith('Double-booking prevented')) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `appointments/${id}`);
  }
}

export async function updateAppointmentStatus(
  appointment: Appointment,
  status: AppointmentStatus
): Promise<void> {
  const apptRef = doc(db, 'appointments', appointment.id);
  const slotKey = makeSlotKey(
    appointment.doctorId,
    appointment.appointmentDate,
    appointment.appointmentTime
  );
  const slotRef = doc(db, 'appointmentSlots', slotKey);

  try {
    await runTransaction(db, async (tx) => {
      const slotSnap = status === 'CANCELLED' ? await tx.get(slotRef) : null;
      tx.update(apptRef, {
        status,
        updatedAt: serverTimestamp(),
      });
      if (status === 'CANCELLED' && slotSnap?.exists() && slotSnap.data().appointmentId === appointment.id) {
        tx.delete(slotRef);
      }
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `appointments/${appointment.id}`);
  }
}

export async function createMedicalRecord(
  uid: string,
  input: {
    patientId: string;
    doctorId: string;
    visitDate: string;
    vitals: string;
    symptoms: string;
    diagnosis: string;
    clinicalNotes: string;
    prescription: string;
  }
): Promise<void> {
  const id = `rec_${Date.now()}`;
  const path = `medicalRecords/${id}`;
  try {
    await setDoc(doc(db, 'medicalRecords', id), {
      patientId: input.patientId,
      doctorId: input.doctorId,
      appointmentId: null,
      visitDate: input.visitDate,
      vitals: input.vitals.trim().slice(0, 200),
      symptoms: input.symptoms.trim().slice(0, 400),
      diagnosis: input.diagnosis.trim().slice(0, 200),
      clinicalNotes: input.clinicalNotes.trim().slice(0, 1500),
      prescription: input.prescription.trim().slice(0, 500),
      createdByUid: uid,
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function createBill(
  uid: string,
  existingBills: Bill[],
  input: {
    patientId: string;
    doctorId: string;
    consultationFee: number;
    serviceItems: Omit<BillServiceItem, 'id'>[];
    notes: string;
  }
): Promise<{invoiceNumber: string; totalAmount: number}> {
  const year = new Date().getFullYear();
  const invoiceNumber = nextSequentialCode(
    `INV-${year}`,
    existingBills.map((b) => b.invoiceNumber),
    1001
  );

  const items: BillServiceItem[] = input.serviceItems
    .filter((s) => s.description.trim().length > 0)
    .slice(0, 25)
    .map((s, idx) => ({
      id: `si_${Date.now()}_${idx}`,
      description: s.description.trim().slice(0, 120),
      category: s.category,
      amount: Math.max(0, Number(s.amount) || 0),
    }));

  const fee = Math.max(0, Number(input.consultationFee) || 0);
  const totalAmount = fee + items.reduce((sum, s) => sum + s.amount, 0);
  if (totalAmount <= 0) {
    throw new Error('Invoice total must be greater than zero.');
  }

  const id = `bill_${Date.now()}`;
  const path = `bills/${id}`;
  try {
    await setDoc(doc(db, 'bills', id), {
      invoiceNumber,
      patientId: input.patientId,
      doctorId: input.doctorId || null,
      appointmentId: null,
      consultationFee: fee,
      serviceItems: items,
      totalAmount,
      paidAmount: 0,
      status: 'PENDING',
      issuedDate: getTodayIso(),
      notes: input.notes.trim().slice(0, 300),
      createdByUid: uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return {invoiceNumber, totalAmount};
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, path);
  }
}

export async function recordPayment(
  billId: string,
  uid: string,
  input: {
    amount: number;
    method: PaymentMethod;
    referenceNumber: string;
  }
): Promise<void> {
  const billRef = doc(db, 'bills', billId);
  const paymentId = `pay_${Date.now()}`;
  const paymentRef = doc(db, 'bills', billId, 'payments', paymentId);

  try {
    await runTransaction(db, async (tx) => {
      const snap = await tx.get(billRef);
      if (!snap.exists()) {
        throw new Error('Invoice not found.');
      }
      const data = snap.data();
      const totalAmount = Number(data.totalAmount || 0);
      const paidAmount = Number(data.paidAmount || 0);
      const remaining = totalAmount - paidAmount;
      const amount = Number(input.amount);

      if (!Number.isFinite(amount) || amount <= 0 || amount > remaining) {
        throw new Error(`Payment amount must be between 1 and ${remaining}.`);
      }

      const nextPaid = paidAmount + amount;
      const nextStatus = nextPaid >= totalAmount ? 'PAID' : 'PARTIAL';

      tx.update(billRef, {
        paidAmount: nextPaid,
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });

      tx.set(paymentRef, {
        billId,
        amount,
        method: input.method,
        referenceNumber: (input.referenceNumber.trim() || `PAY-${Date.now().toString().slice(-6)}`).slice(0, 60),
        paidAt: getTodayIso(),
        recordedByUid: uid,
        createdAt: serverTimestamp(),
      });
    });
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.startsWith('Invoice not found') || err.message.startsWith('Payment amount must be'))
    ) {
      throw err;
    }
    handleFirestoreError(err, OperationType.WRITE, `bills/${billId}/payments/${paymentId}`);
  }
}

export async function listStaffUsers(): Promise<PublicUser[]> {
  try {
    const snap = await getDocs(query(collection(db, 'staffUsers'), limit(50)));
    return snap.docs
      .map((d) => {
        const data = d.data();
        return {
          uid: String(data.uid || d.id),
          fullName: String(data.fullName || ''),
          email: String(data.email || ''),
          role: (data.role as UserRole) || 'RECEPTIONIST',
          doctorId: (data.doctorId as string | null | undefined) ?? null,
          active: Boolean(data.active),
          createdAt: formatDateFromField(data.createdAt),
        };
      })
      .sort((a, b) => a.fullName.localeCompare(b.fullName));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'staffUsers');
  }
}

export async function updateStaffUser(
  targetUid: string,
  patch: {role?: UserRole; doctorId?: string | null; active?: boolean}
): Promise<void> {
  const path = `staffUsers/${targetUid}`;
  try {
    await updateDoc(doc(db, 'staffUsers', targetUid), {
      ...patch,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, path);
  }
}
