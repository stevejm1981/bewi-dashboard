'use server';

import { revalidatePath } from 'next/cache';
import type { User } from '@supabase/supabase-js';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { generateTempPassword, getCurrentUser, isAdmin } from '@/lib/auth/users';

export type ActionResult =
  | { ok: true; tempPassword?: string; email?: string }
  | { ok: false; error: string };

async function requireAdmin(): Promise<User> {
  const user = await getCurrentUser();
  if (!user || !isAdmin(user)) throw new Error('Only dashboard admins can manage users.');
  return user;
}

async function loadUser(id: string): Promise<User | null> {
  const service = getSupabaseServiceClient();
  const { data, error } = await service.auth.admin.getUserById(id);
  if (error) return null;
  return data.user as User;
}

async function adminCount(): Promise<number> {
  const service = getSupabaseServiceClient();
  const { data } = await service.auth.admin.listUsers({ perPage: 1000 });
  return (data?.users ?? []).filter((u: User) => isAdmin(u)).length;
}

function fail(err: unknown): ActionResult {
  return { ok: false, error: err instanceof Error ? err.message : 'Something went wrong.' };
}

export async function addUser(input: { email: string; fullName: string; admin: boolean }): Promise<ActionResult> {
  try {
    await requireAdmin();
    const email = input.email.trim().toLowerCase();
    const fullName = input.fullName.trim();
    if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return { ok: false, error: 'Enter a valid email address.' };

    const tempPassword = generateTempPassword();
    const service = getSupabaseServiceClient();
    const { error } = await service.auth.admin.createUser({
      email,
      password: tempPassword,
      email_confirm: true,
      user_metadata: fullName ? { full_name: fullName } : {},
      app_metadata: { role: input.admin ? 'admin' : 'user', must_change_password: true },
    });
    if (error) {
      if (/already/i.test(error.message)) return { ok: false, error: `${email} already has an account. Use Reset password instead.` };
      return { ok: false, error: error.message };
    }
    revalidatePath('/users');
    return { ok: true, tempPassword, email };
  } catch (err) {
    return fail(err);
  }
}

export async function resetPassword(userId: string): Promise<ActionResult> {
  try {
    await requireAdmin();
    const target = await loadUser(userId);
    if (!target) return { ok: false, error: 'User not found.' };

    const tempPassword = generateTempPassword();
    const service = getSupabaseServiceClient();
    const { error } = await service.auth.admin.updateUserById(userId, {
      password: tempPassword,
      app_metadata: { ...target.app_metadata, must_change_password: true },
      ban_duration: 'none',
    });
    if (error) return { ok: false, error: error.message };
    revalidatePath('/users');
    return { ok: true, tempPassword, email: target.email };
  } catch (err) {
    return fail(err);
  }
}

export async function setAdmin(userId: string, admin: boolean): Promise<ActionResult> {
  try {
    const me = await requireAdmin();
    if (!admin && userId === me.id) return { ok: false, error: "You can't remove your own admin access." };
    const target = await loadUser(userId);
    if (!target) return { ok: false, error: 'User not found.' };

    const service = getSupabaseServiceClient();
    const { error } = await service.auth.admin.updateUserById(userId, {
      app_metadata: { ...target.app_metadata, role: admin ? 'admin' : 'user' },
    });
    if (error) return { ok: false, error: error.message };
    revalidatePath('/users');
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}

export async function removeUser(userId: string): Promise<ActionResult> {
  try {
    const me = await requireAdmin();
    if (userId === me.id) return { ok: false, error: "You can't remove yourself." };
    const target = await loadUser(userId);
    if (!target) return { ok: false, error: 'User not found.' };
    if (isAdmin(target) && (await adminCount()) <= 1) return { ok: false, error: "You can't remove the last admin." };

    const service = getSupabaseServiceClient();
    const { error } = await service.auth.admin.deleteUser(userId);
    if (error) return { ok: false, error: error.message };
    revalidatePath('/users');
    return { ok: true };
  } catch (err) {
    return fail(err);
  }
}
