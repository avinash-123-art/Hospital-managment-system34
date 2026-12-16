import React, {useMemo, useState} from 'react';
import {
  FilePlus,
  Printer,
  CreditCard,
  CheckCircle2,
  Clock,
  AlertCircle,
  Plus,
  Trash2,
  X,
} from 'lucide-react';
import {createBill, recordPayment} from '../api/firestoreService';
import type {
  Bill,
  BillServiceItem,
  BillStatus,
  Doctor,
  Patient,
  PaymentMethod,
  PublicUser,
} from '../types/hospital';

interface BillingViewProps {
  bills: Bill[];
  patients: Patient[];
  doctors: Doctor[];
  user: PublicUser;
  onRefresh: () => Promise<void>;
}

export const BillingView: React.FC<BillingViewProps> = ({
  bills,
  patients,
  doctors,
  user,
  onRefresh,
}) => {
  const [statusFilter, setStatusFilter] = useState<'ALL' | BillStatus>('ALL');
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [payBill, setPayBill] = useState<Bill | null>(null);
  const [printBill, setPrintBill] = useState<Bill | null>(null);
  const [feedback, setFeedback] = useState<{type: 'error' | 'success'; text: string} | null>(null);

  // Create invoice state
  const [patientId, setPatientId] = useState<string>(patients[0]?.id ?? '');
  const [doctorId, setDoctorId] = useState<string>(doctors[0]?.id ?? '');
  const [consultationFee, setConsultationFee] = useState<string>(
    String(doctors[0]?.consultationFee ?? 600)
  );
  const [serviceItems, setServiceItems] = useState<Omit<BillServiceItem, 'id'>[]>([
    {description: 'Diagnostic Lab Screening', category: 'LAB', amount: 450},
  ]);
  const [notes, setNotes] = useState('');

  // Payment modal state
  const [paymentAmount, setPaymentAmount] = useState('');
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CARD');
  const [paymentRef, setPaymentRef] = useState('');

  const canManageBilling = user.role === 'ADMIN' || user.role === 'RECEPTIONIST';
  const patientMap = useMemo(() => new Map(patients.map((p) => [p.id, p])), [patients]);
  const doctorMap = useMemo(() => new Map(doctors.map((d) => [d.id, d])), [doctors]);

  const filtered = useMemo(() => {
    if (statusFilter === 'ALL') return bills;
    return bills.filter((b) => b.status === statusFilter);
  }, [bills, statusFilter]);

  const computedTotal = useMemo(() => {
    const fee = Number(consultationFee) || 0;
    const extras = serviceItems.reduce((sum, s) => sum + (Number(s.amount) || 0), 0);
    return fee + extras;
  }, [consultationFee, serviceItems]);

  const formatCurrency = (val: number) =>
    new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR',
      maximumFractionDigits: 0,
    }).format(val);

  const handleDoctorSelect = (id: string) => {
    setDoctorId(id);
    const doc = doctorMap.get(id);
    if (doc) setConsultationFee(String(doc.consultationFee));
  };

  const addServiceRow = () => {
    setServiceItems((prev) => [...prev, {description: '', category: 'PROCEDURE', amount: 0}]);
  };

  const updateServiceRow = (
    idx: number,
    patch: Partial<Omit<BillServiceItem, 'id'>>
  ) => {
    setServiceItems((prev) => prev.map((row, i) => (i === idx ? {...row, ...patch} : row)));
  };

  const removeServiceRow = (idx: number) => {
    setServiceItems((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleCreateBill = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const created = await createBill(user.uid, bills, {
        patientId: patientId || patients[0]?.id || '',
        doctorId: doctorId || doctors[0]?.id || '',
        consultationFee: Number(consultationFee) || 0,
        serviceItems: serviceItems.filter((s) => s.description.trim().length > 0),
        notes,
      });
      await onRefresh();
      setShowCreateModal(false);
      setFeedback({
        type: 'success',
        text: `Invoice ${created.invoiceNumber} generated for ${formatCurrency(created.totalAmount)}.`,
      });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to generate invoice.',
      });
    }
  };

  const openPaymentModal = (bill: Bill) => {
    setPayBill(bill);
    setPaymentAmount(String(bill.totalAmount - bill.paidAmount));
    setPaymentMethod('CARD');
    setPaymentRef('');
  };

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!payBill) return;
    setFeedback(null);
    try {
      await recordPayment(payBill.id, user.uid, {
        amount: Number(paymentAmount),
        method: paymentMethod,
        referenceNumber: paymentRef,
      });
      await onRefresh();
      setPayBill(null);
      setFeedback({type: 'success', text: `Payment recorded for ${payBill.invoiceNumber}.`});
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Payment failed.',
      });
    }
  };

  const renderStatus = (status: BillStatus) => {
    switch (status) {
      case 'PAID':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Paid</span>
          </span>
        );
      case 'PARTIAL':
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-amber-700">
            <Clock className="w-3.5 h-3.5" />
            <span>Partial</span>
          </span>
        );
      default:
        return (
          <span className="inline-flex items-center gap-1.5 text-xs font-medium text-rose-700">
            <AlertCircle className="w-3.5 h-3.5" />
            <span>Pending</span>
          </span>
        );
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 no-print">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Billing & Invoices</h1>
          <p className="mt-1 text-sm text-slate-600">
            Calculate consultation fees, itemize hospital services, record payments, and print
            invoices.
          </p>
        </div>
        {canManageBilling && (
          <button
            type="button"
            onClick={() => {
              if (!patientId && patients[0]) setPatientId(patients[0].id);
              if (!doctorId && doctors[0]) {
                setDoctorId(doctors[0].id);
                setConsultationFee(String(doctors[0].consultationFee));
              }
              setShowCreateModal(true);
            }}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-blue-700 hover:bg-blue-800 text-white text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0"
          >
            <FilePlus className="w-4 h-4" />
            <span>Generate Invoice</span>
          </button>
        )}
      </div>

      {feedback && (
        <div
          className={`p-3.5 rounded-lg border text-sm flex items-center justify-between no-print ${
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

      {/* Filter Bar */}
      <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start w-fit no-print">
        {(['ALL', 'PENDING', 'PARTIAL', 'PAID'] as const).map((tab) => (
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
            {tab === 'ALL' ? 'All Invoices' : tab.charAt(0) + tab.slice(1).toLowerCase()}
          </button>
        ))}
      </div>

      {/* Invoices Table */}
      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden no-print">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-xs font-medium text-slate-500">
                <th className="py-3 px-5">Invoice #</th>
                <th className="py-3 px-4">Patient</th>
                <th className="py-3 px-4 text-right">Total</th>
                <th className="py-3 px-4 text-right">Paid</th>
                <th className="py-3 px-4 text-right">Balance</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {filtered.map((bill) => {
                const patient = patientMap.get(bill.patientId);
                const balance = bill.totalAmount - bill.paidAmount;
                return (
                  <tr key={bill.id} className="hover:bg-slate-50/70">
                    <td className="py-3.5 px-5 whitespace-nowrap">
                      <p className="font-mono text-xs font-medium text-blue-700 tabular-nums">
                        {bill.invoiceNumber}
                      </p>
                      <p className="font-mono text-xs text-slate-500 tabular-nums">
                        {bill.issuedDate}
                      </p>
                    </td>
                    <td className="py-3.5 px-4">
                      <p className="font-semibold text-slate-900">
                        {patient?.fullName ?? 'Patient'}
                      </p>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        {patient?.patientCode} · {bill.serviceItems.length + 1} line items
                      </p>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-medium text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(bill.totalAmount)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-emerald-700 tabular-nums whitespace-nowrap">
                      {formatCurrency(bill.paidAmount)}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono font-semibold text-slate-900 tabular-nums whitespace-nowrap">
                      {formatCurrency(balance)}
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">{renderStatus(bill.status)}</td>
                    <td className="py-3.5 px-5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        {canManageBilling && balance > 0 && (
                          <button
                            type="button"
                            onClick={() => openPaymentModal(bill)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-blue-700 bg-blue-50 hover:bg-blue-100 rounded-md"
                          >
                            <CreditCard className="w-3.5 h-3.5" />
                            <span>Pay</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() => setPrintBill(bill)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
                        >
                          <Printer className="w-3.5 h-3.5" />
                          <span>Invoice</span>
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Invoice Modal */}
      {showCreateModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 no-print">
          <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden max-h-[90vh] flex flex-col">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">Generate Patient Invoice</h2>
              <button
                type="button"
                onClick={() => setShowCreateModal(false)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleCreateBill} className="p-6 space-y-5 overflow-y-auto">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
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
                    Consulting Doctor
                  </label>
                  <select
                    value={doctorId}
                    onChange={(e) => handleDoctorSelect(e.target.value)}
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
                    Consultation Fee (INR)
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={consultationFee}
                    onChange={(e) => setConsultationFee(e.target.value)}
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                  />
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="text-xs font-medium text-slate-700">
                    Additional Hospital Services (Labs, Pharmacy, Procedures)
                  </label>
                  <button
                    type="button"
                    onClick={addServiceRow}
                    className="inline-flex items-center gap-1 text-xs font-medium text-blue-700 hover:underline"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>Add Charge</span>
                  </button>
                </div>
                <div className="space-y-2">
                  {serviceItems.map((item, idx) => (
                    <div key={idx} className="grid grid-cols-12 gap-2 items-center">
                      <input
                        type="text"
                        placeholder="Service description"
                        value={item.description}
                        onChange={(e) => updateServiceRow(idx, {description: e.target.value})}
                        className="col-span-6 px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                      <select
                        value={item.category}
                        onChange={(e) =>
                          updateServiceRow(idx, {
                            category: e.target.value as BillServiceItem['category'],
                          })
                        }
                        className="col-span-3 px-2.5 py-2 text-xs border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="LAB">Lab</option>
                        <option value="PHARMACY">Pharmacy</option>
                        <option value="PROCEDURE">Procedure</option>
                        <option value="ROOM">Room</option>
                      </select>
                      <input
                        type="number"
                        min={0}
                        value={item.amount}
                        onChange={(e) =>
                          updateServiceRow(idx, {amount: Number(e.target.value) || 0})
                        }
                        className="col-span-2 px-2.5 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums text-right"
                      />
                      <button
                        type="button"
                        onClick={() => removeServiceRow(idx)}
                        className="col-span-1 p-2 text-slate-400 hover:text-rose-600"
                        title="Remove line item"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Billing Notes
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Optional remarks for receipt"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div className="pt-4 border-t border-slate-200 flex items-center justify-between">
                <div>
                  <p className="text-xs text-slate-500">Calculated Total</p>
                  <p className="text-xl font-bold text-slate-900 font-mono tabular-nums">
                    {formatCurrency(computedTotal)}
                  </p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setShowCreateModal(false)}
                    className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                  >
                    Create Invoice
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Payment Modal */}
      {payBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/40 no-print">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-xl shadow-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between">
              <h2 className="text-lg font-semibold text-slate-900">
                Record Payment ({payBill.invoiceNumber})
              </h2>
              <button
                type="button"
                onClick={() => setPayBill(null)}
                className="p-1 text-slate-400 hover:text-slate-700"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="p-6 space-y-4">
              <div className="p-3 rounded-lg bg-slate-50 border border-slate-200 flex justify-between text-sm">
                <span className="text-slate-600">Outstanding Balance</span>
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  {formatCurrency(payBill.totalAmount - payBill.paidAmount)}
                </span>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Payment Amount (INR) *
                </label>
                <input
                  type="number"
                  required
                  min={1}
                  max={payBill.totalAmount - payBill.paidAmount}
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Payment Method *
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value as PaymentMethod)}
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="CARD">Card</option>
                  <option value="UPI">UPI</option>
                  <option value="CASH">Cash</option>
                  <option value="INSURANCE">Insurance</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Transaction Reference
                </label>
                <input
                  type="text"
                  value={paymentRef}
                  onChange={(e) => setPaymentRef(e.target.value)}
                  placeholder="Optional receipt / TXN ID"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <div className="pt-4 border-t border-slate-200 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setPayBill(null)}
                  className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                >
                  Confirm Payment
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Printable Invoice View */}
      {printBill && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 print:static print:bg-white print:p-0">
          <div className="w-full max-w-2xl bg-white border border-slate-200 rounded-xl shadow-xl overflow-hidden print:border-0 print:shadow-none">
            <div className="px-6 py-4 border-b border-slate-200 flex items-center justify-between no-print">
              <h2 className="text-base font-semibold text-slate-900">Invoice Preview</h2>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 text-xs font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print Invoice</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPrintBill(null)}
                  className="p-1.5 text-slate-400 hover:text-slate-700"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            <div className="p-8 space-y-6">
              <div className="flex items-start justify-between border-b border-slate-200 pb-6">
                <div>
                  <h3 className="text-xl font-bold text-blue-900">MediCare Hospital</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Outpatient Clinical & Diagnostic Center · Bengaluru
                  </p>
                </div>
                <div className="text-right">
                  <p className="font-mono text-sm font-bold text-slate-900 tabular-nums">
                    {printBill.invoiceNumber}
                  </p>
                  <p className="font-mono text-xs text-slate-500 tabular-nums mt-0.5">
                    Issued: {printBill.issuedDate}
                  </p>
                  <p className="text-xs font-semibold text-slate-700 mt-1">
                    Status: {printBill.status}
                  </p>
                </div>
              </div>

              {(() => {
                const patient = patientMap.get(printBill.patientId);
                const doctor = printBill.doctorId ? doctorMap.get(printBill.doctorId) : null;
                return (
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">Billed To</p>
                      <p className="font-semibold text-slate-900">{patient?.fullName}</p>
                      <p className="text-xs text-slate-600 font-mono tabular-nums">
                        {patient?.patientCode} · {patient?.phone}
                      </p>
                      <p className="text-xs text-slate-500 mt-0.5">{patient?.address}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-xs text-slate-500">Attending Physician</p>
                      <p className="font-semibold text-slate-900">
                        {doctor ? doctor.fullName : 'Outpatient Care'}
                      </p>
                      <p className="text-xs text-slate-500">{doctor?.specialization}</p>
                    </div>
                  </div>
                );
              })()}

              <table className="w-full text-left border-collapse text-sm">
                <thead>
                  <tr className="border-y border-slate-200 bg-slate-50 text-xs font-medium text-slate-500">
                    <th className="py-2.5 px-3">Description</th>
                    <th className="py-2.5 px-3">Category</th>
                    <th className="py-2.5 px-3 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200">
                  <tr>
                    <td className="py-2.5 px-3 text-slate-900">Physician Consultation Fee</td>
                    <td className="py-2.5 px-3 text-xs text-slate-500">CONSULTATION</td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                      {formatCurrency(printBill.consultationFee)}
                    </td>
                  </tr>
                  {printBill.serviceItems.map((item) => (
                    <tr key={item.id}>
                      <td className="py-2.5 px-3 text-slate-900">{item.description}</td>
                      <td className="py-2.5 px-3 text-xs text-slate-500">{item.category}</td>
                      <td className="py-2.5 px-3 text-right font-mono tabular-nums">
                        {formatCurrency(item.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="flex justify-end">
                <div className="w-64 space-y-1.5 text-sm">
                  <div className="flex justify-between text-slate-600">
                    <span>Total Amount</span>
                    <span className="font-mono font-semibold text-slate-900 tabular-nums">
                      {formatCurrency(printBill.totalAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between text-emerald-700">
                    <span>Amount Paid</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(printBill.paidAmount)}
                    </span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-slate-200 font-bold text-slate-900">
                    <span>Balance Due</span>
                    <span className="font-mono tabular-nums">
                      {formatCurrency(printBill.totalAmount - printBill.paidAmount)}
                    </span>
                  </div>
                </div>
              </div>

              {printBill.notes && (
                <p className="text-xs text-slate-500 pt-4 border-t border-slate-200">
                  Notes: {printBill.notes}
                </p>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
