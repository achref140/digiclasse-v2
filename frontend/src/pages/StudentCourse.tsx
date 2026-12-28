import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { api, Course } from '../api/client';
import { FileItem } from '../components/FileItem';
import { Chip, PageHead } from '../components/ui';
import { SUBJECT_EMOJI } from '../subjects';

export default function StudentCourse() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const [course, setCourse] = useState<Course | null>(null);

  useEffect(() => {
    api<Course>(`/student/courses/${id}`)
      .then(setCourse)
      .catch(() => navigate('/student', { replace: true }));
  }, [id, navigate]);

  if (!course) return <p className="muted">{t('common.loading')}</p>;

  return (
    <>
      <PageHead
        back={{ to: '/student', label: t('common.back') }}
        title={<>{SUBJECT_EMOJI[course.subject]} {course.title}</>}
        sub={
          <>
            <Chip tone="ink">{t(`subjects.${course.subject}`)}</Chip>
            <Chip tone="blue">{t('grade.label', { n: course.gradeLevel })}</Chip>
            <Chip tone="ink" icon="user">{course.teacherName}</Chip>
            {course.visibility === 'PREMIUM' && <Chip tone="violet" icon="star">{t('ui.premium')}</Chip>}
          </>
        }
      />
      {course.description && <p className="sheet pre">{course.description}</p>}
      <div className="stack-sm">
        {(course.files ?? []).map((f) => <FileItem key={f.id} file={f} />)}
      </div>
    </>
  );
}
