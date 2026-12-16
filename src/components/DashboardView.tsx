import React from 'react';
import {
  Users,
  Stethoscope,
  CalendarCheck,
  Clock,
  Receipt,
  AlertCircle,
  CheckCircle2,
  XCircle,
} from 'lucide-react';
import type {
  Appointment,
  Bill,
  DashboardStats,
  Department,
  Doctor,
  NavTab,
  Patient,
  PublicUser,
} from '../types/hospital';

interface DashboardViewProps {
  stats: DashboardStats;
  appointments: Appointment[];
  patients: Patient[];
  doctors: Doctor[];
  departments: Department[];
  bills: Bill[];
  user: PublicUser;
  onNavigate: (tab: NavTab) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  stats,
  appointments,
  patients,
  doctors,
  departments,
  bills,
  user,
  onNavigate,
}) => {
  const patientMap = new Map(patients.map((p) => [p.id, p]));
  const doctorMap = new Map(doctors.map((d) => [d.id, d]));
  const deptMap = new Map(departments.map((d) => [d.id, d]));

  const todaysList = appointments.filter((a) => a.appointmentDate === stats.todayDate);
  const unpaidBills = bills.filter((b) => b.status !== 'PAID');

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-IN', {style: 'currency', currency: 'INR', maximumFractionDigits: 0}).format(
      val
    );

  const renderStatus = (status: Appointment['status']) => {
    switch (status) {
      case 'COMPLETED':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Completed</span>
          </span>
        );
      case 'CONFIRMED':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-blue-700">
            <CalendarCheck className="w-3.5 h-3.5" />
            <span>Confirmed</span>
          </span>
        );
      case 'CANCELLED':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700">
            <XCircle className="w-3.5 h-3.5" />
            <span>Cancelled</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
            <Clock className="w-3.5 h-3.5" />
            <span>Pending</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Hospital Operations Overview</h1>
        <p className="mt-1 text-sm text-slate-600">
          Live metrics for {stats.todayDate} · Signed in as {user.fullName}
        </p>
      </div>

      {/* 6 Required Dashboard Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Registered Patients</p>
            <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
              {stats.totalPatients}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('patients')}
              className="mt-3 text-xs font-medium text-blue-700 hover:underline"
            >
              View patient directory
            </button>
          </div>
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
            <Users className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Active Doctors</p>
            <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
              {stats.totalDoctors}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('doctors')}
              className="mt-3 text-xs font-medium text-blue-700 hover:underline"
            >
              View schedules & departments
            </button>
          </div>
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
            <Stethoscope className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Today&apos;s Appointments</p>
            <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
              {stats.todaysAppointments}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('appointments')}
              className="mt-3 text-xs font-medium text-blue-700 hover:underline"
            >
              Open appointment queue
            </button>
          </div>
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
            <CalendarCheck className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Pending Appointments</p>
            <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
              {stats.pendingAppointments}
            </p>
            <p className="mt-3 text-xs text-slate-500">Awaiting physician check-in</p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-50 text-amber-700 flex items-center justify-center">
            <Clock className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Total Billed Amount</p>
            <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
              {formatCurrency(stats.totalBillsAmount)}
            </p>
            <p className="mt-3 text-xs text-slate-500 tabular-nums">
              Across {stats.totalBillsCount} generated invoices
            </p>
          </div>
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-blue-700 flex items-center justify-center">
            <Receipt className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">Pending Payments</p>
            <p className="mt-2 text-3xl font-bold text-slate-900 tabular-nums">
              {formatCurrency(stats.pendingPaymentsAmount)}
            </p>
            <button
              type="button"
              onClick={() => onNavigate('billing')}
              className="mt-3 text-xs font-medium text-blue-700 hover:underline tabular-nums"
            >
              Collect {stats.pendingBillsCount} open invoices
            </button>
          </div>
          <div className="w-9 h-9 rounded-lg bg-rose-50 text-rose-700 flex items-center justify-center">
            <AlertCircle className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* Two-Column Operational Tables */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Today&apos;s Schedule</h2>
              <p className="text-xs text-slate-500">
                Outpatient consultations scheduled for {stats.todayDate}
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('appointments')}
              className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
            >
              Manage all
            </button>
          </div>

          {todaysList.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No appointments scheduled for today yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-5">Time</th>
                    <th className="py-2.5 px-4">Patient</th>
                    <th className="py-2.5 px-4">Doctor & Department</th>
                    <th className="py-2.5 px-5 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 text-sm">
                  {todaysList.map((appt) => {
                    const patient = patientMap.get(appt.patientId);
                    const doctor = doctorMap.get(appt.doctorId);
                    const dept = deptMap.get(appt.departmentId);
                    return (
                      <tr key={appt.id} className="hover:bg-slate-50/80">
                        <td className="py-3 px-5 font-mono text-xs text-slate-700 tabular-nums whitespace-nowrap">
                          {appt.appointmentTime}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900">
                            {patient?.fullName ?? 'Unknown Patient'}
                          </p>
                          <p className="text-xs text-slate-500 font-mono tabular-nums">
                            {patient?.patientCode}
                          </p>
                        </td>
                        <td className="py-3 px-4">
                          <p className="text-slate-900">{doctor?.fullName ?? 'Assigned Doctor'}</p>
                          <p className="text-xs text-slate-500">{dept?.name}</p>
                        </td>
                        <td className="py-3 px-5 text-right whitespace-nowrap">
                          {renderStatus(appt.status)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Open Invoices Watchlist */}
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
            <div>
              <h2 className="text-base font-semibold text-slate-900">Pending Invoices</h2>
              <p className="text-xs text-slate-500">Balances awaiting settlement</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('billing')}
              className="text-xs font-medium text-blue-700 hover:underline whitespace-nowrap"
            >
              Open billing
            </button>
          </div>

          {unpaidBills.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              All generated invoices have been paid in full.
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {unpaidBills.slice(0, 5).map((bill) => {
                const patient = patientMap.get(bill.patientId);
                const balance = bill.totalAmount - bill.paidAmount;
                return (
                  <div key={bill.id} className="px-6 py-3.5 flex items-center justify-between gap-4">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-slate-900 truncate">
                        {patient?.fullName ?? 'Patient'}
                      </p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        {bill.invoiceNumber} · {bill.status}
                      </p>
                    </div>
                    <div className="text-right shrink-0">
                      <p className="text-sm font-semibold text-slate-900 font-mono tabular-nums">
                        {formatCurrency(balance)}
                      </p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        of {formatCurrency(bill.totalAmount)}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
