import { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { Icon, IconName } from './Icon';

type Tone = 'blue' | 'sun' | 'red' | 'jade' | 'violet' | 'pink' | 'ink';

export function PageHead({
  title,
  sub,
  back,
  actions,
}: {
  title: ReactNode;
  sub?: ReactNode;
  back?: { to: string; label: string };
  actions?: ReactNode;
}) {
  return (
    <header className="page-head">
      {back && (
        <Link className="back" to={back.to}>
          <Icon name="chevron" size={18} className="flip" />
          {back.label}
        </Link>
      )}
      <div className="page-head-row">
        <div>
          <h1>{title}</h1>
          {sub && <div className="page-sub">{sub}</div>}
        </div>
        {actions && <div className="page-actions">{actions}</div>}
      </div>
    </header>
  );
}

export function SectionTitle({ icon, children, tone = 'blue' }: { icon: IconName; children: ReactNode; tone?: Tone }) {
  return (
    <h2 className="sec-title">
      <span className={`sec-ico tone-${tone}`}><Icon name={icon} size={18} /></span>
      {children}
    </h2>
  );
}

export function Empty({ emoji, children }: { emoji: string; children: ReactNode }) {
  return (
    <div className="empty">
      <span className="empty-emoji" aria-hidden="true">{emoji}</span>
      <p>{children}</p>
    </div>
  );
}

export function Chip({ tone = 'blue', icon, children }: { tone?: Tone; icon?: IconName; children: ReactNode }) {
  return (
    <span className={`chip tone-${tone}`}>
      {icon && <Icon name={icon} size={14} />}
      {children}
    </span>
  );
}

export function Field({ label, children }: { label: ReactNode; children: ReactNode }) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
    </label>
  );
}

export function Notice({ kind, children }: { kind: 'err' | 'ok' | 'info'; children: ReactNode }) {
  return (
    <div className={`notice ${kind}`} role={kind === 'err' ? 'alert' : 'status'}>
      <Icon name={kind === 'err' ? 'alert' : kind === 'ok' ? 'check' : 'info'} size={18} />
      <span>{children}</span>
    </div>
  );
}

const AVATAR_TONES: Tone[] = ['blue', 'sun', 'jade', 'violet', 'pink', 'red'];

export function Avatar({ name, size = 40 }: { name: string; size?: number }) {
  const hash = [...name].reduce((a, c) => a + c.charCodeAt(0), 0);
  const initials = name.trim().split(/\s+/).slice(0, 2).map((w) => [...w][0]).join('');
  return (
    <span className={`avatar tone-${AVATAR_TONES[hash % AVATAR_TONES.length]}`} style={{ width: size, height: size, fontSize: size * 0.42 }} aria-hidden="true">
      {initials}
    </span>
  );
}
