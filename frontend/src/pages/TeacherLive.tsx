import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { api, LiveSession, Visibility } from '../api/client';
import { errorMessage } from '../components/errors';
import { GradeSelect } from '../components/GradeSelect';
import { Chip, Empty, Field, Notice, PageHead } from '../components/ui';
import { fmtDateTime } from '../format';

export default function TeacherLive() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [items, setItems] = useState<LiveSession[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [title, setTitle] = useState('');
  const [grade, setGrade] = useState<number | null>(null);
  const [visibility, setVisibility] = useState<Visibility>('FREE');
  const [when, setWhen] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api<LiveSession[]>('/teacher/live')
      .then(setItems)
      .catch((e) => setError(errorMessage(e, t)))
      .finally(() => setLoaded(true));
  }, [t]);
  useEffect(load, [load]);

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (grade == null) return;
    setError('');
    setBusy(true);
    try {
      const s = await api<LiveSession>('/teacher/live', {
        method: 'POST',
        body: JSON.stringify({
          title,
          gradeLevel: grade,
          visibility,
          ...(when ? { scheduledAt: new Date(when).toISOString() } : {}),
        }),
      });
      navigate(`/teacher/live/${s.id}`);
    } catch (err) {
      setError(errorMessage(err, t));
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead title={t('live.title')} />
      <div className="cols">
        <section>
          {loaded && items.length === 0 ? (
            <Empty emoji="🎥">{t('ui.addFirstLive')}</Empty>
          ) : (
            <ul className="list">
              {items.map((s) => (
                <li key={s.id} className="item">
                  <div className="item-main">
                    <span className="file-ico" aria-hidden="true">{s.status === 'LIVE' ? '🔴' : s.status === 'ENDED' ? '✅' : '🗓️'}</span>
                    <div>
                      <Link className="item-title" to={`/teacher/live/${s.id}`}>{s.title}</Link>
                      <div className="item-meta">
                        {s.status === 'LIVE' && <span className="chip chip-live"><span className="live-dot" />{t('live.now')}</span>}
                        {s.status === 'ENDED' && <Chip tone="ink">{t('live.ended')}</Chip>}
                        <Chip tone="blue">{t('grade.label', { n: s.gradeLevel })}</Chip>
                        <Chip tone={s.visibility === 'PREMIUM' ? 'violet' : 'jade'}>{s.visibility === 'PREMIUM' ? t('ui.premium') : t('ui.free')}</Chip>
                        <Chip tone="ink" icon="calendar">{s.scheduledAt ? fmtDateTime(s.scheduledAt) : t('live.noDate')}</Chip>
                      </div>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <form className="sheet" onSubmit={onSubmit}>
          <h2>{t('live.create')}</h2>
          <Field label={t('live.newTitle')}>
            <input value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={120} />
          </Field>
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
          {error && <Notice kind="err">{error}</Notice>}
          <button className="btn btn-primary" disabled={busy || grade == null}>{t('live.create')}</button>
        </form>
      </div>
    </>
  );
}
