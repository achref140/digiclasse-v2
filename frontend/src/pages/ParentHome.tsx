import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { api, ClassroomSummary, Course, User } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { ClassList } from '../components/ClassList';
import { errorMessage } from '../components/errors';
import { GradeSelect } from '../components/GradeSelect';
import { JoinForm } from '../components/JoinForm';
import { Avatar, Chip, Empty, Field, Notice, SectionTitle } from '../components/ui';
import { SUBJECT_EMOJI } from '../subjects';

function ChildCard({ child, onChanged }: { child: User; onChanged: () => void }) {
  const { t } = useTranslation();
  const [classes, setClasses] = useState<ClassroomSummary[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    api<ClassroomSummary[]>(`/parent/children/${child.id}/classrooms`).then(setClasses).catch(() => setClasses([]));
    api<Course[]>(`/parent/children/${child.id}/courses`).then(setCourses).catch(() => setCourses([]));
  }, [child.id]);
  useEffect(load, [load, child.gradeLevel]);

  const changeGrade = async (n: number) => {
    setError('');
    try {
      await api(`/parent/children/${child.id}`, { method: 'PATCH', body: JSON.stringify({ gradeLevel: n }) });
      onChanged();
      load();
    } catch (e) {
      setError(errorMessage(e, t));
    }
  };

  const leave = async (id: string) => {
    await api(`/parent/children/${child.id}/classrooms/${id}`, { method: 'DELETE' }).catch(() => undefined);
    load();
  };

  return (
    <article className="sheet">
      <div className="item-main">
        <Avatar name={child.fullName} size={52} />
        <div>
          <h3>{child.fullName}</h3>
          <div className="item-meta">
            <Chip tone="ink" icon="user"><bdi dir="ltr">{child.username}</bdi></Chip>
            {child.gradeLevel != null && <Chip tone="blue">{t('grade.label', { n: child.gradeLevel })}</Chip>}
          </div>
        </div>
      </div>

      <Field label={t('grade.select')}>
        <GradeSelect value={child.gradeLevel} onChange={changeGrade} />
      </Field>
      {error && <Notice kind="err">{error}</Notice>}

      <div className="stack-sm">
        <strong>{t('classes.mine')}</strong>
        <ClassList items={classes} onLeave={leave} />
      </div>

      {courses.length > 0 && (
        <div className="stack-sm">
          <strong>{t('courses.forChild')} ({courses.length})</strong>
          <div className="item-meta">
            {courses.map((c) => (
              <Chip key={c.id} tone="ink">{SUBJECT_EMOJI[c.subject]} {c.title}</Chip>
            ))}
          </div>
        </div>
      )}

      <div className="stack-sm">
        <strong>{t('classes.join')}</strong>
        {child.gradeLevel == null ? (
          <Notice kind="info">{t('classes.setGrade')}</Notice>
        ) : (
          <JoinForm path={`/parent/children/${child.id}/classrooms/join`} onJoined={load} />
        )}
      </div>
    </article>
  );
}

export default function ParentHome() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [children, setChildren] = useState<User[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [grade, setGrade] = useState<number | null>(null);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api<User[]>('/parent/children')
      .then(setChildren)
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
      await api<User>('/parent/children', {
        method: 'POST',
        body: JSON.stringify({ fullName, username, password, gradeLevel: grade }),
      });
      setFullName('');
      setUsername('');
      setPassword('');
      setGrade(null);
      load();
    } catch (err) {
      setError(errorMessage(err, t));
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <section className="hero">
        <div>
          <h1>{t('ui.helloParent', { name: user?.fullName })}</h1>
          <p className="hero-sub">{t('ui.subParent')}</p>
        </div>
        <div className="hero-chips"><Chip icon="users">{children.length} {t('ui.statChildren')}</Chip></div>
      </section>

      <div className="cols">
        <section>
          <SectionTitle icon="users" tone="jade">{t('parent.children')}</SectionTitle>
          {loaded && children.length === 0 ? (
            <Empty emoji="🧒">{t('ui.addFirstChild')}</Empty>
          ) : (
            <div className="stack">
              {children.map((c) => <ChildCard key={c.id} child={c} onChanged={load} />)}
            </div>
          )}
        </section>

        <form className="sheet" onSubmit={onSubmit}>
          <h2>{t('parent.add')}</h2>
          <Field label={t('parent.childName')}>
            <input value={fullName} onChange={(e) => setFullName(e.target.value)} required minLength={2} />
          </Field>
          <Field label={t('grade.select')}>
            <GradeSelect value={grade} onChange={setGrade} required />
          </Field>
          <Field label={t('parent.childUsername')}>
            <input value={username} onChange={(e) => setUsername(e.target.value)} required pattern="[A-Za-z0-9._\-]{3,30}" dir="ltr" autoCapitalize="none" />
          </Field>
          <Field label={t('parent.childPassword')}>
            <input value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} dir="ltr" autoComplete="off" />
          </Field>
          {error && <Notice kind="err">{error}</Notice>}
          <button className="btn btn-primary" disabled={busy || grade == null}>{t('parent.create')}</button>
        </form>
      </div>
    </>
  );
}
