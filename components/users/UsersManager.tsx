'use client';

import { useState, useTransition } from 'react';
import { addUser, removeUser, resetPassword, setAdmin, type ActionResult } from '@/app/users/actions';

export interface UserRow {
  id: string;
  email: string;
  fullName: string;
  admin: boolean;
  awaitingFirstLogin: boolean;
  lastSignIn: string | null;
}

interface Issued { email: string; password: string; kind: 'added' | 'reset' }

const inputClass =
  'w-full px-0 py-2 bg-transparent border-0 border-b border-line-strong focus:outline-none focus:border-ink text-sm';
const primaryButton =
  'px-4 py-2.5 bg-ink text-paper text-xs uppercase tracking-[0.14em] font-medium hover:bg-ink-soft transition-colors disabled:opacity-60';
const linkButton =
  'text-xs uppercase tracking-[0.14em] text-ink-muted hover:text-ink transition-colors disabled:opacity-50';

function formatSignIn(iso: string | null): string {
  if (!iso) return 'Never';
  return new Date(iso).toLocaleString('en-GB', {
    timeZone: 'Europe/London', day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  });
}

export function UsersManager({ users, currentUserId }: { users: UserRow[]; currentUserId: string }) {
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [issued, setIssued] = useState<Issued | null>(null);
  const [confirmRemove, setConfirmRemove] = useState<string | null>(null);

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('');
  const [makeAdmin, setMakeAdmin] = useState(false);

  function run(action: () => Promise<ActionResult>, onOk?: (r: Extract<ActionResult, { ok: true }>) => void) {
    setError(null);
    startTransition(async () => {
      const result = await action();
      if (!result.ok) {
        setError(result.error);
        return;
      }
      onOk?.(result);
    });
  }

  function onAdd(e: React.FormEvent) {
    e.preventDefault();
    run(
      () => addUser({ email, fullName, admin: makeAdmin }),
      r => {
        setIssued({ email: r.email ?? email, password: r.tempPassword ?? '', kind: 'added' });
        setEmail('');
        setFullName('');
        setMakeAdmin(false);
      },
    );
  }

  return (
    <div className="mt-8 space-y-8">
      {issued && <IssuedPassword issued={issued} onDone={() => setIssued(null)} />}

      <form onSubmit={onAdd} className="surface p-6">
        <div className="eyebrow">Add a user</div>
        <div className="grid gap-5 md:grid-cols-[1fr_1fr_auto_auto] items-end mt-4">
          <label className="block">
            <span className="eyebrow block mb-1">Email</span>
            <input type="email" required value={email} onChange={e => setEmail(e.target.value)} className={inputClass} />
          </label>
          <label className="block">
            <span className="eyebrow block mb-1">Name</span>
            <input value={fullName} onChange={e => setFullName(e.target.value)} className={inputClass} />
          </label>
          <label className="flex items-center gap-2 text-sm pb-2">
            <input type="checkbox" checked={makeAdmin} onChange={e => setMakeAdmin(e.target.checked)} />
            Admin
          </label>
          <button type="submit" disabled={pending} className={primaryButton}>
            {pending ? 'Working…' : 'Add user'}
          </button>
        </div>
      </form>

      {error && <p className="text-sm text-accent-alert">{error}</p>}

      <div className="surface overflow-x-auto">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left border-b divider">
              <th className="eyebrow font-medium px-6 py-3">User</th>
              <th className="eyebrow font-medium px-6 py-3">Access</th>
              <th className="eyebrow font-medium px-6 py-3">Last signed in</th>
              <th className="px-6 py-3" />
            </tr>
          </thead>
          <tbody>
            {users.map(u => {
              const isMe = u.id === currentUserId;
              return (
                <tr key={u.id} className="border-b divider last:border-0 align-top">
                  <td className="px-6 py-4">
                    <div className="font-medium">{u.fullName || u.email}</div>
                    {u.fullName && <div className="text-ink-muted text-xs mt-0.5">{u.email}</div>}
                  </td>
                  <td className="px-6 py-4">
                    <div>{u.admin ? 'Admin' : 'Viewer'}{isMe && <span className="text-ink-muted"> (you)</span>}</div>
                    {u.awaitingFirstLogin && (
                      <div className="text-xs text-accent-warm mt-0.5">Temporary password not yet changed</div>
                    )}
                  </td>
                  <td className="px-6 py-4 tabular text-ink-muted whitespace-nowrap">{formatSignIn(u.lastSignIn)}</td>
                  <td className="px-6 py-4">
                    {confirmRemove === u.id ? (
                      <div className="flex flex-wrap justify-end items-center gap-4">
                        <span className="text-xs">Remove {u.fullName || u.email}?</span>
                        <button
                          className={`${linkButton} text-accent-alert hover:text-accent-alert`}
                          disabled={pending}
                          onClick={() => run(() => removeUser(u.id), () => setConfirmRemove(null))}
                        >
                          Yes, remove
                        </button>
                        <button className={linkButton} onClick={() => setConfirmRemove(null)}>Cancel</button>
                      </div>
                    ) : (
                      <div className="flex flex-wrap justify-end gap-5">
                        <button
                          className={linkButton}
                          disabled={pending}
                          onClick={() =>
                            run(() => resetPassword(u.id), r =>
                              setIssued({ email: r.email ?? u.email, password: r.tempPassword ?? '', kind: 'reset' }),
                            )
                          }
                        >
                          Reset password
                        </button>
                        {!isMe && (
                          <button className={linkButton} disabled={pending} onClick={() => run(() => setAdmin(u.id, !u.admin))}>
                            {u.admin ? 'Make viewer' : 'Make admin'}
                          </button>
                        )}
                        {!isMe && (
                          <button className={linkButton} disabled={pending} onClick={() => setConfirmRemove(u.id)}>
                            Remove
                          </button>
                        )}
                      </div>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function IssuedPassword({ issued, onDone }: { issued: Issued; onDone: () => void }) {
  const [copied, setCopied] = useState(false);
  const message =
    `Howden dashboard: https://bewi-dashboard.supplylens.co.uk\n` +
    `Email: ${issued.email}\nTemporary password: ${issued.password}\n` +
    `You'll be asked to choose your own password when you sign in.`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(message);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="surface p-6 border-accent-ok">
      <div className="eyebrow text-accent-ok">
        {issued.kind === 'added' ? 'User added' : 'Password reset'}
      </div>
      <p className="text-sm mt-2">
        Give <strong>{issued.email}</strong> this temporary password. It won&apos;t be shown again.
      </p>
      <div className="data-figure text-2xl mt-3 select-all">{issued.password}</div>
      <div className="flex gap-5 mt-4">
        <button onClick={copy} className={primaryButton}>{copied ? 'Copied' : 'Copy sign-in details'}</button>
        <button onClick={onDone} className={linkButton}>Done</button>
      </div>
    </div>
  );
}
