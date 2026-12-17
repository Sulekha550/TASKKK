'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Users,
  Briefcase,
  UserCheck,
  CalendarCheck2,
  Clock,
  CheckCircle2,
  XCircle,
  RefreshCw,
} from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  Legend,
} from 'recharts';
import { AdminShell } from '@/components/AdminShell';
import { StatusBadge } from '@/components/StatusBadge';
import { apiRequest, DashboardData, getToken } from '@/lib/api';

const STATUS_COLORS: Record<string, string> = {
  PENDING: '#F59E0B',
  ACCEPTED: '#0EA5E9',
  IN_PROGRESS: '#6366F1',
  COMPLETED: '#16B8A6',
  CANCELLED: '#F43F5E',
};

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  async function loadDashboard() {
    if (!getToken()) return;
    setLoading(true);
    setError('');
    try {
      const res = await apiRequest<DashboardData>('/admin/dashboard');
      setData(res);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to load dashboard');
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    loadDashboard();
  }, []);

  const stats = data
    ? [
        {
          label: 'Total Customers',
          value: data.summary.total_users,
          icon: Users,
          accent: 'bg-navy/10 text-navy',
        },
        {
          label: 'Total Providers',
          value: data.summary.total_providers,
          icon: Briefcase,
          accent: 'bg-sky-50 text-sky-700',
        },
        {
          label: 'Active Providers',
          value: data.summary.active_providers,
          icon: UserCheck,
          accent: 'bg-teal-soft text-teal-dark',
        },
        {
          label: 'Total Bookings',
          value: data.summary.total_bookings,
          icon: CalendarCheck2,
          accent: 'bg-indigo-50 text-indigo-700',
        },
        {
          label: 'Pending Bookings',
          value: data.summary.pending_bookings,
          icon: Clock,
          accent: 'bg-amber-50 text-amber-700',
        },
        {
          label: 'Completed Bookings',
          value: data.summary.completed_bookings,
          icon: CheckCircle2,
          accent: 'bg-emerald-50 text-emerald-700',
        },
        {
          label: 'Cancelled Bookings',
          value: data.summary.cancelled_bookings,
          icon: XCircle,
          accent: 'bg-rose-50 text-rose-700',
        },
      ]
    : [];

  return (
    <AdminShell
      title="Dashboard Overview"
      subtitle="Marketplace analytics, service performance & live operations"
    >
      <div className="flex justify-end mb-4">
        <button
          onClick={loadDashboard}
          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 text-xs font-semibold text-navy hover:bg-slate-50 transition-colors"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          Refresh
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 rounded-2xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {/* KPI Grid */}
      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {Array.from({ length: 7 }).map((_, idx) => (
            <div
              key={idx}
              className="h-28 rounded-2xl bg-white border border-slate-100 p-5 animate-pulse"
            >
              <div className="h-3 w-24 bg-slate-200 rounded mb-4" />
              <div className="h-7 w-14 bg-slate-200 rounded" />
            </div>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map((item) => {
            const Icon = item.icon;
            return (
              <div
                key={item.label}
                className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5 flex items-center justify-between hover:shadow-md transition-shadow"
              >
                <div>
                  <p className="text-xs font-medium text-slate-500">
                    {item.label}
                  </p>
                  <p className="text-2xl font-bold text-navy mt-1">
                    {item.value}
                  </p>
                </div>
                <div
                  className={`w-11 h-11 rounded-xl flex items-center justify-center ${item.accent}`}
                >
                  <Icon className="w-5 h-5" />
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Recharts Section */}
      {!loading && data && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
          {/* Bookings by Category Bar Chart */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h2 className="text-base font-bold text-navy mb-1">
              Service Category Performance
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Bookings volume across service categories
            </p>
            <div className="h-72 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={data.charts.byCategory}
                  margin={{ top: 10, right: 16, left: -16, bottom: 20 }}
                >
                  <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                  <XAxis
                    dataKey="category"
                    tick={{ fontSize: 11, fill: '#475569' }}
                    interval={0}
                    angle={-18}
                    textAnchor="end"
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 11, fill: '#475569' }}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '12px',
                      border: '1px solid #E2E8F0',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="bookings"
                    fill="#16B8A6"
                    radius={[8, 8, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Booking Status Pie Chart */}
          <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
            <h2 className="text-base font-bold text-navy mb-1">
              Booking Status Distribution
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Share of bookings by current lifecycle stage
            </p>
            {data.charts.byStatus.length === 0 ? (
              <p className="text-sm text-slate-400 py-16 text-center">
                No bookings recorded yet.
              </p>
            ) : (
              <div className="h-72 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={data.charts.byStatus}
                      dataKey="count"
                      nameKey="status"
                      cx="50%"
                      cy="45%"
                      innerRadius={55}
                      outerRadius={90}
                      paddingAngle={4}
                    >
                      {data.charts.byStatus.map((entry) => (
                        <Cell
                          key={entry.status}
                          fill={STATUS_COLORS[entry.status] || '#142D4E'}
                        />
                      ))}
                    </Pie>
                    <Tooltip
                      contentStyle={{
                        borderRadius: '12px',
                        border: '1px solid #E2E8F0',
                        fontSize: '12px',
                      }}
                    />
                    <Legend
                      verticalAlign="bottom"
                      wrapperStyle={{ fontSize: '11px' }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Recent Bookings */}
      {!loading && data && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="text-base font-bold text-navy">Recent Bookings</h2>
              <p className="text-xs text-slate-500">
                Latest customer service requests
              </p>
            </div>
            <Link
              href="/bookings"
              className="text-xs font-semibold text-teal hover:text-teal-dark"
            >
              View All →
            </Link>
          </div>
          {data.recentBookings.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500">
              No bookings yet.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="bg-slate-50 text-xs uppercase text-slate-500">
                  <tr>
                    <th className="px-6 py-3 font-semibold">Service</th>
                    <th className="px-6 py-3 font-semibold">Customer</th>
                    <th className="px-6 py-3 font-semibold">Provider</th>
                    <th className="px-6 py-3 font-semibold">Schedule</th>
                    <th className="px-6 py-3 font-semibold">Price</th>
                    <th className="px-6 py-3 font-semibold">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {data.recentBookings.map((b) => (
                    <tr key={b.id} className="hover:bg-slate-50/70">
                      <td className="px-6 py-3.5 font-medium text-navy">
                        {b.service_name}
                      </td>
                      <td className="px-6 py-3.5 text-slate-600">
                        {b.customer_name}
                      </td>
                      <td className="px-6 py-3.5 text-slate-600">
                        {b.provider_name || (
                          <span className="text-slate-400 italic">
                            Unassigned
                          </span>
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
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </AdminShell>
  );
}
