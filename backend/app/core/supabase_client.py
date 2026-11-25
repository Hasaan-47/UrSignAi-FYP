"""
Supabase client — two instances:
- anon client: respects RLS, used for user-facing operations
- admin client: bypasses RLS via service_role key, used for trusted server-side operations only
"""
from supabase import create_client, Client

from app.core.config import settings

supabase: Client = create_client(settings.supabase_url, settings.supabase_anon_key)
supabase_admin: Client = create_client(settings.supabase_url, settings.supabase_service_role_key)