import React, {useMemo, useState} from 'react';
import {
  Search,
  UserPlus,
  Edit3,
  Eye,
  Trash2,
  Power,
  CheckCircle2,
  AlertCircle,
  X,
} from 'lucide-react';
import {
  createPatient,
  deletePatient,
  togglePatientActive,
  updatePatient,
} from '../api/firestoreService';
import type {Gender, Patient, PublicUser} from '../types/hospital';

interface PatientsViewProps {
  patients: Patient[];
  user: PublicUser;
  onRefresh: () => Promise<void>;
}

export const PatientsView: React.FC<PatientsViewProps> = ({patients, user, onRefresh}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [modalMode, setModalMode] = useState<'create' | 'edit' | 'view' | null>(null);
  const [selectedPatient, setSelectedPatient] = useState<Patient | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{type: 'error' | 'success'; text: string} | null>(null);
  const [submitting, setSubmitting] = useState(false);

  // Form fields
  const [fullName, setFullName] = useState('');
  const [age, setAge] = useState('30');
  const [gender, setGender] = useState<Gender>('MALE');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [bloodGroup, setBloodGroup] = useState('O+');

  const canModify = user.role === 'ADMIN' || user.role === 'RECEPTIONIST';
  const canDelete = user.role === 'ADMIN';

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return patients.filter((p) => {
      if (statusFilter === 'active' && !p.active) return false;
      if (statusFilter === 'inactive' && p.active) return false;
      if (!q) return true;
      return (
        p.fullName.toLowerCase().includes(q) ||
        p.patientCode.toLowerCase().includes(q) ||
        p.phone.toLowerCase().includes(q) ||
        p.email.toLowerCase().includes(q)
      );
    });
  }, [patients, search, statusFilter]);

  const openCreate = () => {
    setSelectedPatient(null);
    setFullName('');
    setAge('30');
    setGender('MALE');
    setPhone('');
    setEmail('');
    setAddress('');
    setBloodGroup('O+');
    setFeedback(null);
    setModalMode('create');
  };

  const openEdit = (p: Patient) => {
    setSelectedPatient(p);
    setFullName(p.fullName);
    setAge(String(p.age));
    setGender(p.gender);
    setPhone(p.phone);
    setEmail(p.email);
    setAddress(p.address);
    setBloodGroup(p.bloodGroup);
    setFeedback(null);
    setModalMode('edit');
  };

  const openView = (p: Patient) => {
    setSelectedPatient(p);
    setModalMode('view');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      if (modalMode === 'create') {
        const created = await createPatient(user.uid, patients, {
          fullName,
          age: Number(age),
          gender,
          phone,
          email,
          address,
          bloodGroup,
        });
        setFeedback({
          type: 'success',
          text: `Registered ${created.fullName} (${created.patientCode}).`,
        });
      } else if (modalMode === 'edit' && selectedPatient) {
        await updatePatient(selectedPatient.id, {
          fullName,
          age: Number(age),
          gender,
          phone,
          email,
          address,
          bloodGroup,
        });
        setFeedback({type: 'success', text: `Updated record for ${fullName}.`});
      }
      await onRefresh();
      setModalMode(null);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to save patient.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (p: Patient) => {
    setFeedback(null);
    try {
      await togglePatientActive(p.id, !p.active);
      await onRefresh();
      setFeedback({
        type: 'success',
        text: `${p.fullName} marked as ${!p.active ? 'Active' : 'Inactive'}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Action failed.',
      });
    }
  };

  const handleDelete = async (id: string) => {
    setFeedback(null);
    try {
      await deletePatient(id);
      setConfirmDeleteId(null);
      await onRefresh();
      setFeedback({type: 'success', text: 'Patient record removed.'});
    } catch (err) {
      setConfirmDeleteId(null);
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to delete patient.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Patient Directory</h1>
          <p className="mt-1 text-sm text-slate-600">
            Register patients, look up unique IDs, and manage active clinical profiles.
          </p>
        </div>
        {canModify && (
          <button
            type="button"
            onClick={openCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <UserPlus className="w-4 h-4" />
            <span>Register Patient</span>
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-lg border text-sm flex items-center justify-between gap-3 ${
            feedback.type === 'error'
              ? 'bg-rose-50 border-rose-200 text-rose-800'
              : 'bg-emerald-50 border-emerald-200 text-emerald-800'
          }`}
        >
          <span>{feedback.text}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            className="text-xs font-medium underline shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Search and Segmented Filter */}
      <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by Patient ID, name, phone, or email..."
            className="w-full pl-10 pr-4 py-2 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-600"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start">
          {(['all', 'active', 'inactive'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors capitalize whitespace-nowrap ${
                statusFilter === tab
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
      </div>

      {/* Patient Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {filtered.length === 0 ? (
          <div className="p-10 text-center">
            <p className="text-sm text-slate-600">No patients match your current search criteria.</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Patient ID</th>
                  <th className="py-3 px-4">Full Name & Demographics</th>
                  <th className="py-3 px-4">Contact</th>
                  <th className="py-3 px-4">Registered</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 font-mono text-xs font-medium text-blue-700 tabular-nums whitespace-nowrap">
                      {p.patientCode}
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">{p.fullName}</p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {p.age} yrs · {p.gender} · Blood {p.bloodGroup}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="text-slate-800 font-mono text-xs tabular-nums">{p.phone}</p>
                      <p className="text-xs text-slate-500">{p.email || 'No email'}</p>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-xs text-slate-600 tabular-nums whitespace-nowrap">
                      {p.registrationDate}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {p.active ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>Active</span>
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                          <AlertCircle className="w-3.5 h-3.5" />
                          <span>Inactive</span>
                        </span>
                      )}
                    </td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => openView(p)}
                          title="View Details"
                          className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        {canModify && (
                          <>
                            <button
                              type="button"
                              onClick={() => openEdit(p)}
                              title="Edit Patient"
                              className="p-1.5 text-slate-600 hover:text-blue-700 hover:bg-blue-50 rounded-md transition-colors"
                            >
                              <Edit3 className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleToggleActive(p)}
                              title={p.active ? 'Deactivate Patient' : 'Reactivate Patient'}
                              className="p-1.5 text-slate-600 hover:text-amber-700 hover:bg-amber-50 rounded-md transition-colors"
                            >
                              <Power className="w-4 h-4" />
                            </button>
                          </>
                        )}
                        {canDelete && (
                          confirmDeleteId === p.id ? (
                            <div className="inline-flex items-center gap-1 ml-1">
                              <button
                                type="button"
                                onClick={() => handleDelete(p.id)}
                                className="px-2 py-1 text-xs font-medium bg-rose-600 text-white rounded hover:bg-rose-700"
                              >
                                Confirm
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2 py-1 text-xs font-medium bg-slate-100 text-slate-700 rounded hover:bg-slate-200"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(p.id)}
                              title="Delete Patient"
                              className="p-1.5 text-slate-600 hover:text-rose-700 hover:bg-rose-50 rounded-md transition-colors"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          )
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Modal for Create / Edit / View */}
      {modalMode && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40">
          <div className="w-full max-w-lg bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                {modalMode === 'create'
                  ? 'Register New Patient'
                  : modalMode === 'edit'
                  ? `Update Patient (${selectedPatient?.patientCode})`
                  : `Patient Profile (${selectedPatient?.patientCode})`}
              </h2>
              <button
                type="button"
                onClick={() => setModalMode(null)}
                className="p-1 text-slate-400 hover:text-slate-700 rounded"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {modalMode === 'view' && selectedPatient ? (
              <div className="p-6 space-y-4 text-sm">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-slate-500">Full Name</p>
                    <p className="font-semibold text-slate-900">{selectedPatient.fullName}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Patient ID</p>
                    <p className="font-mono font-medium text-blue-700 tabular-nums">
                      {selectedPatient.patientCode}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Age / Gender / Blood</p>
                    <p className="text-slate-900 tabular-nums">
                      {selectedPatient.age} yrs · {selectedPatient.gender} ·{' '}
                      {selectedPatient.bloodGroup}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Registration Date</p>
                    <p className="font-mono text-slate-900 tabular-nums">
                      {selectedPatient.registrationDate}
                    </p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Phone Number</p>
                    <p className="font-mono text-slate-900 tabular-nums">{selectedPatient.phone}</p>
                  </div>
                  <div>
                    <p className="text-xs text-slate-500">Email</p>
                    <p className="text-slate-900">{selectedPatient.email || 'Not provided'}</p>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-slate-500">Residential Address</p>
                  <p className="mt-0.5 text-slate-900">{selectedPatient.address}</p>
                </div>
                <div className="pt-4 border-t border-slate-200 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setModalMode(null)}
                    className="px-4 py-2 text-sm font-medium bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg"
                  >
                    Close
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Full Name *
                    </label>
                    <input
                      type="text"
                      required
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                      placeholder="e.g. Rohan Kulkarni"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Age *</label>
                    <input
                      type="number"
                      required
                      min={0}
                      max={130}
                      value={age}
                      onChange={(e) => setAge(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">Gender *</label>
                    <select
                      value={gender}
                      onChange={(e) => setGender(e.target.value as Gender)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
                    >
                      <option value="MALE">Male</option>
                      <option value="FEMALE">Female</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Phone Number *
                    </label>
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98111 00000"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Blood Group
                    </label>
                    <select
                      value={bloodGroup}
                      onChange={(e) => setBloodGroup(e.target.value)}
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600 bg-white"
                    >
                      {['O+', 'O-', 'A+', 'A-', 'B+', 'B-', 'AB+', 'AB-'].map((bg) => (
                        <option key={bg} value={bg}>
                          {bg}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="patient@example.com"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1">Address</label>
                    <textarea
                      rows={2}
                      value={address}
                      onChange={(e) => setAddress(e.target.value)}
                      placeholder="Street, city, postal code"
                      className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-600"
                    />
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-200 flex justify-end gap-2.5">
                  <button
                    type="button"
                    onClick={() => setModalMode(null)}
                    className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={submitting}
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg"
                  >
                    {submitting ? 'Saving...' : modalMode === 'create' ? 'Register Patient' : 'Save Changes'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
