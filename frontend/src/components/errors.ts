import { TFunction } from 'i18next';
import { ApiError } from '../api/client';

export function errorMessage(e: unknown, t: TFunction): string {
  const code = e instanceof ApiError ? e.code : 'UNKNOWN';
  const key = `errors.${code}`;
  return t(key, { defaultValue: t('errors.UNKNOWN') });
}
