import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { api, ApiError, JoinConfig, LiveSession, Visibility } from '../api/client';
import { errorMessage } from '../components/errors';
import { GradeSelect } from '../components/GradeSelect';
import { Icon } from '../components/Icon';
import { LiveRoom } from '../components/LiveRoom';
import { Chip, Field, Notice, PageHead } from '../components/ui';
import { fmtDateTime } from '../format';

/** Valeur pour <input type="datetime-local"> (heure locale). */
const toLocalInput = (iso: string | null) => {
  if (!iso) return '';
  const d = new Date(iso);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function TeacherLiveSession() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const [s, setS] = useState<LiveSession | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [grade, setGrade] = useState<number | null>(null);
  const [visibility, setVisibility] = useState<Visibility>('FREE');
  const [when, setWhen] = useState('');
  const [room, setRoom] = useState<JoinConfig | null>(null);
  const [error, setError] = useState('');

  const apply = useCallback((x: LiveSession) => {
    setS(x);
    setTitle(x.title);
    setDescription(x.description);
    setGrade(x.gradeLevel);
    setVisibility(x.visibility);
    setWhen(toLocalInput(x.scheduledAt));
  }, []);

  useEffect(() => {
    api<LiveSession>(`/teacher/live/${id}`)
      .then(apply)
      .catch((e) => {
        if (e instanceof ApiError && e.code === 'NOT_FOUND') navigate('/teacher/live', { replace: true });
        else setError(errorMessage(e, t));
      });
  }, [id, apply, navigate, t]);

  const run = async (fn: () => Promise<unknown>) => {
    setError('');
    try {
      await fn();
    } catch (e) {
      setError(errorMessage(e, t));
    }
  };

  const enter = () => run(async () => setRoom(await api<JoinConfig>(`/teacher/live/${id}/join`, { method: 'POST' })));

  const start = () =>
    run(async () => {
      apply(await api<LiveSession>(`/teacher/live/${id}/start`, { method: 'POST' }));
      await enter();
    });

  const end = async () => {
    if (!window.confirm(t('live.endConfirm'))) return;
    await run(async () => {
      apply(await api<LiveSession>(`/teacher/live/${id}/end`, { method: 'POST' }));
      setRoom(null);
    });
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    return run(async () => {
      apply(await api<LiveSession>(`/teacher/live/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title,
          description,
          gradeLevel: grade,
          visibility,
          ...(when ? { scheduledAt: new Date(when).toISOString() } : {}),
        }),
      }));
    });
  };

  const remove = async () => {
    if (!window.confirm(t('live.confirmDelete'))) return;
    await run(async () => {
      await api(`/teacher/live/${id}`, { method: 'DELETE' });
      navigate('/teacher/live', { replace: true });
    });
  };

  if (!s) return <p className="muted">{error || t('common.loading')}</p>;

  return (
    <>
      <PageHead
        back={{ to: '/teacher/live', label: t('common.back') }}
        title={s.title}
        sub={
          <>
            {s.status === 'LIVE' && <span className="chip chip-live"><span className="live-dot" />{t('live.now')}</span>}
            {s.status === 'ENDED' && <Chip tone="ink">{t('live.ended')}</Chip>}
            <Chip tone="blue">{t('grade.label', { n: s.gradeLevel })}</Chip>
            <Chip tone={s.visibility === 'PREMIUM' ? 'violet' : 'jade'}>{t(`visibility.${s.visibility}`)}</Chip>
            <Chip tone="ink" icon="calendar">{s.scheduledAt ? fmtDateTime(s.scheduledAt) : t('live.noDate')}</Chip>
          </>
        }
        actions={
          <>
            {s.status === 'SCHEDULED' && (
              <button className="btn btn-primary btn-lg" onClick={start}>
                <Icon name="play" size={18} />
                {t('live.start')}
              </button>
            )}
            {s.status === 'LIVE' && !room && (
              <button className="btn btn-primary btn-lg" onClick={enter}>{t('live.enter')}</button>
            )}
            {s.status === 'LIVE' && (
              <button className="btn btn-danger" onClick={end}>{t('live.end')}</button>
            )}
          </>
        }
      />

      {error && <Notice kind="err">{error}</Notice>}
      {room && s.status === 'LIVE' && <LiveRoom config={room} moderator onClose={() => setRoom(null)} />}

      {s.status !== 'ENDED' && (
        <form className="sheet" onSubmit={save}>
          <h2>{t('live.title')}</h2>
          <Field label={t('live.newTitle')}>
            <input value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={120} />
          </Field>
          <Field label={t('live.description')}>
            <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={3} maxLength={2000} />
          </Field>
          <div className="grid">
            <Field label={t('grade.select')}>
              <GradeSelect value={grade} onChange={setGrade} required />
            </Field>
            <Field label={t('live.visibility')}>
              <select value={visibility} onChange={(e) => setVisibility(e.target.value as Visibility)}>
                <option value="FREE">{t('visibility.FREE')}</option>
                <option value="PREMIUM">{t('visibility.PREMIUM')}</option>
              </select>
            </Field>
            <Field label={t('live.when')}>
              <input type="datetime-local" value={when} onChange={(e) => setWhen(e.target.value)} dir="ltr" />
            </Field>
          </div>
          <div><button className="btn btn-primary">{t('live.save')}</button></div>
        </form>
      )}

      <div className="danger">
        <strong>{t('ui.danger')}</strong>
        <button className="btn btn-danger btn-sm" onClick={remove}>
          <Icon name="trash" size={16} />
          {t('live.delete')}
        </button>
      </div>
    </>
  );
}
