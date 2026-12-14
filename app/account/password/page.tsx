import { redirect } from 'next/navigation';
import { getCurrentUser, mustChangePassword } from '@/lib/auth/users';
import { ChangePasswordForm } from '@/components/auth/ChangePasswordForm';

export const dynamic = 'force-dynamic';

export default async function ChangePasswordPage() {
  const user = await getCurrentUser();
  if (!user) redirect('/login');
  const forced = mustChangePassword(user);

  return (
    <div className="min-h-screen flex items-center justify-center p-8">
      <div className="w-full max-w-sm">
        <div className="eyebrow mb-2">BEWI &middot; Howden</div>
        <h2 className="headline text-3xl mb-1">{forced ? 'Choose your password' : 'Change password'}</h2>
        <p className="text-sm text-ink-muted mb-8">
          {forced
            ? 'You signed in with a temporary password. Choose your own to carry on.'
            : `Signed in as ${user.email}.`}
        </p>
        <ChangePasswordForm canCancel={!forced} />
      </div>
    </div>
  );
}
