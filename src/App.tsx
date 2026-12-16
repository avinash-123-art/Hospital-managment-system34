import {useCallback, useEffect, useState} from 'react';
import {onAuthStateChanged, signOut} from 'firebase/auth';
import {Menu, Stethoscope} from 'lucide-react';
import {auth} from './firebase';
import {
  ensureStaffProfile,
  fetchHospitalWorkspaceData,
  seedSampleHospitalDataIfEmpty,
} from './api/firestoreService';
import {AuthScreen} from './components/AuthScreen';
import {Sidebar} from './components/Sidebar';
import {DashboardView} from './components/DashboardView';
import {PatientsView} from './components/PatientsView';
import {DoctorsView} from './components/DoctorsView';
import {AppointmentsView} from './components/AppointmentsView';
import {MedicalRecordsView} from './components/MedicalRecordsView';
import {BillingView} from './components/BillingView';
import {StaffView} from './components/StaffView';
import {SpringBootView} from './components/SpringBootView';
import type {
  Appointment,
  Bill,
  DashboardStats,
  Department,
  Doctor,
  MedicalRecord,
  NavTab,
  Patient,
  PublicUser,
} from './types/hospital';

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [user, setUser] = useState<PublicUser | null>(null);
  const [activeTab, setActiveTab] = useState<NavTab>('dashboard');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [doctors, setDoctors] = useState<Doctor[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [medicalRecords, setMedicalRecords] = useState<MedicalRecord[]>([]);
  const [bills, setBills] = useState<Bill[]>([]);
  const [loadingData, setLoadingData] = useState(false);
  const [dataError, setDataError] = useState<string | null>(null);

  const refreshHospitalData = useCallback(async (currentUser: PublicUser) => {
    setLoadingData(true);
    setDataError(null);
    try {
      const data = await fetchHospitalWorkspaceData(currentUser.role);
      setStats(data.stats);
      setPatients(data.patients);
      setDoctors(data.doctors);
      setDepartments(data.departments);
      setAppointments(data.appointments);
      setMedicalRecords(data.medicalRecords);
      setBills(data.bills);
    } catch (err) {
      setDataError(err instanceof Error ? err.message : 'Unable to load hospital records.');
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!firebaseUser) {
        setUser(null);
        setStats(null);
        setPatients([]);
        setDoctors([]);
        setDepartments([]);
        setAppointments([]);
        setMedicalRecords([]);
        setBills([]);
        setAuthReady(true);
        return;
      }

      try {
        setAuthError(null);
        const profile = await ensureStaffProfile(firebaseUser);
        setUser(profile);
        setActiveTab('dashboard');
        if (profile.role === 'ADMIN') {
          await seedSampleHospitalDataIfEmpty(profile.uid);
        }
        await refreshHospitalData(profile);
      } catch (err) {
        const msg = err instanceof Error ? err.message : 'Unable to verify staff profile.';
        setAuthError(msg);
        await signOut(auth).catch(() => undefined);
        setUser(null);
      } finally {
        setAuthReady(true);
      }
    });

    return () => unsubscribe();
  }, [refreshHospitalData]);

  const handleLogout = async () => {
    await signOut(auth);
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center">
        <div className="flex items-center gap-2.5 text-sm text-slate-600">
          <Stethoscope className="w-5 h-5 text-blue-700" />
          <span>Connecting to MediCare database...</span>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen externalError={authError} />;
  }

  const tabTitles: Record<NavTab, string> = {
    dashboard: 'Dashboard',
    patients: 'Patients',
    doctors: 'Doctors & Departments',
    appointments: 'Appointments',
    'medical-records': 'Medical Records',
    billing: 'Billing & Invoices',
    staff: 'Staff & Access',
    springboot: 'Spring Boot Code',
  };

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        user={user}
        onLogout={handleLogout}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
      />

      <div className="flex-1 flex flex-col min-w-0">
        {/* Contextual Top Bar */}
        <header className="bg-white border-b border-slate-200 px-6 py-3.5 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 -ml-2 text-slate-600 hover:text-slate-900 rounded-lg"
              aria-label="Open navigation"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div className="text-sm text-slate-500 flex items-center gap-2 truncate">
              <span className="font-medium text-slate-700">MediCare</span>
              <span aria-hidden="true">/</span>
              <span className="font-semibold text-slate-900 truncate">{tabTitles[activeTab]}</span>
            </div>
          </div>

          <div className="text-xs text-slate-600 whitespace-nowrap shrink-0">
            {user.fullName} · {user.role}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 p-6 lg:p-8 max-w-7xl w-full mx-auto">
          {dataError && (
            <div className="mb-6 p-3.5 rounded-lg bg-rose-50 border border-rose-200 text-sm text-rose-800">
              {dataError}
            </div>
          )}

          {loadingData && !stats ? (
            <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-500">
              Loading hospital records from Cloud Firestore...
            </div>
          ) : (
            <>
              {activeTab === 'dashboard' && stats && (
                <DashboardView
                  stats={stats}
                  appointments={appointments}
                  patients={patients}
                  doctors={doctors}
                  departments={departments}
                  bills={bills}
                  user={user}
                  onNavigate={setActiveTab}
                />
              )}

              {activeTab === 'patients' && (
                <PatientsView
                  patients={patients}
                  user={user}
                  onRefresh={() => refreshHospitalData(user)}
                />
              )}

              {activeTab === 'doctors' && (
                <DoctorsView
                  doctors={doctors}
                  departments={departments}
                  user={user}
                  onRefresh={() => refreshHospitalData(user)}
                />
              )}

              {activeTab === 'appointments' && stats && (
                <AppointmentsView
                  appointments={appointments}
                  patients={patients}
                  doctors={doctors}
                  departments={departments}
                  user={user}
                  todayDate={stats.todayDate}
                  onRefresh={() => refreshHospitalData(user)}
                />
              )}

              {activeTab === 'medical-records' && stats && (
                <MedicalRecordsView
                  records={medicalRecords}
                  patients={patients}
                  doctors={doctors}
                  user={user}
                  todayDate={stats.todayDate}
                  onRefresh={() => refreshHospitalData(user)}
                />
              )}

              {activeTab === 'billing' && (
                <BillingView
                  bills={bills}
                  patients={patients}
                  doctors={doctors}
                  user={user}
                  onRefresh={() => refreshHospitalData(user)}
                />
              )}

              {activeTab === 'staff' && user.role === 'ADMIN' && (
                <StaffView doctors={doctors} currentUser={user} />
              )}

              {activeTab === 'springboot' && <SpringBootView />}
            </>
          )}
        </main>
      </div>
    </div>
  );
}
