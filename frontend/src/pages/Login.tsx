import { FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { homeFor, useAuth } from '../auth/AuthContext';
import { AuthArt } from '../components/AuthArt';
import { errorMessage } from '../components/errors';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { Logo } from '../components/Logo';
import { Field, Notice } from '../components/ui';

export default function Login() {
  const { t } = useTranslation();
  const { login } = useAuth();
  const navigate = useNavigate();
  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await login(identifier, password);
      navigate(homeFor(user.role), { replace: true });
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="auth">
      <aside className="auth-art">
        <AuthArt />
        <div className="auth-top"><Logo light /></div>
        <div className="auth-copy">
          <h2>{t('ui.tagline')}</h2>
          <p>{t('ui.taglineSub')}</p>
        </div>
      </aside>
      <main className="auth-panel">
        <div className="auth-lang"><LanguageSwitcher /></div>
        <form className="auth-form" onSubmit={onSubmit}>
          <h1>{t('login.title')}</h1>
          <Field label={t('login.identifier')}>
            <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} required autoFocus autoComplete="username" autoCapitalize="none" />
          </Field>
          <Field label={t('login.password')}>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password" />
          </Field>
          {error && <Notice kind="err">{error}</Notice>}
          <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{t('login.submit')}</button>
          <Notice kind="info">{t('ui.loginHintStudent')}</Notice>
          <p className="auth-alt">{t('login.noAccount')} <Link to="/register">{t('login.register')}</Link></p>
        </form>
      </main>
    </div>
  );
}
