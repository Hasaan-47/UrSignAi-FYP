import { API_URL } from '../lib/config';

export interface Sign {
  id: string;
  word: string;
  display_name: string;
  variant: number;
  video_url: string;
  category: string | null;
  urdu_word?: string | null;
  transliteration?: string | null;
  created_at: string;
}

export async function getAllSigns(category?: string): Promise<Sign[]> {
  const url = category
    ? `${API_URL}/signs/?category=${encodeURIComponent(category)}`
    : `${API_URL}/signs/`;
  const res = await fetch(url);
  if (!res.ok) throw new Error('Failed to fetch signs');
  return res.json();
}

export async function searchSigns(query: string): Promise<Sign[]> {
  const res = await fetch(`${API_URL}/signs/search?q=${encodeURIComponent(query)}`);
  if (!res.ok) throw new Error('Failed to search signs');
  return res.json();
}

export async function getSignById(id: string): Promise<Sign> {
  const res = await fetch(`${API_URL}/signs/${id}`);
  if (!res.ok) throw new Error('Sign not found');
  return res.json();
}

export async function getCategories(): Promise<string[]> {
  const res = await fetch(`${API_URL}/signs/categories`);
  if (!res.ok) throw new Error('Failed to fetch categories');
  return res.json();
}