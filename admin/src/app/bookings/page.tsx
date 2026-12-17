'use client';

import React, { useEffect, useState } from 'react';
import { CalendarCheck2, UserCog, XCircle, X } from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { StatusBadge } from '@/components/StatusBadge';
import { apiRequest, Booking, User } from '@/lib/api';

const STATUS_FILTERS = [
  'ALL',
  'PENDING',
  'ACCEPTED',
  'IN_PROGRESS',
  'COMPLETED',
  'CANCELLED',
];

export default function BookingsPage() {
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [providers, setProviders] = useState<User[]>([]);
  const [statusFilter, setStatusFilter] = useState('ALL');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reassignTarget, setReassignTarget] = useState<Booking | null>(null);
  const [selectedProviderId, setSelectedProviderId] = useState('');
  const [busy, setBusy] = useState(false);

  async function loadData() {
    setLoading(true);
    try {
      const [bookRes, provRes] = await Promise.all([
        apiRequest<{ bookings: Booking[] }>('/bookings'),
        apiRequest<{ providers: User[] }>('/admin/providers'),
      ]);
      setBookings(bookRes.bookings);
      setProviders(
        provRes.providers.filter(
          (p) => p.provider_status === 'APPROVED' && p.is_active
        )
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load bookings');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadData();
  }, []);

  const filtered =
    statusFilter === 'ALL'
      ? bookings
      : bookings.filter((b) => b.status === statusFilter);

  async function handleReassign(e: React.FormEvent) {
    e.preventDefault();
    if (!reassignTarget || !selectedProviderId) return;
    setBusy(true);
    setError('');
    setNotice('');
    try {
      await apiRequest(`/admin/bookings/${reassignTarget.id}/reassign`, {
        method: 'PATCH',
        body: JSON.stringify({ provider_id: selectedProviderId }),
      });
      setNotice('Provider reassigned successfully.');
      setReassignTarget(null);
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Reassignment failed');
    } finally {
      setBusy(false);
    }
  }

  async function handleCancel(booking: Booking) {
    setError('');
    setNotice('');
    try {
      await apiRequest(`/bookings/${booking.id}/cancel`, {
        method: 'PATCH',
        body: JSON.stringify({ reason: 'Cancelled by Admin' }),
      });
      setNotice('Booking cancelled.');
      await loadData();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cancel failed');
    }
  }

  return (
    <AdminShell
      title="Bookings"
      subtitle="Monitor all bookings, reassign providers, or cancel requests"
    >
      <div className="flex flex-wrap gap-2 mb-5">
        {STATUS_FILTERS.map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-colors ${
              statusFilter === s
                ? 'bg-navy text-white'
                : 'bg-white border border-slate-200 text-slate-600 hover:bg-slate-50'
            }`}
          >
            {s.replace('_', ' ')}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}
      {notice && (
        <div className="mb-4 p-4 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700 text-sm">
          {notice}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3 animate-pulse">
            <div className="h-4 bg-slate-200 rounded w-1/3" />
            <div className="h-4 bg-slate-100 rounded w-full" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="p-12 text-center">
            <CalendarCheck2 className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-600">
              No bookings match this filter
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">Service</th>
                  <th className="px-6 py-3 font-semibold">Customer</th>
                  <th className="px-6 py-3 font-semibold">Provider</th>
                  <th className="px-6 py-3 font-semibold">Date & Slot</th>
                  <th className="px-6 py-3 font-semibold">Price</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((b) => (
                  <tr key={b.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-navy">
                        {b.service_name}
                      </p>
                      <p className="text-xs text-slate-500">
                        {b.address_street}, {b.address_city}
                      </p>
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {b.customer_name}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {b.provider_name || (
                        <span className="text-slate-400 italic">Unassigned</span>
                      )}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {String(b.booking_date).slice(0, 10)} · {b.time_slot}
                    </td>
                    <td className="px-6 py-3.5 font-semibold text-navy">
                      ${Number(b.total_price).toFixed(2)}
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={b.status} />
                    </td>
                    <td className="px-6 py-3.5 text-right space-x-2 whitespace-nowrap">
                      {b.status !== 'COMPLETED' && b.status !== 'CANCELLED' && (
                        <>
                          <button
                            onClick={() => {
                              setReassignTarget(b);
                              setSelectedProviderId(
                                b.provider_id || providers[0]?.id || ''
                              );
                            }}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-slate-100 text-navy text-xs font-semibold hover:bg-slate-200"
                          >
                            <UserCog className="w-3.5 h-3.5" />
                            Reassign
                          </button>
                          <button
                            onClick={() => handleCancel(b)}
                            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100"
                          >
                            <XCircle className="w-3.5 h-3.5" />
                            Cancel
                          </button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {reassignTarget && (
        <div className="fixed inset-0 z-50 bg-navy/40 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-xl max-w-md w-full p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-lg font-bold text-navy">Reassign Provider</h2>
              <button
                onClick={() => setReassignTarget(null)}
                className="text-slate-400 hover:text-navy"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <p className="text-xs text-slate-500 mb-4">
              {reassignTarget.service_name} on{' '}
              {String(reassignTarget.booking_date).slice(0, 10)} (
              {reassignTarget.time_slot})
            </p>
            <form onSubmit={handleReassign} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-navy mb-1">
                  Approved Provider
                </label>
                <select
                  required
                  value={selectedProviderId}
                  onChange={(e) => setSelectedProviderId(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-sm"
                >
                  {providers.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.name} ({p.specialty || 'General'})
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReassignTarget(null)}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busy || !selectedProviderId}
                  className="px-4 py-2 rounded-xl bg-teal text-white text-xs font-semibold hover:bg-teal-dark disabled:opacity-60"
                >
                  {busy ? 'Assigning...' : 'Confirm Assignment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
