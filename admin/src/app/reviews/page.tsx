'use client';

import React, { useEffect, useState } from 'react';
import { Star } from 'lucide-react';
import { AdminShell } from '@/components/AdminShell';
import { apiRequest, Review } from '@/lib/api';

export default function ReviewsPage() {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    apiRequest<{ reviews: Review[] }>('/reviews')
      .then((res) => setReviews(res.reviews))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  return (
    <AdminShell
      title="Reviews"
      subtitle="Customer ratings and feedback on completed jobs"
    >
      {error && (
        <div className="mb-4 p-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 animate-pulse">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-32 bg-white rounded-2xl border p-5" />
          ))}
        </div>
      ) : reviews.length === 0 ? (
        <div className="bg-white rounded-2xl p-12 text-center border border-slate-100">
          <Star className="w-10 h-10 text-slate-300 mx-auto mb-2" />
          <p className="text-sm text-slate-600">No customer reviews yet</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <div
              key={rev.id}
              className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <h3 className="font-bold text-navy">{rev.service_name}</h3>
                  <p className="text-xs text-slate-500">
                    Customer: {rev.customer_name} · Provider:{' '}
                    {rev.provider_name}
                  </p>
                </div>
                <div className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-50 text-amber-700 text-xs font-bold">
                  <Star className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />
                  {rev.rating}.0
                </div>
              </div>
              <p className="text-sm text-slate-700 mt-2">
                {rev.comment || 'No written comment provided.'}
              </p>
              <p className="text-[11px] text-slate-400 mt-3">
                {new Date(rev.created_at).toLocaleDateString()}
              </p>
            </div>
          ))}
        </div>
      )}
    </AdminShell>
  );
}
