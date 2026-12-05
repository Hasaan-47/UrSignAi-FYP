import { API_URL } from '@/lib/config';
import { supabase } from '@/lib/supabase';

// ─── Types ───────────────────────────────────────────────────────────────────

export type FailedSign = {
  sign_id: string;
  label: string;
  failed_attempts: number;
  total_attempts: number;
  failure_rate_percent: number;
};

export type AdminStats = {
  users: {
    total: number;
    students: number;
    admins: number;
    active: number;
    inactive: number;
    new_last_7_days: number;
  };
  signs: {
    total: number;
    learning_eligible: number;
    verified_tested: number;
    by_category: Record<string, number>;
  };
  learning: {
    total_levels: number;
    total_attempts: number;
    attempts_last_7_days: number;
    active_learners_last_7_days: number;
    most_failed_signs: FailedSign[];
  };
  generated_at: string;
};

export type AdminSign = {
  id: string;
  word: string;
  display_name: string | null;
  variant: number;
  video_url: string | null;
  category: string | null;
  urdu_word: string | null;
  transliteration: string | null;
  is_learning_eligible: boolean;
  is_verified_tested: boolean;
  created_at: string | null;
};

export type AdminUser = {
  id: string;
  email: string | null;
  full_name: string | null;
  role: 'student' | 'admin' | string;
  is_active: boolean;
  created_at: string | null;
  attempts_count: number;
  signs_practiced: number;
  auth_banned?: boolean | null;
};

export type AdminUserList = {
  total: number;
  limit: number;
  offset: number;
  users: AdminUser[];
};

// ─── Auth & Fetch Helper ─────────────────────────────────────────────────────

async function authHeaders(json = true): Promise<Record<string, string>> {
  const { data } = await supabase.auth.getSession();
  const token = data.session?.access_token;
  if (!token) throw new Error('Session expired. Please sign in again.');
  const h: Record<string, string> = {
    Authorization: `Bearer ${token}`,
    Accept: 'application/json',
  };
  if (json) h['Content-Type'] = 'application/json';
  return h;
}

async function handleJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let msg = `Request failed (${res.status})`;
    try {
      const err = await res.json();
      if (typeof err.detail === 'string') msg = err.detail;
    } catch {}
    throw new Error(msg);
  }
  return res.json();
}

// ─── Stats (A2) ──────────────────────────────────────────────────────────────

export async function getAdminStats(): Promise<AdminStats> {
  const headers = await authHeaders();
  const res = await fetch(`${API_URL}/api/admin/stats`, { headers });
  return handleJson<AdminStats>(res);
}

// ─── Signs (A3) ──────────────────────────────────────────────────────────────

export async function listAdminSigns(
  search?: string,
  category?: string,
): Promise<AdminSign[]> {
  const headers = await authHeaders();
  const params = new URLSearchParams({ limit: '250' });
  if (search?.trim()) params.set('search', search.trim());
  if (category?.trim()) params.set('category', category.trim());
  const res = await fetch(`${API_URL}/api/admin/signs?${params.toString()}`, { headers });
  return handleJson<AdminSign[]>(res);
}

export async function createAdminSign(input: {
  word: string;
  display_name: string;
  category: string;
  urdu_word?: string;
  transliteration?: string;
  variant?: number;
  is_learning_eligible?: boolean;
  videoUri: string;
  videoName?: string;
  videoMime?: string;
}): Promise<AdminSign> {
  const headers = await authHeaders(false); // let fetch set multipart boundary
  const form = new FormData();
  form.append('word', input.word.trim());
  form.append('display_name', input.display_name.trim());
  form.append('category', input.category.trim());
  if (input.urdu_word?.trim()) form.append('urdu_word', input.urdu_word.trim());
  if (input.transliteration?.trim()) form.append('transliteration', input.transliteration.trim());
  form.append('variant', String(input.variant ?? 1));
  form.append('is_learning_eligible', String(input.is_learning_eligible ?? true));
  form.append('video', {
    uri: input.videoUri,
    name: input.videoName || 'sign.mp4',
    type: input.videoMime || 'video/mp4',
  } as any);

  const res = await fetch(`${API_URL}/api/admin/signs`, {
    method: 'POST',
    headers,
    body: form,
  });
  return handleJson<AdminSign>(res);
}

export async function updateAdminSign(
  signId: string,
  payload: {
    display_name?: string;
    category?: string | null;
    urdu_word?: string | null;
    transliteration?: string | null;
    is_learning_eligible?: boolean;
    is_verified_tested?: boolean;
  },
): Promise<AdminSign> {
  const headers = await authHeaders();
  const res = await fetch(`${API_URL}/api/admin/signs/${signId}`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify(payload),
  });
  return handleJson<AdminSign>(res);
}

export async function toggleAdminSign(signId: string): Promise<AdminSign> {
  const headers = await authHeaders();
  const res = await fetch(`${API_URL}/api/admin/signs/${signId}/toggle`, {
    method: 'PATCH',
    headers,
  });
  return handleJson<AdminSign>(res);
}

export async function deleteAdminSign(signId: string): Promise<{ deleted: boolean; id: string }> {
  const headers = await authHeaders();
  const res = await fetch(`${API_URL}/api/admin/signs/${signId}`, {
    method: 'DELETE',
    headers,
  });
  return handleJson<{ deleted: boolean; id: string }>(res);
}

// ─── Users (A4) ──────────────────────────────────────────────────────────────

export async function listAdminUsers(
  search?: string,
  role?: 'student' | 'admin',
): Promise<AdminUserList> {
  const headers = await authHeaders();
  const params = new URLSearchParams({ limit: '100' });
  if (search?.trim()) params.set('search', search.trim());
  if (role) params.set('role', role);
  const res = await fetch(`${API_URL}/api/admin/users?${params.toString()}`, { headers });
  return handleJson<AdminUserList>(res);
}

export async function setAdminUserStatus(
  userId: string,
  isActive: boolean,
): Promise<AdminUser> {
  const headers = await authHeaders();
  const res = await fetch(`${API_URL}/api/admin/users/${userId}/status`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ is_active: isActive }),
  });
  return handleJson<AdminUser>(res);
}

export async function setAdminUserRole(
  userId: string,
  role: 'student' | 'admin',
): Promise<AdminUser> {
  const headers = await authHeaders();
  const res = await fetch(`${API_URL}/api/admin/users/${userId}/role`, {
    method: 'PATCH',
    headers,
    body: JSON.stringify({ role }),
  });
  return handleJson<AdminUser>(res);
}
