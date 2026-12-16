import React, {useMemo, useState} from 'react';
import {Plus, Building2, Clock, CheckCircle2, Edit3, X} from 'lucide-react';
import {createDepartment, createDoctor, updateDoctor} from '../api/firestoreService';
import type {Department, Doctor, PublicUser} from '../types/hospital';

interface DoctorsViewProps {
  doctors: Doctor[];
  departments: Department[];
  user: PublicUser;
  onRefresh: () => Promise<void>;
}

const WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const DEFAULT_SLOTS = ['09:00', '09:30', '10:00', '10:30', '11:00', '14:00', '14:30', '15:00'];

export const DoctorsView: React.FC<DoctorsViewProps> = ({
  doctors,
  departments,
  user,
  onRefresh,
}) => {
  const [selectedDeptId, setSelectedDeptId] = useState<string | 'all'>('all');
  const [showDoctorModal, setShowDoctorModal] = useState(false);
  const [showDeptModal, setShowDeptModal] = useState(false);
  const [editingDoctor, setEditingDoctor] = useState<Doctor | null>(null);
  const [feedback, setFeedback] = useState<{type: 'error' | 'success'; text: string} | null>(null);

  // Doctor form
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [departmentId, setDepartmentId] = useState<string>(departments[0]?.id ?? '');
  const [specialization, setSpecialization] = useState('');
  const [qualification, setQualification] = useState('MBBS, MD');
  const [consultationFee, setConsultationFee] = useState('700');
  const [availableDays, setAvailableDays] = useState<string[]>(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);

  // Department form
  const [deptName, setDeptName] = useState('');
  const [deptCode, setDeptCode] = useState('');
  const [deptFloor, setDeptFloor] = useState('');
  const [deptDesc, setDeptDesc] = useState('');

  const isAdmin = user.role === 'ADMIN';
  const deptMap = useMemo(() => new Map(departments.map((d) => [d.id, d])), [departments]);

  const filteredDoctors = useMemo(() => {
    if (selectedDeptId === 'all') return doctors;
    return doctors.filter((d) => d.departmentId === selectedDeptId);
  }, [doctors, selectedDeptId]);

  const openAddDoctor = () => {
    setEditingDoctor(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setDepartmentId(departments[0]?.id ?? '');
    setSpecialization('');
    setQualification('MBBS, MD');
    setConsultationFee('700');
    setAvailableDays(['Mon', 'Tue', 'Wed', 'Thu', 'Fri']);
    setShowDoctorModal(true);
  };

  const openEditDoctor = (d: Doctor) => {
    setEditingDoctor(d);
    setFullName(d.fullName);
    setEmail(d.email);
    setPhone(d.phone);
    setDepartmentId(d.departmentId);
    setSpecialization(d.specialization);
    setQualification(d.qualification);
    setConsultationFee(String(d.consultationFee));
    setAvailableDays(d.availableDays);
    setShowDoctorModal(true);
  };

  const toggleDay = (day: string) => {
    setAvailableDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day]
    );
  };

  const handleSaveDoctor = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      if (editingDoctor) {
        await updateDoctor(editingDoctor.id, {
          fullName,
          email,
          phone,
          departmentId,
          specialization,
          qualification,
          consultationFee: Number(consultationFee),
          availableDays: availableDays.length ? availableDays : ['Mon', 'Wed', 'Fri'],
        });
        setFeedback({type: 'success', text: `Updated profile for ${fullName}.`});
      } else {
        await createDoctor(doctors, {
          fullName,
          email,
          phone,
          departmentId,
          specialization,
          qualification,
          consultationFee: Number(consultationFee),
          availableDays: availableDays.length ? availableDays : ['Mon', 'Wed', 'Fri'],
          timeSlots: DEFAULT_SLOTS,
        });
        setFeedback({type: 'success', text: `Added ${fullName} to hospital roster.`});
      }
      await onRefresh();
      setShowDoctorModal(false);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save doctor.',
      });
    }
  };

  const handleCreateDept = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      await createDepartment({
        name: deptName,
        code: deptCode,
        floor: deptFloor,
        description: deptDesc,
      });
      await onRefresh();
      setShowDeptModal(false);
      setDeptName('');
      setDeptCode('');
      setDeptFloor('');
      setDeptDesc('');
      setFeedback({type: 'success', text: `Department ${deptName} added.`});
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to add department.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Doctors & Departments</h1>
          <p className="mt-1 text-sm text-slate-600">
            Browse specialist schedules, consultation fees, and clinical departments.
          </p>
        </div>
        {isAdmin && (
          <div className="flex items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => setShowDeptModal(true)}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-white border border-slate-300 hover:bg-slate-50 text-slate-800 text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
            >
              <Building2 className="w-4 h-4 text-slate-500" />
              <span>Add Department</span>
            </button>
            <button
              type="button"
              onClick={openAddDoctor}
              className="inline-flex items-center gap-2 px-4 py-2 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Add Doctor</span>
            </button>
          </div>
        )}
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

      {/* Department Filter Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg overflow-x-auto">
        <button
          type="button"
          onClick={() => setSelectedDeptId('all')}
          className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
            selectedDeptId === 'all'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          All Departments ({departments.length})
        </button>
        {departments.map((dept) => (
          <button
            key={dept.id}
            type="button"
            onClick={() => setSelectedDeptId(dept.id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap ${
              selectedDeptId === dept.id
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            {dept.name}
          </button>
        ))}
      </div>

      {/* Doctors Listing Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-3 px-5">Code</th>
                <th className="py-3 px-4">Physician</th>
                <th className="py-3 px-4">Department & Specialization</th>
                <th className="py-3 px-4">Weekly Availability</th>
                <th className="py-3 px-4 text-right">Fee</th>
                <th className="py-3 px-5 text-right">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filteredDoctors.map((doc) => {
                const dept = deptMap.get(doc.departmentId);
                return (
                  <tr key={doc.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-mono text-xs font-medium text-blue-700 tabular-nums whitespace-nowrap">
                      {doc.doctorCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{doc.fullName}</p>
                      <p className="text-xs text-slate-500">
                        {doc.qualification} · {doc.phone}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-slate-900">{dept?.name ?? 'General'}</p>
                      <p className="text-xs text-slate-500">{doc.specialization}</p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-xs font-medium text-slate-800">
                        {doc.availableDays.join(' · ')}
                      </p>
                      <p className="text-xs text-slate-500 inline-flex items-center gap-1 mt-0.5 tabular-nums">
                        <Clock className="w-3 h-3" />
                        <span>
                          {doc.timeSlots[0]} – {doc.timeSlots[doc.timeSlots.length - 1]} (
                          {doc.timeSlots.length} slots)
                        </span>
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      ₹{doc.consultationFee}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-3">
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{doc.active ? 'Available' : 'Inactive'}</span>
                        </span>
                        {isAdmin && (
                          <button
                            type="button"
                            onClick={() => openEditDoctor(doc)}
                            title="Edit Doctor"
                            className="p-1.5 text-slate-500 hover:text-blue-700 hover:bg-blue-50 rounded-md"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Departments Summary Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {departments.map((dept) => {
          const count = doctors.filter((d) => d.departmentId === dept.id && d.active).length;
          return (
            <div key={dept.id} className="bg-white border border-slate-200 rounded-xl p-5">
              <div className="flex items-center justify-between">
                <h3 className="text-base font-semibold text-slate-900">{dept.name}</h3>
                <span className="font-mono text-xs text-slate-500">{dept.code}</span>
              </div>
              <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">{dept.description}</p>
              <p className="mt-3 text-xs text-slate-500 tabular-nums">
                {dept.floor} · {count} active {count === 1 ? 'physician' : 'physicians'}
              </p>
            </div>
          );
        })}
      </div>

      {/* Add/Edit Doctor Modal */}
      {showDoctorModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                {editingDoctor ? `Edit ${editingDoctor.fullName}` : 'Add New Doctor'}
              </h2>
              <button
                type="button"
                onClick={() => setShowDoctorModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleSaveDoctor} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Doctor Full Name *
                  </label>
                  <input
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Dr. Kavita Rao"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Email *</label>
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Phone *</label>
                  <input
                    type="text"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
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
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Consultation Fee (INR) *
                  </label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={consultationFee}
                    onChange={(e) => setConsultationFee(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Specialization
                  </label>
                  <input
                    type="text"
                    value={specialization}
                    onChange={(e) => setSpecialization(e.target.value)}
                    placeholder="e.g. Non-invasive Cardiology"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Qualification
                  </label>
                  <input
                    type="text"
                    value={qualification}
                    onChange={(e) => setQualification(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block text-xs font-medium text-slate-700 mb-1.5">
                    Available Days
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {WEEKDAYS.map((day) => {
                      const active = availableDays.includes(day);
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => toggleDay(day)}
                          className={`px-3 py-1.5 text-xs font-medium rounded-md border transition-colors ${
                            active
                              ? 'bg-blue-700 text-white border-blue-700'
                              : 'bg-white text-slate-700 border-slate-300 hover:bg-slate-50'
                          }`}
                        >
                          {day}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDoctorModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                >
                  {editingDoctor ? 'Save Changes' : 'Add Doctor'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Department Modal */}
      {showDeptModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Add Department</h2>
              <button
                type="button"
                onClick={() => setShowDeptModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateDept} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Department Name *
                </label>
                <input
                  type="text"
                  required
                  value={deptName}
                  onChange={(e) => setDeptName(e.target.value)}
                  placeholder="Dermatology"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Code *</label>
                  <input
                    type="text"
                    required
                    value={deptCode}
                    onChange={(e) => setDeptCode(e.target.value)}
                    placeholder="DERM"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Floor / Wing
                  </label>
                  <input
                    type="text"
                    value={deptFloor}
                    onChange={(e) => setDeptFloor(e.target.value)}
                    placeholder="2nd Floor · Wing C"
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Description
                </label>
                <textarea
                  rows={2}
                  value={deptDesc}
                  onChange={(e) => setDeptDesc(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowDeptModal(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                >
                  Create Department
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
