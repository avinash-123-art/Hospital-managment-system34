import React, {useEffect, useState} from 'react';
import {CheckCircle2, AlertCircle, Shield} from 'lucide-react';
import {listStaffUsers, updateStaffUser} from '../api/firestoreService';
import type {Doctor, PublicUser, UserRole} from '../types/hospital';

interface StaffViewProps {
  doctors: Doctor[];
  currentUser: PublicUser;
}

export const StaffView: React.FC<StaffViewProps> = ({doctors, currentUser}) => {
  const [users, setUsers] = useState<PublicUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [feedback, setFeedback] = useState<{type: 'error' | 'success'; text: string} | null>(null);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const list = await listStaffUsers();
      setUsers(list);
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load staff list.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadUsers();
  }, []);

  const handleRoleChange = async (u: PublicUser, nextRole: UserRole) => {
    setFeedback(null);
    try {
      const nextDoctorId = nextRole === 'DOCTOR' ? u.doctorId ?? doctors[0]?.id ?? null : null;
      await updateStaffUser(u.uid, {role: nextRole, doctorId: nextDoctorId});
      setUsers((prev) =>
        prev.map((item) =>
          item.uid === u.uid ? {...item, role: nextRole, doctorId: nextDoctorId} : item
        )
      );
      setFeedback({type: 'success', text: `Updated ${u.fullName} role to ${nextRole}.`});
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update staff role.',
      });
    }
  };

  const handleDoctorLink = async (u: PublicUser, doctorId: string) => {
    setFeedback(null);
    try {
      const nextDoctorId = doctorId || null;
      await updateStaffUser(u.uid, {doctorId: nextDoctorId});
      setUsers((prev) =>
        prev.map((item) => (item.uid === u.uid ? {...item, doctorId: nextDoctorId} : item))
      );
      setFeedback({type: 'success', text: `Updated linked physician profile for ${u.fullName}.`});
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to link doctor profile.',
      });
    }
  };

  const handleToggleActive = async (u: PublicUser) => {
    setFeedback(null);
    try {
      const nextActive = !u.active;
      await updateStaffUser(u.uid, {active: nextActive});
      setUsers((prev) =>
        prev.map((item) => (item.uid === u.uid ? {...item, active: nextActive} : item))
      );
      setFeedback({
        type: 'success',
        text: `${u.fullName} ${nextActive ? 'activated' : 'deactivated'}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update staff status.',
      });
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Staff &amp; Role Access</h1>
        <p className="mt-1 text-sm text-slate-600">
          Manage Administrator, Doctor, and Receptionist permissions backed by Firestore security
          rules.
        </p>
      </div>

      <div className="p-4 rounded-xl bg-blue-50/70 border border-blue-200 flex items-start gap-3 text-xs text-blue-900">
        <Shield className="w-4 h-4 text-blue-700 shrink-0 mt-0.5" />
        <span>
          New team members sign in using their Google account and start with Receptionist access.
          Administrators can promote accounts to Doctor or Admin here at any time.
        </span>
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

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        {loading ? (
          <div className="p-8 text-sm text-slate-500">Loading staff accounts...</div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                  <th className="py-3 px-5">Staff Member</th>
                  <th className="py-3 px-4">Role</th>
                  <th className="py-3 px-4">Linked Doctor</th>
                  <th className="py-3 px-4">Joined</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-5 text-right">Access</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {users.map((u) => {
                  const isSelf = u.uid === currentUser.uid;
                  return (
                    <tr key={u.uid} className="hover:bg-slate-50/70">
                      <td className="py-3.5 px-5">
                        <p className="font-semibold text-slate-900">{u.fullName}</p>
                        <p className="text-xs text-slate-500">{u.email}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        {isSelf ? (
                          <span className="text-xs font-medium text-slate-700">{u.role}</span>
                        ) : (
                          <select
                            value={u.role}
                            onChange={(e) => handleRoleChange(u, e.target.value as UserRole)}
                            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                          >
                            <option value="RECEPTIONIST">RECEPTIONIST</option>
                            <option value="DOCTOR">DOCTOR</option>
                            <option value="ADMIN">ADMIN</option>
                          </select>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {u.role === 'DOCTOR' ? (
                          <select
                            value={u.doctorId ?? ''}
                            onChange={(e) => handleDoctorLink(u, e.target.value)}
                            className="px-2.5 py-1.5 text-xs border border-slate-300 rounded-md bg-white"
                          >
                            <option value="">Unlinked</option>
                            {doctors.map((d) => (
                              <option key={d.id} value={d.id}>
                                {d.doctorCode} · {d.fullName}
                              </option>
                            ))}
                          </select>
                        ) : (
                          <span className="text-xs text-slate-400">N/A</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-slate-500 tabular-nums">
                        {u.createdAt}
                      </td>
                      <td className="py-3.5 px-4">
                        {u.active ? (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            <span>Active</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-500">
                            <AlertCircle className="w-3.5 h-3.5" />
                            <span>Deactivated</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-5 text-right">
                        {!isSelf && (
                          <button
                            type="button"
                            onClick={() => handleToggleActive(u)}
                            className="px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                          >
                            {u.active ? 'Deactivate' : 'Activate'}
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};
