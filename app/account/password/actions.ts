'use server';

import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getCurrentUser, MIN_PASSWORD_LENGTH } from '@/lib/auth/users';

export async function changePassword(password: string): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await getCurrentUser();
  if (!user) return { ok: false, error: 'Your session has expired. Sign in again.' };
  if (password.length < MIN_PASSWORD_LENGTH) {
    return { ok: false, error: `Use at least ${MIN_PASSWORD_LENGTH} characters.` };
  }

  const service = getSupabaseServiceClient();
  const { error } = await service.auth.admin.updateUserById(user.id, {
    password,
    app_metadata: { ...user.app_metadata, must_change_password: false },
  });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
