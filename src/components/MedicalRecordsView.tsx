import React, {useMemo, useState} from 'react';
import {FilePlus2, Search, ShieldAlert, X} from 'lucide-react';
import {createMedicalRecord} from '../api/firestoreService';
import type {Doctor, MedicalRecord, Patient, PublicUser} from '../types/hospital';

interface MedicalRecordsViewProps {
  records: MedicalRecord[];
  patients: Patient[];
  doctors: Doctor[];
  user: PublicUser;
  todayDate: string;
  onRefresh: () => Promise<void>;
}

export const MedicalRecordsView: React.FC<MedicalRecordsViewProps> = ({
  records,
  patients,
  doctors,
  user,
  todayDate,
  onRefresh,
}) => {
  const [selectedPatientId, setSelectedPatientId] = useState<string | 'all'>('all');
  const [search, setSearch] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [feedback, setFeedback] = useState<{type: 'error' | 'success'; text: string} | null>(null);

  // Form state
  const [patientId, setPatientId] = useState<string>(patients[0]?.id ?? '');
  const [doctorId, setDoctorId] = useState<string>(user.doctorId ?? doctors[0]?.id ?? '');
  const [visitDate, setVisitDate] = useState<string>(todayDate);
  const [vitals, setVitals] = useState('BP 120/80 mmHg · HR 72 bpm · Temp 98.4 F');
  const [symptoms, setSymptoms] = useState('');
  const [diagnosis, setDiagnosis] = useState('');
  const [clinicalNotes, setClinicalNotes] = useState('');
  const [prescription, setPrescription] = useState('');

  const patientMap = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients]);
  const doctorMap = useMemo(() => new Map(doctors.map((d) => [d.id, d])), [doctors]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return records.filter((r) => {
      if (selectedPatientId !== 'all' && r.patientId !== selectedPatientId) return false;
      if (!q) return true;
      const patient = patientMap.get(r.patientId);
      return (
        r.diagnosis.toLowerCase().includes(q) ||
        r.clinicalNotes.toLowerCase().includes(q) ||
        (patient?.fullName.toLowerCase().includes(q) ?? false) ||
        (patient?.patientCode.toLowerCase().includes(q) ?? false)
      );
    });
  }, [records, selectedPatientId, search, patientMap]);

  if (user.role === 'RECEPTIONIST') {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-10 text-center max-w-lg mx-auto mt-10">
        <ShieldAlert className="w-8 h-8 text-rose-600 mx-auto" />
        <h2 className="mt-3 text-lg font-semibold text-slate-900">Restricted Clinical Area</h2>
        <p className="mt-1.5 text-sm text-slate-600">
          Medical diagnoses and physician clinical notes are accessible only to authorized Doctors
          and Hospital Administrators.
        </p>
      </div>
    );
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await createMedicalRecord(user.uid, {
        patientId: patientId || patients[0]?.id || '',
        doctorId: doctorId || doctors[0]?.id || '',
        visitDate,
        vitals,
        symptoms,
        diagnosis,
        clinicalNotes,
        prescription,
      });
      await onRefresh();
      setShowModal(false);
      setSymptoms('');
      setDiagnosis('');
      setClinicalNotes('');
      setPrescription('');
      setFeedback({type: 'success', text: 'Medical record saved to patient chart.'});
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save medical record.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Clinical Medical Records</h1>
          <p className="mt-1 text-sm text-slate-600">
            Authorized visit summaries, diagnoses, vitals, and prescriptions.
          </p>
        </div>
        <button
          type="button"
          onClick={() => {
            if (!patientId && patients[0]) setPatientId(patients[0].id);
            if (!doctorId) setDoctorId(user.doctorId ?? doctors[0]?.id ?? '');
            setShowModal(true);
          }}
          className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
        >
          <FilePlus2 className="w-4 h-4" />
          <span>Add Clinical Record</span>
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

      {/* Search & Patient Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search diagnoses, notes, or patient name..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>
        <select
          value={selectedPatientId}
          onChange={(e) => setSelectedPatientId(e.target.value)}
          className="px-3 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          <option value="all">All Patients</option>
          {patients.map((p) => (
            <option key={p.id} value={p.id}>
              {p.patientCode} · {p.fullName}
            </option>
          ))}
        </select>
      </div>

      {/* Records Feed */}
      <div className="space-y-4">
        {filtered.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-sm text-slate-600">
            No medical records match your current filter.
          </div>
        ) : (
          filtered.map((rec) => {
            const patient = patientMap.get(rec.patientId);
            const doctor = doctorMap.get(rec.doctorId);
            return (
              <div key={rec.id} className="bg-white border border-slate-200 rounded-xl p-6">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 pb-4 border-b border-slate-200">
                  <div>
                    <h3 className="text-base font-semibold text-slate-900">{rec.diagnosis}</h3>
                    <p className="text-xs text-slate-500 mt-0.5 tabular-nums">
                      {patient?.fullName} ({patient?.patientCode}) · Recorded by {doctor?.fullName}
                    </p>
                  </div>
                  <div className="text-left sm:text-right">
                    <p className="font-mono text-xs font-medium text-slate-700 tabular-nums">
                      Visit {rec.visitDate}
                    </p>
                    <p className="text-xs text-slate-500 font-mono tabular-nums">{rec.vitals}</p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 md:grid-cols-3 gap-4 text-sm">
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-1">Presenting Symptoms</p>
                    <p className="text-slate-800 leading-relaxed">{rec.symptoms}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-1">Physician Notes</p>
                    <p className="text-slate-800 leading-relaxed">{rec.clinicalNotes}</p>
                  </div>
                  <div>
                    <p className="text-xs font-medium text-slate-500 mb-1">Prescription</p>
                    <p className="text-slate-900 font-medium leading-relaxed">{rec.prescription}</p>
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>

      {/* Add Record Modal */}
      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="w-full max-w-xl bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">New Clinical Record</h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Patient *</label>
                  <select
                    value={patientId}
                    onChange={(e) => setPatientId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {patients.map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.patientCode} · {p.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Attending Doctor *
                  </label>
                  <select
                    value={doctorId}
                    onChange={(e) => setDoctorId(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                  >
                    {doctors.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.fullName}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Visit Date *
                  </label>
                  <input
                    type="date"
                    required
                    value={visitDate}
                    onChange={(e) => setVisitDate(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Vitals</label>
                  <input
                    type="text"
                    value={vitals}
                    onChange={(e) => setVitals(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Primary Diagnosis *
                </label>
                <input
                  type="text"
                  required
                  value={diagnosis}
                  onChange={(e) => setDiagnosis(e.target.value)}
                  placeholder="e.g. Acute Viral Upper Respiratory Infection"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">Symptoms</label>
                <input
                  type="text"
                  value={symptoms}
                  onChange={(e) => setSymptoms(e.target.value)}
                  placeholder="e.g. Low-grade fever, dry cough for 3 days"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Clinical Notes *
                </label>
                <textarea
                  rows={3}
                  required
                  value={clinicalNotes}
                  onChange={(e) => setClinicalNotes(e.target.value)}
                  placeholder="Examination findings, assessment, and follow-up plan..."
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Prescription / Medication
                </label>
                <textarea
                  rows={2}
                  value={prescription}
                  onChange={(e) => setPrescription(e.target.value)}
                  placeholder="Medication, dosage, and duration"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                >
                  Save Medical Record
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
