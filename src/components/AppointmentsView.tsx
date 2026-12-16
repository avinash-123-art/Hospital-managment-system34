import React, {useEffect, useMemo, useState} from 'react';
import {
  CalendarPlus,
  CheckCircle2,
  Clock,
  XCircle,
  CalendarCheck,
  Search,
  X,
} from 'lucide-react';
import {
  createAppointment,
  getDoctorAvailability,
  updateAppointmentStatus,
} from '../api/firestoreService';
import type {
  Appointment,
  AppointmentStatus,
  Department,
  Doctor,
  Patient,
  PublicUser,
} from '../types/hospital';

interface AppointmentsViewProps {
  appointments: Appointment[];
  patients: Patient[];
  doctors: Doctor[];
  departments: Department[];
  user: PublicUser;
  todayDate: string;
  onRefresh: () => Promise<void>;
}

export const AppointmentsView: React.FC<AppointmentsViewProps> = ({
  appointments,
  patients,
  doctors,
  departments,
  user,
  todayDate,
  onRefresh,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | AppointmentStatus>('ALL');
  const [search, setSearch] = useState('');
  const [showBookingModal, setShowBookingModal] = useState(false);
  const [feedback, setFeedback] = useState<{type: 'error' | 'success'; text: string} | null>(null);

  const activePatients = useMemo(() => patients.filter((p) => p.active), [patients]);
  const activeDoctors = useMemo(() => doctors.filter((d) => d.active), [doctors]);

  // Booking state
  const [patientId, setPatientId] = useState<string>(activePatients[0]?.id ?? '');
  const [departmentId, setDepartmentId] = useState<string>(departments[0]?.id ?? '');
  const [doctorId, setDoctorId] = useState<string>(activeDoctors[0]?.id ?? '');
  const [appointmentDate, setAppointmentDate] = useState<string>(todayDate);
  const [appointmentTime, setAppointmentTime] = useState<string>('');
  const [reason, setReason] = useState<string>('');
  const [slotMatrix, setSlotMatrix] = useState<{time: string; available: boolean}[]>([]);
  const [loadingSlots, setLoadingSlots] = useState(false);
  const [bookingError, setBookingError] = useState<string | null>(null);

  const patientMap = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients]);
  const doctorMap = useMemo(() => new Map(doctors.map((d) => [d.id, d])), [doctors]);
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);

  const deptDoctors = useMemo(
    () => activeDoctors.filter((d) => d.departmentId === departmentId),
    [activeDoctors, departmentId]
  );

  // Sync doctor when department changes in modal
  useEffect(() => {
    if (deptDoctors.length > 0 && !deptDoctors.some((d) => d.id === doctorId)) {
      setDoctorId(deptDoctors[0].id);
    }
  }, [deptDoctors, doctorId]);

  // Fetch live slot availability whenever modal open & doctor/date changes
  useEffect(() => {
    const selectedDoc = doctorMap.get(doctorId);
    if (!showBookingModal || !selectedDoc || !appointmentDate) return;
    let active = true;
    setLoadingSlots(true);
    getDoctorAvailability(selectedDoc, appointmentDate)
      .then((slots) => {
        if (!active) return;
        setSlotMatrix(slots);
        const firstFree = slots.find((s) => s.available);
        setAppointmentTime((prev) =>
          slots.some((s) => s.time === prev && s.available) ? prev : firstFree?.time ?? ''
        );
      })
      .catch(() => {
        if (active) setSlotMatrix([]);
      })
      .finally(() => {
        if (active) setLoadingSlots(false);
      });
    return () => {
      active = false;
    };
  }, [showBookingModal, doctorId, appointmentDate, doctorMap]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return appointments.filter((a) => {
      if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
      if (!q) return true;
      const p = patientMap.get(a.patientId);
      const d = doctorMap.get(a.doctorId);
      return (
        a.appointmentCode.toLowerCase().includes(q) ||
        (p?.fullName.toLowerCase().includes(q) ?? false) ||
        (p?.patientCode.toLowerCase().includes(q) ?? false) ||
        (d?.fullName.toLowerCase().includes(q) ?? false)
      );
    });
  }, [appointments, statusFilter, search, patientMap, doctorMap]);

  const openBookModal = () => {
    setBookingError(null);
    setPatientId(activePatients[0]?.id ?? '');
    const firstDept = departments[0]?.id ?? '';
    setDepartmentId(firstDept);
    const docInDept = activeDoctors.find((d) => d.departmentId === firstDept) ?? activeDoctors[0];
    if (docInDept) setDoctorId(docInDept.id);
    setAppointmentDate(todayDate);
    setReason('');
    setShowBookingModal(true);
  };

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError(null);
    if (!patientId || !doctorId || !departmentId) {
      setBookingError('Please select a patient, department, and doctor.');
      return;
    }
    if (!appointmentTime) {
      setBookingError('Please select an available time slot.');
      return;
    }
    try {
      const created = await createAppointment(user.uid, appointments, {
        patientId,
        doctorId,
        departmentId,
        appointmentDate,
        appointmentTime,
        reason,
      });
      await onRefresh();
      setShowBookingModal(false);
      setFeedback({
        type: 'success',
        text: `Appointment ${created.appointmentCode} booked for ${created.appointmentDate} at ${created.appointmentTime}.`,
      });
    } catch (err) {
      setBookingError(err instanceof Error ? err.message : 'Unable to book appointment.');
    }
  };

  const handleStatusChange = async (appt: Appointment, status: AppointmentStatus) => {
    setFeedback(null);
    try {
      await updateAppointmentStatus(appt, status);
      await onRefresh();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update status.',
      });
    }
  };

  const renderStatus = (status: AppointmentStatus) => {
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
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Appointment Scheduling</h1>
          <p className="mt-1 text-sm text-slate-600">
            Book outpatient visits with automatic double-booking conflict prevention.
          </p>
        </div>
        <button
          type="button"
          onClick={openBookModal}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <CalendarPlus className="w-4 h-4" />
          <span>Book Appointment</span>
        </button>
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-lg border text-sm flex items-center justify-between ${
            feedback.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search & Status Tabs */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by appointment ID, patient, or doctor..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
          {(['ALL', 'PENDING', 'CONFIRMED', 'COMPLETED', 'CANCELLED'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab === 'ALL' ? 'All' : tab.charAt(0) + tab.slice(1).toLowerCase()}
            </button>
          ))}
        </div>
      </div>

      {/* Appointments Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-600">
            No appointments match the selected filter.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Code & Slot</th>
                  <th className="py-3 px-4">Patient</th>
                  <th className="py-3 px-4">Doctor & Department</th>
                  <th className="py-3 px-4">Reason for Visit</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Workflow</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((a) => {
                  const patient = patientMap.get(a.patientId);
                  const doctor = doctorMap.get(a.doctorId);
                  const dept = deptMap.get(a.departmentId);
                  return (
                    <tr key={a.id} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5 whitespace-nowrap">
                        <p className="font-mono text-xs font-medium text-blue-700 tabular-nums">
                          {a.appointmentCode}
                        </p>
                        <p className="font-mono text-xs text-slate-600 tabular-nums mt-0.5">
                          {a.appointmentDate} · {a.appointmentTime}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-900">
                          {patient?.fullName ?? 'Patient'}
                        </p>
                        <p className="text-xs text-slate-500 font-mono tabular-nums">
                          {patient?.patientCode}
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-slate-900">{doctor?.fullName ?? 'Doctor'}</p>
                        <p className="text-xs text-slate-500">{dept?.name}</p>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        <p className="text-xs text-slate-700 line-clamp-2">{a.reason}</p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">{renderStatus(a.status)}</td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {a.status === 'PENDING' && (
                            <button
                              type="button"
                              onClick={() => handleStatusChange(a, 'CONFIRMED')}
                              className="px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md"
                            >
                              Confirm
                            </button>
                          )}
                          {(a.status === 'PENDING' || a.status === 'CONFIRMED') && (
                            <>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(a, 'COMPLETED')}
                                className="px-2.5 py-1 text-xs font-medium text-emerald-700 bg-emerald-50 hover:bg-emerald-100 rounded-md"
                              >
                                Complete
                              </button>
                              <button
                                type="button"
                                onClick={() => handleStatusChange(a, 'CANCELLED')}
                                className="px-2.5 py-1 text-xs font-medium text-rose-700 bg-rose-50 hover:bg-rose-100 rounded-md"
                              >
                                Cancel
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Book Appointment Modal */}
      {showBookingModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Book New Appointment</h2>
              <button
                type="button"
                onClick={() => setShowBookingModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleBook} className="p-6 space-y-4">
              {bookingError && (
                <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800">
                  {bookingError}
                </div>
              )}

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Select Patient *
                </label>
                <select
                  value={patientId}
                  onChange={(e) => setPatientId(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                >
                  {activePatients.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.patientCode} · {p.fullName}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Department *
                  </label>
                  <select
                    value={departmentId}
                    onChange={(e) => setDepartmentId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Doctor *</label>
                  <select
                    value={doctorId}
                    onChange={(e) => setDoctorId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
                  >
                    {deptDoctors.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        {doc.fullName} (₹{doc.consultationFee})
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Appointment Date *
                </label>
                <input
                  type="date"
                  required
                  value={appointmentDate}
                  onChange={(e) => setAppointmentDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1.5">
                  Select Available Time Slot *
                </label>
                {loadingSlots ? (
                  <p className="text-xs text-slate-500">Checking doctor schedule...</p>
                ) : (
                  <div className="grid grid-cols-4 gap-2">
                    {slotMatrix.map((slot) => {
                      const selected = appointmentTime === slot.time;
                      return (
                        <button
                          key={slot.time}
                          type="button"
                          disabled={!slot.available}
                          onClick={() => setAppointmentTime(slot.time)}
                          className={`py-2 px-2 text-xs font-mono rounded-lg border tabular-nums transition-colors ${
                            !slot.available
                              ? 'bg-slate-100 text-slate-400 border-slate-200 line-through cursor-not-allowed'
                              : selected
                              ? 'bg-blue-700 text-white border-blue-700 font-semibold'
                              : 'bg-white text-slate-800 border-slate-300 hover:border-blue-600'
                          }`}
                        >
                          {slot.time}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Visit Reason / Chief Complaint *
                </label>
                <input
                  type="text"
                  required
                  value={reason}
                  onChange={(e) => setReason(e.target.value)}
                  placeholder="e.g. Follow-up blood pressure review"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowBookingModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                >
                  Confirm Booking
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
