import { FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api } from '../api/client';
import { errorMessage } from './errors';

/** Saisie d'un code d'invitation ; `path` est l'endpoint POST .../join. */
export function JoinForm({ path, onJoined }: { path: string; onJoined: () => void }) {
  const { t } = useTranslation();
  const [code, setCode] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api(path, { method: 'POST', body: JSON.stringify({ code }) });
      setCode('');
      onJoined();
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <form className="join" onSubmit={submit}>
      <input
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        placeholder="ABC123"
        aria-label={t('classes.joinCode')}
        required
        minLength={4}
        maxLength={12}
        autoCapitalize="characters"
        autoComplete="off"
      />
      <button className="btn btn-primary" disabled={busy}>{t('classes.joinBtn')}</button>
      {error && <p className="error">{error}</p>}
    </form>
  );
}
