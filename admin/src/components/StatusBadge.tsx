'use client';

export function StatusBadge({ status }: { status: string }) {
  const styles: Record<string, string> = {
    PENDING: 'bg-amber-50 text-amber-700 border-amber-200',
    ACCEPTED: 'bg-sky-50 text-sky-700 border-sky-200',
    IN_PROGRESS: 'bg-indigo-50 text-indigo-700 border-indigo-200',
    COMPLETED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    CANCELLED: 'bg-rose-50 text-rose-700 border-rose-200',
    APPROVED: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    SUSPENDED: 'bg-rose-50 text-rose-700 border-rose-200',
    ACTIVE: 'bg-teal-soft text-teal-dark border-teal/30',
    INACTIVE: 'bg-slate-100 text-slate-600 border-slate-200',
  };

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold border ${
        styles[status] || 'bg-slate-100 text-slate-700 border-slate-200'
      }`}
    >
      {status.replace('_', ' ')}
    </span>
  );
}
