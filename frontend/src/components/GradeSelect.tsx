import { useTranslation } from 'react-i18next';

interface Props {
  value: number | null;
  onChange: (n: number) => void;
  required?: boolean;
}

export function GradeSelect({ value, onChange, required }: Props) {
  const { t } = useTranslation();
  return (
    <select value={value ?? ''} required={required} onChange={(e) => onChange(Number(e.target.value))}>
      <option value="" disabled>{t('grade.choose')}</option>
      {[1, 2, 3, 4, 5, 6].map((n) => (
        <option key={n} value={n}>{t('grade.label', { n })}</option>
      ))}
    </select>
  );
}
