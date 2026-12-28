import { useTranslation } from 'react-i18next';
import { Link } from 'react-router-dom';
import { Empty } from '../components/ui';

export default function NotFound() {
  const { t } = useTranslation();
  return (
    <div className="splash">
      <Empty emoji="🧭">
        <strong>{t('notFound.title')}</strong>
        <br />
        <Link className="btn btn-primary" style={{ marginBlockStart: '1rem' }} to="/">{t('notFound.back')}</Link>
      </Empty>
    </div>
  );
}
