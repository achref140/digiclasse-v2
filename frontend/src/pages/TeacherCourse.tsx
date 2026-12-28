import { ChangeEvent, FormEvent, useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { api, ApiError, Course, CourseFile, Subject, SUBJECTS, Visibility } from '../api/client';
import { errorMessage } from '../components/errors';
import { FileItem } from '../components/FileItem';
import { GradeSelect } from '../components/GradeSelect';
import { Icon } from '../components/Icon';
import { Chip, Field, Notice, PageHead, SectionTitle } from '../components/ui';
import { SUBJECT_EMOJI } from '../subjects';

const ACCEPT = '.pdf,.png,.jpg,.jpeg,.webp,.gif,.mp4,.webm,.mp3,.m4a,.ogg,.doc,.docx,.ppt,.pptx,.xlsx';

export default function TeacherCourse() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState<Course | null>(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [grade, setGrade] = useState<number | null>(null);
  const [subject, setSubject] = useState<Subject>('MATH');
  const [visibility, setVisibility] = useState<Visibility>('FREE');
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');
  const [uploading, setUploading] = useState(false);

  const apply = useCallback((c: Course) => {
    setCourse(c);
    setTitle(c.title);
    setDescription(c.description);
    setGrade(c.gradeLevel);
    setSubject(c.subject);
    setVisibility(c.visibility);
  }, []);

  const load = useCallback(() => {
    api<Course>(`/teacher/courses/${id}`)
      .then(apply)
      .catch((e) => {
        if (e instanceof ApiError && e.code === 'NOT_FOUND') navigate('/teacher/courses', { replace: true });
        else setError(errorMessage(e, t));
      });
  }, [id, apply, navigate, t]);
  useEffect(load, [load]);

  const run = async (fn: () => Promise<unknown>, ok?: string) => {
    setError('');
    setInfo('');
    try {
      await fn();
      if (ok) setInfo(ok);
    } catch (e) {
      setError(errorMessage(e, t));
    }
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    return run(async () => {
      apply(await api<Course>(`/teacher/courses/${id}`, {
        method: 'PATCH',
        body: JSON.stringify({ title, description, gradeLevel: grade, subject, visibility }),
      }));
    }, t('courses.saved'));
  };

  const togglePublish = () =>
    run(async () => {
      const action = course?.status === 'PUBLISHED' ? 'unpublish' : 'publish';
      apply(await api<Course>(`/teacher/courses/${id}/${action}`, { method: 'POST' }));
    });

  const upload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploading(true);
    const form = new FormData();
    form.append('file', file);
    await run(async () => {
      await api<CourseFile>(`/teacher/courses/${id}/files`, { method: 'POST', body: form });
      load();
    });
    setUploading(false);
  };

  const removeFile = (fileId: string) =>
    run(async () => {
      await api(`/teacher/courses/${id}/files/${fileId}`, { method: 'DELETE' });
      load();
    });

  const remove = async () => {
    if (!window.confirm(t('courses.confirmDelete'))) return;
    await run(async () => {
      await api(`/teacher/courses/${id}`, { method: 'DELETE' });
      navigate('/teacher/courses', { replace: true });
    });
  };

  if (!course) return <p className="muted">{error || t('common.loading')}</p>;
  const published = course.status === 'PUBLISHED';
  const files = course.files ?? [];

  return (
    <>
      <PageHead
        back={{ to: '/teacher/courses', label: t('common.back') }}
        title={<>{SUBJECT_EMOJI[course.subject]} {course.title}</>}
        sub={
          <>
            <Chip tone={published ? 'jade' : 'sun'}>{t(`status.${course.status}`)}</Chip>
            <Chip tone="blue">{t('grade.label', { n: course.gradeLevel })}</Chip>
            <Chip tone={course.visibility === 'PREMIUM' ? 'violet' : 'jade'}>{t(`visibility.${course.visibility}`)}</Chip>
          </>
        }
      />

      {error && <Notice kind="err">{error}</Notice>}
      {info && <Notice kind="ok">{info}</Notice>}

      <div className="cols">
        <div className="stack">
          <section>
            <SectionTitle icon="file" tone="violet">{t('courses.files')} ({files.length})</SectionTitle>
            <div className="stack-sm">
              {files.length === 0 && <Notice kind="info">{t('courses.noFiles')}</Notice>}
              {files.map((f) => (
                <FileItem
                  key={f.id}
                  file={f}
                  actions={
                    <button className="btn btn-sm btn-ghost" onClick={() => removeFile(f.id)} aria-label={t('courses.removeFile')}>
                      <Icon name="trash" size={16} />
                    </button>
                  }
                />
              ))}
              <label className="drop">
                <Icon name="upload" size={26} />
                {uploading ? t('courses.uploading') : t('courses.upload')}
                <input type="file" accept={ACCEPT} onChange={upload} disabled={uploading} />
              </label>
            </div>
          </section>

          <form className="sheet" onSubmit={save}>
            <h2>{t('courses.title')}</h2>
            <Field label={t('courses.newTitle')}>
              <input value={title} onChange={(e) => setTitle(e.target.value)} required minLength={2} maxLength={120} />
            </Field>
            <Field label={t('courses.description')}>
              <textarea value={description} onChange={(e) => setDescription(e.target.value)} rows={4} maxLength={2000} />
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
            <button className="btn btn-primary">{t('courses.save')}</button>
          </form>
        </div>

        <aside className="sheet">
          <h2>{t('ui.publishCard')}</h2>
          <p className="muted">{published ? t('courses.publishedHint') : t('courses.draftHint')}</p>
          <button className={`btn btn-lg ${published ? '' : 'btn-primary'}`} onClick={togglePublish}>
            {published ? t('courses.unpublish') : t('courses.publish')}
          </button>
          {!published && files.length === 0 && <p className="muted small">{t('courses.noFiles')}</p>}
        </aside>
      </div>

      <div className="danger">
        <strong>{t('ui.danger')}</strong>
        <button className="btn btn-danger btn-sm" onClick={remove}>
          <Icon name="trash" size={16} />
          {t('courses.delete')}
        </button>
      </div>
    </>
  );
}
