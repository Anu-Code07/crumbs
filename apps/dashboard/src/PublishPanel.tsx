import { parseLayout, type Layout } from '@crumbs/blocks/schema';
import type { FormEvent } from 'react';
import { everyBlock } from './draft';
import type { Version } from './server';
import type { Publishing } from './usePublishing';

type Props = { publishing: Publishing; onEdit(layout: Layout): void };

export function PublishPanel({ publishing, onEdit }: Props) {
  const { signedIn, error } = publishing;
  return (
    <>
      {error && (
        <p className="error" role="alert">
          {error}
        </p>
      )}
      {signedIn ? (
        <Versions publishing={publishing} onEdit={onEdit} />
      ) : (
        <SignIn publishing={publishing} />
      )}
    </>
  );
}

function SignIn({ publishing }: { publishing: Publishing }) {
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    publishing.signIn(String(form.get('email')), String(form.get('password')));
  };
  return (
    <section aria-label="Sign in to publish">
      <h2>Sign in to publish</h2>
      <form onSubmit={submit}>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" name="email" type="email" autoComplete="username" required />
        </div>
        <div className="field">
          <label htmlFor="password">Password</label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
          />
        </div>
        <button className="pill" disabled={publishing.busy}>
          Sign in
        </button>
      </form>
    </section>
  );
}

function Versions({ publishing, onEdit }: Props) {
  const { published, busy, rollBack, signOut } = publishing;
  return (
    <section aria-label="Versions">
      <h2>Versions</h2>
      {published?.versions.length === 0 && <p className="hint">Nothing published yet.</p>}
      <ul className="versions">
        {published?.versions.map((version) => {
          const { number } = version;
          const parsed = parseLayout(version.layout);
          return (
            <li key={number}>
              <div>
                <strong>Version {number}</strong>
                <span className="hint">{describe(version)}</span>
              </div>
              {parsed.ok && (
                <button
                  className="link"
                  aria-label={`Edit version ${number}`}
                  onClick={() => onEdit(parsed.layout)}
                >
                  Edit
                </button>
              )}
              {number === published.liveNumber ? (
                <span className="live">Live</span>
              ) : (
                <button
                  className="link"
                  aria-label={`Roll back to version ${number}`}
                  disabled={busy}
                  onClick={() => rollBack(number)}
                >
                  Roll back
                </button>
              )}
            </li>
          );
        })}
      </ul>
      <button className="link" disabled={busy} onClick={signOut}>
        Sign out
      </button>
    </section>
  );
}

function describe({ layout, createdAt }: Version): string {
  const when = new Date(createdAt).toLocaleString(undefined, {
    dateStyle: 'medium',
    timeStyle: 'short',
  });
  const parsed = parseLayout(layout);
  if (!parsed.ok) return `Can’t be read by this dashboard, ${when}`;
  const count = everyBlock(parsed.layout).length;
  return `${count} ${count === 1 ? 'block' : 'blocks'}, ${when}`;
}
