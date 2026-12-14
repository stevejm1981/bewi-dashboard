'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { changePassword } from '@/app/account/password/actions';

const MIN_LENGTH = 10;

export function ChangePasswordForm({ canCancel }: { canCancel: boolean }) {
  const router = useRouter();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    if (password.length < MIN_LENGTH) return setError(`Use at least ${MIN_LENGTH} characters.`);
    if (password !== confirm) return setError("The passwords don't match.");

    setSubmitting(true);
    const result = await changePassword(password);
    if (!result.ok) {
      setError(result.error);
      setSubmitting(false);
      return;
    }
    router.push('/matrix');
    router.refresh();
  }

  const inputClass =
    'w-full px-0 py-2.5 bg-transparent border-0 border-b border-line-strong focus:outline-none focus:border-ink text-sm tabular';

  return (
    <form onSubmit={onSubmit} className="space-y-5">
      <div>
        <label className="eyebrow block mb-2">New password</label>
        <input type="password" autoComplete="new-password" required value={password}
          onChange={e => setPassword(e.target.value)} className={inputClass} />
        <p className="text-xs text-ink-muted mt-1">At least {MIN_LENGTH} characters.</p>
      </div>
      <div>
        <label className="eyebrow block mb-2">Confirm new password</label>
        <input type="password" autoComplete="new-password" required value={confirm}
          onChange={e => setConfirm(e.target.value)} className={inputClass} />
      </div>

      {error && <p className="text-xs text-accent-alert tabular">{error}</p>}

      <button
        type="submit"
        disabled={submitting}
        className="w-full mt-8 px-4 py-3.5 bg-ink text-paper text-xs uppercase tracking-[0.14em] font-medium hover:bg-ink-soft transition-colors disabled:opacity-60"
      >
        {submitting ? 'Saving…' : 'Save password'}
      </button>
      {canCancel && (
        <Link href="/matrix" className="block text-center text-xs uppercase tracking-[0.14em] text-ink-muted hover:text-ink">
          Cancel
        </Link>
      )}
    </form>
  );
}
