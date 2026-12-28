import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { api, ClassroomSummary, Course, LiveSession } from '../api/client';
import { useAuth } from '../auth/AuthContext';
import { ClassList } from '../components/ClassList';
import { Icon } from '../components/Icon';
import { JoinForm } from '../components/JoinForm';
import { Chip, Empty, Notice, SectionTitle } from '../components/ui';
import { fmtDateTime } from '../format';
import { SUBJECT_EMOJI } from '../subjects';

export default function StudentHome() {
  const { t } = useTranslation();
  const { user } = useAuth();
  const [classes, setClasses] = useState<ClassroomSummary[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [live, setLive] = useState<LiveSession[]>([]);
  const [loaded, setLoaded] = useState(false);
  const [subject, setSubject] = useState('');

  const load = useCallback(() => {
    Promise.all([
      api<ClassroomSummary[]>('/student/classrooms').then(setClasses).catch(() => setClasses([])),
      api<Course[]>('/student/courses').then(setCourses).catch(() => setCourses([])),
      api<LiveSession[]>('/student/live').then(setLive).catch(() => setLive([])),
    ]).finally(() => setLoaded(true));
  }, []);
  useEffect(load, [load]);

  const leave = async (id: string) => {
    await api(`/student/classrooms/${id}`, { method: 'DELETE' }).catch(() => undefined);
    load();
  };

  const firstName = (user?.fullName ?? '').split(' ')[0];
  const liveNow = live.filter((l) => l.status === 'LIVE');
  const upcoming = live.filter((l) => l.status !== 'LIVE');
  const subjects = [...new Set(courses.map((c) => c.subject))];
  const shown = courses.filter((c) => !subject || c.subject === subject);

  return (
    <>
      <section className="hero">
        <div>
          <h1>{t('ui.helloStudent', { name: firstName })}</h1>
          <p className="hero-sub">{t('ui.subStudent')}</p>
        </div>
        {user?.gradeLevel != null && (
          <div className="hero-chips"><Chip icon="star">{t('grade.label', { n: user.gradeLevel })}</Chip></div>
        )}
      </section>

      {liveNow.map((l) => (
        <section key={l.id} className="live-banner">
          <div>
            <h3><span className="live-dot" style={{ display: 'inline-block', marginInlineEnd: '.5rem', color: 'var(--red)' }} />{t('ui.liveNowTitle')}</h3>
            <p><strong>{l.title}</strong> <span className="muted">— {l.teacherName}</span></p>
          </div>
          <Link className="btn btn-primary btn-lg" style={{ '--role': 'var(--red)', '--role-ink': '#fff' } as React.CSSProperties} to={`/student/live/${l.id}`}>
            <Icon name="play" size={18} />
            {t('live.join')}
          </Link>
        </section>
      ))}

      <div className="cols">
        <div className="stack">
          <section>
            <SectionTitle icon="book" tone="sun">{t('courses.available')}</SectionTitle>
            {subjects.length > 1 && (
              <div className="filters" role="group" aria-label={t('courses.subject')}>
                <button className={`filter ${subject === '' ? 'on' : ''}`} onClick={() => setSubject('')}>{t('ui.all')}</button>
                {subjects.map((sb) => (
                  <button key={sb} className={`filter ${subject === sb ? 'on' : ''}`} onClick={() => setSubject(sb)}>
                    {SUBJECT_EMOJI[sb]} {t(`subjects.${sb}`)}
                  </button>
                ))}
              </div>
            )}
            {loaded && courses.length === 0 ? (
              <Empty emoji="📚">{t('courses.noneStudent')}</Empty>
            ) : (
              <div className="grid">
                {shown.map((c) => (
                  <article key={c.id} className={`tile subj-${c.subject}`}>
                    <div className="tile-top">
                      <span className="tile-emoji" aria-hidden="true">{SUBJECT_EMOJI[c.subject]}</span>
                      {c.visibility === 'PREMIUM' && <Chip tone="violet" icon="star">{t('ui.premium')}</Chip>}
                    </div>
                    <div className="tile-body">
                      <h3><Link to={`/student/courses/${c.id}`}>{c.title}</Link></h3>
                      <p className="tile-by">{t('courses.by')}: {c.teacherName}</p>
                      <div className="tile-chips">
                        <Chip tone="ink">{t(`subjects.${c.subject}`)}</Chip>
                        <Chip tone="ink" icon="file">{c.fileCount}</Chip>
                      </div>
                    </div>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section>
            <SectionTitle icon="video" tone="red">{t('live.available')}</SectionTitle>
            {upcoming.length === 0 && liveNow.length === 0 ? (
              <Empty emoji="🎥">{t('live.noneStudent')}</Empty>
            ) : (
              <ul className="list">
                {[...liveNow, ...upcoming].map((l) => (
                  <li key={l.id} className="item">
                    <div className="item-main">
                      <span className="file-ico" aria-hidden="true">{l.status === 'LIVE' ? '🔴' : '🗓️'}</span>
                      <div>
                        <Link className="item-title" to={`/student/live/${l.id}`}>{l.title}</Link>
                        <div className="item-meta">
                          {l.status === 'LIVE' && <span className="chip chip-live"><span className="live-dot" />{t('live.now')}</span>}
                          {l.visibility === 'PREMIUM' && <Chip tone="violet" icon="star">{t('ui.premium')}</Chip>}
                          <Chip tone="ink" icon="user">{l.teacherName}</Chip>
                          <Chip tone="ink" icon="calendar">{l.scheduledAt ? fmtDateTime(l.scheduledAt) : t('live.noDate')}</Chip>
                        </div>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        <aside className="stack">
          <section className="sheet">
            <h2>{t('classes.join')}</h2>
            {user?.gradeLevel == null ? (
              <Notice kind="info">{t('classes.setGrade')}</Notice>
            ) : (
              <>
                <p className="muted">{t('ui.joinHint')}</p>
                <JoinForm path="/student/classrooms/join" onJoined={load} />
              </>
            )}
          </section>
          <section>
            <SectionTitle icon="users" tone="jade">{t('classes.mine')}</SectionTitle>
            <ClassList items={classes} onLeave={leave} />
          </section>
        </aside>
      </div>
    </>
  );
}
