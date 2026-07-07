/**
 * Admin translation utility.
 * The admin panel is a single-language internal tool (Azerbaijani).
 * Import and use `t` directly — no context needed.
 *
 * @example
 *   import { t } from '@/shared/utils/t';
 *   <Button>{t('action.approve')}</Button>
 */
import { getT } from '@cars/shared/i18n';

export const t = getT('az');
