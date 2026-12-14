/**
 * Dashboard user helpers. Roles live in auth app_metadata, which only the
 * service role can write, so a user can't promote themselves.
 *
 *   app_metadata.role                 'admin' can add, reset and remove users
 *   app_metadata.must_change_password set when an admin issues a temporary password
 *   user_metadata.full_name           display name, set by the admin
 */

import { randomInt } from 'node:crypto';
import type { User } from '@supabase/supabase-js';
import { getSupabaseServerClient } from '@/lib/supabase/server';

export function isAdmin(user: Pick<User, 'app_metadata'> | null | undefined): boolean {
  return user?.app_metadata?.role === 'admin';
}

export function mustChangePassword(user: Pick<User, 'app_metadata'> | null | undefined): boolean {
  return user?.app_metadata?.must_change_password === true;
}

export async function getCurrentUser(): Promise<User | null> {
  const supabase = getSupabaseServerClient();
  const { data: { user } } = await supabase.auth.getUser();
  return user;
}

// No 0/O or 1/l/I, so it can be read out over the phone.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789';

export function generateTempPassword(): string {
  const chunk = () => Array.from({ length: 4 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('');
  return `${chunk()}-${chunk()}-${chunk()}`;
}

export const MIN_PASSWORD_LENGTH = 10;
