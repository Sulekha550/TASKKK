'use client';

import React, { useEffect, useState } from 'react';
import { Briefcase, CheckCircle, Ban, Star } from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { StatusBadge } from '@/components/StatusBadge';
import { apiRequest, User } from '@/lib/api';

export default function ProvidersPage() {
  const [providers, setProviders] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busyId, setBusyId] = useState<string | null>(null);

  async function loadProviders() {
    setLoading(true);
    try {
      const res = await apiRequest<{ providers: User[] }>('/admin/providers');
      setProviders(res.providers);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load providers');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadProviders();
  }, []);

  async function handleAction(id: string, action: 'approve' | 'suspend') {
    setBusyId(id);
    setError('');
    setNotice('');
    try {
      await apiRequest(`/admin/providers/${id}/${action}`, {
        method: 'PATCH',
      });
      setNotice(
        `Provider ${action === 'approve' ? 'approved' : 'suspended'} successfully.`
      );
      await loadProviders();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Action failed');
    } finally {
      setBusyId(null);
    }
  }

  return (
    <AdminShell
      title="Service Providers"
      subtitle="Approve onboarding requests or suspend provider accounts"
    >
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
        ) : providers.length === 0 ? (
          <div className="p-12 text-center">
            <Briefcase className="w-10 h-10 text-slate-300 mx-auto mb-2" />
            <p className="text-sm text-slate-600">No service providers yet</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                <tr>
                  <th className="px-6 py-3 font-semibold">Provider</th>
                  <th className="px-6 py-3 font-semibold">Specialty</th>
                  <th className="px-6 py-3 font-semibold">Jobs</th>
                  <th className="px-6 py-3 font-semibold">Rating</th>
                  <th className="px-6 py-3 font-semibold">Status</th>
                  <th className="px-6 py-3 font-semibold text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {providers.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-3.5">
                      <p className="font-semibold text-navy">{p.name}</p>
                      <p className="text-xs text-slate-500">{p.email}</p>
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {p.specialty || 'General'}
                    </td>
                    <td className="px-6 py-3.5 text-slate-600">
                      {p.completed_jobs ?? 0} / {p.total_jobs ?? 0}
                    </td>
                    <td className="px-6 py-3.5">
                      <span className="inline-flex items-center gap-1 font-medium text-navy">
                        <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                        {p.avg_rating ? p.avg_rating.toFixed(1) : 'New'}
                      </span>
                    </td>
                    <td className="px-6 py-3.5">
                      <StatusBadge status={p.provider_status || 'PENDING'} />
                    </td>
                    <td className="px-6 py-3.5 text-right space-x-2">
                      {p.provider_status !== 'APPROVED' && (
                        <button
                          disabled={busyId === p.id}
                          onClick={() => handleAction(p.id, 'approve')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-teal text-white text-xs font-semibold hover:bg-teal-dark disabled:opacity-50"
                        >
                          <CheckCircle className="w-3.5 h-3.5" />
                          Approve
                        </button>
                      )}
                      {p.provider_status !== 'SUSPENDED' && (
                        <button
                          disabled={busyId === p.id}
                          onClick={() => handleAction(p.id, 'suspend')}
                          className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-50 text-rose-700 border border-rose-200 text-xs font-semibold hover:bg-rose-100 disabled:opacity-50"
                        >
                          <Ban className="w-3.5 h-3.5" />
                          Suspend
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </AdminShell>
  );
}
