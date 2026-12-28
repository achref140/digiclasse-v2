import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { api, ClassroomSummary } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { errorMessage } from '../components/errors';
import { GradeSelect } from '../components/GradeSelect';
import { Avatar, Chip, Empty, Field, Notice, SectionTitle } from '../components/ui';

export default function TeacherHome() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [classes, setClasses] = useState<ClassroomSummary[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [name, setName] = useState('');
  const [grade, setGrade] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api<ClassroomSummary[]>('/teacher/classrooms')
      .then(setClasses)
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
      await api('/teacher/classrooms', { method: 'POST', body: JSON.stringify({ name, gradeLevel: grade }) });
      setName('');
      setGrade(null);
      load();
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  };

  const pupils = classes.reduce((n, c) => n + (c.memberCount ?? 0), 0);

  return (
    <>
      <section className="hero">
        <div>
          <h1>{t('ui.helloTeacher', { name: user?.fullName })}</h1>
          <p className="hero-sub">{t('ui.subTeacher')}</p>
        </div>
        <div className="hero-chips">
          <Chip icon="users">{classes.length} {t('ui.statClasses')}</Chip>
          <Chip icon="user">{pupils} {t('ui.statPupils')}</Chip>
        </div>
      </section>

      <div className="cols">
        <section>
          <SectionTitle icon="users" tone="blue">{t('classes.title')}</SectionTitle>
          {loaded && classes.length === 0 ? (
            <Empty emoji="🏫">{t('ui.addFirstClass')}</Empty>
          ) : (
            <ul className="list">
              {classes.map((c) => (
                <li key={c.id} className="item">
                  <div className="item-main">
                    <Avatar name={c.name} />
                    <div>
                      <Link className="item-title" to={`/teacher/classes/${c.id}`}>{c.name}</Link>
                      <div className="item-meta">
                        <Chip tone="blue">{t('grade.label', { n: c.gradeLevel })}</Chip>
                        <Chip tone="jade" icon="user">{c.memberCount} {t('classes.pupils')}</Chip>
                      </div>
                    </div>
                  </div>
                  <Chip tone="sun" icon="lock"><bdi dir="ltr">{c.inviteCode}</bdi></Chip>
                </li>
              ))}
            </ul>
          )}
        </section>

        <form className="sheet" onSubmit={onSubmit}>
          <h2>{t('classes.create')}</h2>
          <Field label={t('classes.name')}>
            <input value={name} onChange={(e) => setName(e.target.value)} required minLength={2} maxLength={80} />
          </Field>
          <Field label={t('grade.select')}>
            <GradeSelect value={grade} onChange={setGrade} required />
          </Field>
          {error && <Notice kind="err">{error}</Notice>}
          <button className="btn btn-primary" disabled={busy || grade == null}>{t('classes.create')}</button>
        </form>
      </div>
    </>
  );
}
