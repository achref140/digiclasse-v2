import { FormEvent, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link, useNavigate } from 'react-router-dom';
import { api, Course, Subject, SUBJECTS, Visibility } from '../api/client';
import { errorMessage } from '../components/errors';
import { GradeSelect } from '../components/GradeSelect';
import { Chip, Empty, Field, Notice, PageHead } from '../components/ui';
import { SUBJECT_EMOJI } from '../subjects';

export default function TeacherCourses() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [title, setTitle] = useState('');
  const [grade, setGrade] = useState<number | null>(null);
  const [subject, setSubject] = useState<Subject>('MATH');
  const [visibility, setVisibility] = useState<Visibility>('FREE');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const load = useCallback(() => {
    api<Course[]>('/teacher/courses')
      .then(setCourses)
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
      const c = await api<Course>('/teacher/courses', {
        method: 'POST',
        body: JSON.stringify({ title, gradeLevel: grade, subject, visibility }),
      });
      navigate(`/teacher/courses/${c.id}`); // on passe directement à l'ajout des fichiers
    } catch (err) {
      setError(errorMessage(err, t));
      setBusy(false);
    }
  };

  return (
    <>
      <PageHead title={t('courses.title')} />
      <div className="cols">
        <section>
          {loaded && courses.length === 0 ? (
            <Empty emoji="📚">{t('ui.addFirstCourse')}</Empty>
          ) : (
            <div className="grid">
              {courses.map((c) => (
                <article key={c.id} className={`tile subj-${c.subject}`}>
                  <div className="tile-top">
                    <span className="tile-emoji" aria-hidden="true">{SUBJECT_EMOJI[c.subject]}</span>
                    <Chip tone={c.status === 'PUBLISHED' ? 'jade' : 'sun'}>{t(`status.${c.status}`)}</Chip>
                  </div>
                  <div className="tile-body">
                    <h3><Link to={`/teacher/courses/${c.id}`}>{c.title}</Link></h3>
                    <div className="tile-chips">
                      <Chip tone="blue">{t('grade.label', { n: c.gradeLevel })}</Chip>
                      <Chip tone="ink">{t(`subjects.${c.subject}`)}</Chip>
                      <Chip tone={c.visibility === 'PREMIUM' ? 'violet' : 'jade'} icon={c.visibility === 'PREMIUM' ? 'star' : undefined}>
                        {c.visibility === 'PREMIUM' ? t('ui.premium') : t('ui.free')}
                      </Chip>
                      <Chip tone="ink" icon="file">{c.fileCount}</Chip>
                    </div>
                  </div>
                </article>
              ))}
            </div>
          )}
        </section>

        <form className="sheet" onSubmit={onSubmit}>
          <h2>{t('courses.create')}</h2>
          <Field label={t('courses.newTitle')}>
            <input value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={120} />
          </Field>
          <Field label={t('grade.select')}>
            <GradeSelect value={grade} onChange={setGrade} required />
          </Field>
          <Field label={t('courses.subject')}>
            <select value={subject} onChange={(e) => setSubject(e.target.value as Subject)}>
              {SUBJECTS.map((s) => <option key={s} value={s}>{SUBJECT_EMOJI[s]} {t(`subjects.${s}`)}</option>)}
            </select>
          </Field>
          <Field label={t('courses.visibility')}>
            <select value={visibility} onChange={(e) => setVisibility(e.target.value as Visibility)}>
              <option value="FREE">{t('visibility.FREE')}</option>
              <option value="PREMIUM">{t('visibility.PREMIUM')}</option>
            </select>
          </Field>
          {error && <Notice kind="err">{error}</Notice>}
          <button className="btn btn-primary" disabled={busy || grade == null}>{t('courses.create')}</button>
        </form>
      </div>
    </>
  );
}
