import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { api, ApiError, ClassroomDetail } from '../api/client';
import { errorMessage } from '../components/errors';
import { Icon } from '../components/Icon';
import { Avatar, Chip, Empty, Field, Notice, PageHead, SectionTitle } from '../components/ui';

export default function TeacherClass() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const [cls, setCls] = useState<ClassroomDetail | null>(null);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api<ClassroomDetail>(`/teacher/classrooms/${id}`)
      .then(setCls)
      .catch((e) => {
        if (e instanceof ApiError && e.code === 'NOT_FOUND') navigate('/teacher', { replace: true });
        else setError(errorMessage(e, t));
      });
  }, [id, navigate, t]);
  useEffect(load, [load]);

  const act = async (fn: () => Promise<unknown>) => {
    setError('');
    try {
      await fn();
      load();
    } catch (err) {
      setError(errorMessage(err, t));
    }
  };

  const addPupil = async (e: FormEvent) => {
    e.preventDefault();
    setBusy(true);
    await act(async () => {
      await api(`/teacher/classrooms/${id}/students`, { method: 'POST', body: JSON.stringify({ fullName, username, password }) });
      setFullName('');
      setUsername('');
      setPassword('');
    });
    setBusy(false);
  };

  const deleteClass = async () => {
    if (!window.confirm(t('classes.confirmDelete'))) return;
    try {
      await api(`/teacher/classrooms/${id}`, { method: 'DELETE' });
      navigate('/teacher', { replace: true });
    } catch (err) {
      setError(errorMessage(err, t));
    }
  };

  const copy = async () => {
    if (!cls) return;
    try {
      await navigator.clipboard.writeText(cls.inviteCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      /* presse-papiers indisponible : le code reste affiché */
    }
  };

  if (!cls) return <p className="muted">{error || t('common.loading')}</p>;

  return (
    <>
      <PageHead
        back={{ to: '/teacher', label: t('common.back') }}
        title={cls.name}
        sub={<Chip tone="blue">{t('grade.label', { n: cls.gradeLevel })}</Chip>}
      />

      {error && <Notice kind="err">{error}</Notice>}

      <section className="sheet">
        <h2>{t('classes.code')}</h2>
        <div className="code-box">
          <span className="code">{cls.inviteCode}</span>
          <button className="btn btn-sm" onClick={copy}>
            <Icon name={copied ? 'check' : 'copy'} size={16} />
            {copied ? t('ui.copied') : t('ui.copy')}
          </button>
          <button className="btn btn-sm btn-ghost" onClick={() => act(() => api(`/teacher/classrooms/${id}/code`, { method: 'POST' }))}>
            <Icon name="refresh" size={16} />
            {t('classes.newCode')}
          </button>
        </div>
        <p className="muted">{t('classes.shareCode')}</p>
      </section>

      <div className="cols">
        <section>
          <SectionTitle icon="users" tone="jade">{t('classes.members')} ({cls.members.length})</SectionTitle>
          {cls.members.length === 0 ? (
            <Empty emoji="🧒">{t('classes.noMembers')}</Empty>
          ) : (
            <ul className="list">
              {cls.members.map((m) => (
                <li key={m.id} className="item">
                  <div className="item-main">
                    <Avatar name={m.fullName} />
                    <div>
                      <div className="item-title">{m.fullName}</div>
                      <div className="muted small"><bdi>{m.username}</bdi></div>
                    </div>
                  </div>
                  <button className="btn btn-sm btn-ghost" onClick={() => act(() => api(`/teacher/classrooms/${id}/members/${m.id}`, { method: 'DELETE' }))}>
                    {t('classes.remove')}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>

        <form className="sheet" onSubmit={addPupil}>
          <h2>{t('classes.addPupil')}</h2>
          <Field label={t('parent.childName')}>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} required minLength={2} />
          </Field>
          <Field label={t('parent.childUsername')}>
            <input value={username} onChange={(e) => setUsername(e.target.value)} required pattern="[A-Za-z0-9._\-]{3,30}" dir="ltr" autoCapitalize="none" />
          </Field>
          <Field label={t('parent.childPassword')}>
            <input value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} dir="ltr" autoComplete="off" />
          </Field>
          <button className="btn btn-primary" disabled={busy}>{t('parent.create')}</button>
        </form>
      </div>

      <div className="danger">
        <strong>{t('ui.danger')}</strong>
        <button className="btn btn-danger btn-sm" onClick={deleteClass}>
          <Icon name="trash" size={16} />
          {t('classes.delete')}
        </button>
      </div>
    </>
  );
}
