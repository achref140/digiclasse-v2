import { useCallback, useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useNavigate, useParams } from 'react-router-dom';
import { api, JoinConfig, LiveSession } from '../api/client';
import { errorMessage } from '../components/errors';
import { Icon } from '../components/Icon';
import { LiveRoom } from '../components/LiveRoom';
import { Chip, Empty, Notice, PageHead } from '../components/ui';
import { fmtDateTime } from '../format';

export default function StudentLive() {
  const { t } = useTranslation();
  const { id } = useParams();
  const navigate = useNavigate();
  const [s, setS] = useState<LiveSession | null>(null);
  const [room, setRoom] = useState<JoinConfig | null>(null);
  const [error, setError] = useState('');

  const refresh = useCallback(() => {
    api<LiveSession>(`/student/live/${id}`)
      .then(setS)
      .catch(() => navigate('/student', { replace: true }));
  }, [id, navigate]);
  useEffect(refresh, [refresh]);

  // Tant que la séance n'a pas commencé, on revérifie toutes les 10 secondes.
  useEffect(() => {
    if (!s || s.status === 'ENDED' || room) return;
    const timer = setInterval(refresh, 10000);
    return () => clearInterval(timer);
  }, [s, room, refresh]);

  const join = async () => {
    setError('');
    try {
      setRoom(await api<JoinConfig>(`/student/live/${id}/join`, { method: 'POST' }));
    } catch (e) {
      setError(errorMessage(e, t));
      refresh();
    }
  };

  const leave = useCallback(() => {
    setRoom(null);
    refresh();
  }, [refresh]);

  if (!s) return <p className="muted">{t('common.loading')}</p>;

  return (
    <>
      <PageHead
        back={{ to: '/student', label: t('common.back') }}
        title={s.title}
        sub={
          <>
            {s.status === 'LIVE' && <span className="chip chip-live"><span className="live-dot" />{t('live.now')}</span>}
            <Chip tone="ink" icon="user">{s.teacherName}</Chip>
            <Chip tone="blue">{t('grade.label', { n: s.gradeLevel })}</Chip>
            <Chip tone="ink" icon="calendar">{s.scheduledAt ? fmtDateTime(s.scheduledAt) : t('live.noDate')}</Chip>
          </>
        }
        actions={
          s.status === 'LIVE' && !room ? (
            <button className="btn btn-primary btn-lg" onClick={join}>
              <Icon name="play" size={18} />
              {t('live.join')}
            </button>
          ) : undefined
        }
      />
      {s.description && <p className="sheet pre">{s.description}</p>}
      {s.status === 'SCHEDULED' && <Empty emoji="⏳">{t('live.waiting')}</Empty>}
      {s.status === 'ENDED' && <Empty emoji="✅">{t('live.ended')}</Empty>}
      {error && <Notice kind="err">{error}</Notice>}
      {room && (
        <>
          <LiveRoom config={room} onClose={leave} />
          <div><button className="btn" onClick={leave}>{t('live.leave')}</button></div>
        </>
      )}
    </>
  );
}
