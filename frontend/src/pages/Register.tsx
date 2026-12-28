import { FormEvent, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { homeFor, useAuth } from '../auth/AuthContext';
import { AuthArt } from '../components/AuthArt';
import { errorMessage } from '../components/errors';
import { Icon } from '../components/Icon';
import { LanguageSwitcher } from '../components/LanguageSwitcher';
import { Logo } from '../components/Logo';
import { Field, Notice } from '../components/ui';

type SignupRole = 'TEACHER' | 'PARENT';

export default function Register() {
  const { t } = useTranslation();
  const { register } = useAuth();
  const navigate = useNavigate();
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<SignupRole>('PARENT');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      const user = await register({ fullName, email, password, role });
      navigate(homeFor(user.role), { replace: true });
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  };

  const roles: { id: SignupRole; emoji: string }[] = [
    { id: 'PARENT', emoji: '👨‍👩‍👧' },
    { id: 'TEACHER', emoji: '🧑‍🏫' },
  ];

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
          <h1>{t('register.title')}</h1>
          <div>
            <div className="muted small" style={{ marginBlockEnd: '.4rem', fontWeight: 600 }}>{t('register.role')}</div>
            <div className="role-pick" role="radiogroup" aria-label={t('register.role')}>
              {roles.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={role === r.id}
                  className={`role-card ${role === r.id ? 'on' : ''}`}
                  onClick={() => setRole(r.id)}
                >
                  <span className="tick"><Icon name="check" size={14} /></span>
                  <span className="emoji" aria-hidden="true">{r.emoji}</span>
                  <strong>{t(`roles.${r.id}`)}</strong>
                  <small>{t(r.id === 'PARENT' ? 'ui.roleDescParent' : 'ui.roleDescTeacher')}</small>
                </button>
              ))}
            </div>
          </div>
          <Field label={t('register.fullName')}>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} required minLength={2} autoComplete="name" />
          </Field>
          <Field label={t('register.email')}>
            <input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="email" />
          </Field>
          <Field label={t('register.password')}>
            <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} autoComplete="new-password" />
          </Field>
          {error && <Notice kind="err">{error}</Notice>}
          <button className="btn btn-primary btn-lg btn-block" disabled={busy}>{t('register.submit')}</button>
          <Notice kind="info">{t('register.studentNote')}</Notice>
          <p className="auth-alt">{t('register.hasAccount')} <Link to="/login">{t('register.login')}</Link></p>
        </form>
      </main>
    </div>
  );
}
