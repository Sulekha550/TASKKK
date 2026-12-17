'use client';

import React, { useEffect, useState } from 'react';
import { Server, ShieldCheck, Globe } from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { API_URL, getStoredUser, User } from '@/lib/api';

export default function SettingsPage() {
  const [user, setUser] = useState<User | null>(null);
  const [health, setHealth] = useState<'checking' | 'online' | 'offline'>(
    'checking'
  );

  useEffect(() => {
    setUser(getStoredUser());
    const base = API_URL.replace(/\/api\/?$/, '');
    fetch(`${base}/health`)
      .then((res) => setHealth(res.ok ? 'online' : 'offline'))
      .catch(() => setHealth('offline'));
  }, []);

  return (
    <AdminShell
      title="Settings"
      subtitle="Platform configuration, API health & admin account"
    >
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-teal-soft text-teal-dark flex items-center justify-center">
              <Server className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-navy">Backend Connection</h2>
              <p className="text-xs text-slate-500">REST API & PostgreSQL</p>
            </div>
          </div>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">API Base URL</span>
              <span className="font-mono text-xs text-navy">{API_URL}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-500">Health Status</span>
              <span
                className={`font-semibold text-xs px-2.5 py-0.5 rounded-full ${
                  health === 'online'
                    ? 'bg-emerald-50 text-emerald-700'
                    : health === 'checking'
                    ? 'bg-slate-100 text-slate-600'
                    : 'bg-rose-50 text-rose-700'
                }`}
              >
                {health.toUpperCase()}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-10 h-10 rounded-xl bg-navy/10 text-navy flex items-center justify-center">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-navy">Admin Session</h2>
              <p className="text-xs text-slate-500">Role-based JWT access</p>
            </div>
          </div>
          <div className="space-y-3 text-sm">
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">Name</span>
              <span className="font-medium text-navy">{user?.name || '—'}</span>
            </div>
            <div className="flex justify-between py-2 border-b border-slate-100">
              <span className="text-slate-500">Email</span>
              <span className="font-medium text-navy">{user?.email || '—'}</span>
            </div>
            <div className="flex justify-between py-2">
              <span className="text-slate-500">Role</span>
              <span className="font-semibold text-teal-dark">
                {user?.role || 'ADMIN'}
              </span>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6 md:col-span-2">
          <div className="flex items-center gap-3 mb-3">
            <div className="w-10 h-10 rounded-xl bg-sky-50 text-sky-700 flex items-center justify-center">
              <Globe className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-bold text-navy">Marketplace Guardrails</h2>
              <p className="text-xs text-slate-500">
                Active backend business rules
              </p>
            </div>
          </div>
          <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-xs text-slate-600 mt-3">
            <li className="p-3 rounded-xl bg-surface">
              ✓ Duplicate customer booking slot prevention (409 Conflict)
            </li>
            <li className="p-3 rounded-xl bg-surface">
              ✓ Provider overlapping job slot prevention (409 Conflict)
            </li>
            <li className="p-3 rounded-xl bg-surface">
              ✓ Strict booking lifecycle: PENDING → ACCEPTED → IN_PROGRESS → COMPLETED
            </li>
            <li className="p-3 rounded-xl bg-surface">
              ✓ One verified review per completed booking
            </li>
          </ul>
        </div>
      </div>
    </AdminShell>
  );
}
