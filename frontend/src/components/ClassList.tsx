import { useTranslation } from 'react-i18next';
import { ClassroomSummary } from '../api/client';
import { Avatar, Chip } from './ui';

export function ClassList({ items, onLeave }: { items: ClassroomSummary[]; onLeave: (id: string) => void }) {
  const { t } = useTranslation();
  if (items.length === 0) return <p className="muted">{t('classes.noneStudent')}</p>;
  return (
    <ul className="list">
      {items.map((c) => (
        <li key={c.id} className="item">
          <div className="item-main">
            <Avatar name={c.teacherName ?? c.name} size={38} />
            <div>
              <div className="item-title">{c.name}</div>
              <div className="item-meta">
                <Chip tone="ink">{t('classes.teacher')}: {c.teacherName}</Chip>
                <Chip tone="blue">{t('grade.label', { n: c.gradeLevel })}</Chip>
              </div>
            </div>
          </div>
          <button className="btn btn-sm btn-ghost" onClick={() => onLeave(c.id)}>{t('classes.leave')}</button>
        </li>
      ))}
    </ul>
  );
}
