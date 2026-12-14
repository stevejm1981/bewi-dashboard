import { redirect } from 'next/navigation';
import type { User } from '@supabase/supabase-js';
import { getSupabaseServiceClient } from '@/lib/supabase/server';
import { getCurrentUser, isAdmin, mustChangePassword } from '@/lib/auth/users';
import { DashboardHeader } from '@/components/dashboard/DashboardHeader';
import { UsersManager, type UserRow } from '@/components/users/UsersManager';

export const dynamic = 'force-dynamic';

export default async function UsersPage() {
  const me = await getCurrentUser();
  if (!me) redirect('/login');
  if (!isAdmin(me)) redirect('/matrix');

  const service = getSupabaseServiceClient();
  const { data } = await service.auth.admin.listUsers({ perPage: 1000 });
  const rows: UserRow[] = ((data?.users ?? []) as User[])
    .map(u => ({
      id: u.id,
      email: u.email ?? '',
      fullName: (u.user_metadata?.full_name as string | undefined) ?? '',
      admin: isAdmin(u),
      awaitingFirstLogin: mustChangePassword(u),
      lastSignIn: u.last_sign_in_at ?? null,
    }))
    .sort((a, b) => Number(b.admin) - Number(a.admin) || a.email.localeCompare(b.email));

  return (
    <div className="min-h-screen">
      <DashboardHeader active="/users" />
      <main className="max-w-[1100px] mx-auto px-8 py-10">
        <div className="eyebrow text-ink-muted">Access</div>
        <h1 className="headline text-3xl mt-1">Users</h1>
        <p className="text-sm text-ink-muted mt-2 max-w-2xl">
          Add people, reset forgotten passwords and remove leavers. New users and resets get a temporary password,
          shown once below; pass it on and they&apos;ll be asked to choose their own when they sign in.
          Admins can manage users; everyone else can only view the dashboards.
        </p>
        <UsersManager users={rows} currentUserId={me.id} />
      </main>
    </div>
  );
}
