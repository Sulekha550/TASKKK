export const API_URL =
  process.env.NEXT_PUBLIC_API_URL || 'http://localhost:4000/api';

export interface User {
  id: string;
  name: string;
  email: string;
  phone?: string | null;
  role: 'CUSTOMER' | 'PROVIDER' | 'ADMIN';
  provider_status?: 'PENDING' | 'APPROVED' | 'SUSPENDED' | null;
  specialty?: string | null;
  is_active: boolean;
  created_at: string;
  booking_count?: number;
  total_jobs?: number;
  completed_jobs?: number;
  avg_rating?: number;
}

export interface Category {
  id: string;
  name: string;
  slug: string;
  description?: string | null;
  icon?: string | null;
  is_active: boolean;
  service_count?: number;
}

export interface Service {
  id: string;
  category_id: string;
  name: string;
  description: string;
  price: number;
  duration_minutes: number;
  image_url?: string | null;
  is_active: boolean;
  category_name?: string;
  avg_rating?: number;
  review_count?: number;
}

export interface Booking {
  id: string;
  customer_id: string;
  provider_id?: string | null;
  service_id: string;
  booking_date: string;
  time_slot: string;
  status: 'PENDING' | 'ACCEPTED' | 'IN_PROGRESS' | 'COMPLETED' | 'CANCELLED';
  total_price: number;
  notes?: string | null;
  service_name: string;
  category_name: string;
  customer_name: string;
  customer_email: string;
  provider_name?: string | null;
  address_street: string;
  address_city: string;
  address_state: string;
  created_at: string;
}

export interface Review {
  id: string;
  booking_id: string;
  rating: number;
  comment?: string | null;
  created_at: string;
  customer_name: string;
  provider_name: string;
  service_name: string;
}

export interface DashboardData {
  summary: {
    total_users: number;
    total_providers: number;
    active_providers: number;
    total_bookings: number;
    pending_bookings: number;
    accepted_bookings: number;
    in_progress_bookings: number;
    completed_bookings: number;
    cancelled_bookings: number;
    completed_value: number;
  };
  charts: {
    byCategory: { category: string; bookings: number }[];
    byStatus: { status: string; count: number }[];
  };
  recentBookings: Booking[];
}

export function getToken(): string | null {
  if (typeof window === 'undefined') return null;
  return localStorage.getItem('homeease_admin_token');
}

export function setAuth(token: string, user: User) {
  localStorage.setItem('homeease_admin_token', token);
  localStorage.setItem('homeease_admin_user', JSON.stringify(user));
}

export function clearAuth() {
  localStorage.removeItem('homeease_admin_token');
  localStorage.removeItem('homeease_admin_user');
}

export function getStoredUser(): User | null {
  if (typeof window === 'undefined') return null;
  const raw = localStorage.getItem('homeease_admin_user');
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export async function apiRequest<T>(
  path: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getToken();
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...(options.headers as Record<string, string> | undefined),
  };
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  const res = await fetch(`${API_URL}${path}`, {
    ...options,
    headers,
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && typeof window !== 'undefined' && !path.startsWith('/auth/')) {
      clearAuth();
      window.location.href = '/login';
    }
    throw new Error(data.message || `Request failed with status ${res.status}`);
  }
  return data as T;
}
