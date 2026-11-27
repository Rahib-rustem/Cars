/** Backend error codes → i18n keys under `error.*` */
export const ERROR_I18N_KEYS = {
  'auth.invalid_credentials': 'error.auth.invalid_credentials',
  'auth.account_disabled': 'error.auth.account_disabled',
  'auth.unauthorized': 'error.auth.unauthorized',
  'auth.forbidden': 'error.auth.forbidden',
  'auth.csrf_invalid': 'error.auth.csrf_invalid',
  'auth.email_in_use': 'error.auth.email_in_use',
  'auth.reset_token_invalid': 'error.auth.reset_token_invalid',
  'auth.reset_token_expired': 'error.auth.reset_token_expired',
  'auth.password_login_admin_only': 'error.auth.password_login_admin_only',
  'analytics.range_invalid': 'error.analytics.range_invalid',
  'import.file_empty': 'error.import.file_empty',
  'import.file_type': 'error.import.file_type',
  'import.file_unreadable': 'error.import.file_unreadable',
  'import.file_too_large': 'error.import.file_too_large',
  'import.header_missing': 'error.import.header_missing',
  'import.too_many_rows': 'error.import.too_many_rows',
  'import.preview_not_found': 'error.import.preview_not_found',
  'import.preview_expired': 'error.import.preview_expired',
  'import.preview_in_progress': 'error.import.preview_in_progress',
  'import.rate_limit': 'error.import.rate_limit',
  'listing.bulk_too_many': 'error.listing.bulk_too_many',
  'listing.bulk_not_applicable': 'error.listing.bulk_not_applicable',
  'listing.bulk_price_invalid': 'error.listing.bulk_price_invalid',
  'reply_template.limit_reached': 'error.reply_template.limit_reached',
  'reply_template.not_found': 'error.reply_template.not_found',
  'dealer.permission_denied': 'error.dealer.permission_denied',
  'dealer.disabled': 'error.dealer.disabled',
  'team.limit_reached': 'error.team.limit_reached',
  'team.already_member': 'error.team.already_member',
  'team.already_in_other_salon': 'error.team.already_in_other_salon',
  'team.invitation_not_found': 'error.team.invitation_not_found',
  'team.invitation_rate_limit': 'error.team.invitation_rate_limit',
  'team.member_not_found': 'error.team.member_not_found',
  'team.cannot_invite_self': 'error.team.cannot_invite_self',
  'notification.preference_not_configurable': 'error.notification.preference_not_configurable',
  'auth.otp_invalid': 'error.auth.otp_invalid',
  'auth.otp_expired': 'error.auth.otp_expired',
  'auth.otp_limit_exceeded': 'error.auth.otp_limit_exceeded',
  'auth.otp_rate_limit': 'error.auth.otp_rate_limit',
  'auth.admin_register_forbidden': 'error.auth.admin_register_forbidden',
  'auth.admin_bootstrap_closed': 'error.auth.admin_bootstrap_closed',
  'auth.admin_bootstrap_secret_invalid': 'error.auth.admin_bootstrap_secret_invalid',
  'auth.user_not_found': 'error.auth.user_not_found',
  'auth.refresh_invalid': 'error.auth.refresh_invalid',
  'auth.refresh_expired': 'error.auth.refresh_expired',
  'auth.refresh_reused': 'error.auth.refresh_reused',
  'account.delete_blocked_listings': 'error.account.delete_blocked',
  'account.delete_blocked': 'error.account.delete_blocked',
  'car.not_found': 'error.car.not_found',
  'dealer.not_found': 'error.dealer.not_found',
  'user.not_found': 'error.user.not_found',
  'inquiry.not_found': 'error.inquiry.not_found',
  'inquiry.awaiting_reply': 'error.inquiry.awaiting_reply',
  'inquiry.own_listing': 'error.inquiry.own_listing',
  'favorite.not_found': 'error.favorite.not_found',
  'favorite.limit_reached': 'error.favorite.limit_reached',
  'listing_report.not_found': 'error.listing_report.not_found',
  'listing_report.already_reported': 'error.listing_report.already_reported',
  'listing_report.message_required': 'error.listing_report.message_required',
  'media.not_found': 'error.media.not_found',
  'role.not_found': 'error.role.not_found',
  'admin_user.not_found': 'error.admin_user.not_found',
  'verification.not_found': 'error.verification.not_found',
  'resource.not_found': 'error.resource.not_found',
  'validation.failed': 'error.validation.failed',
  'validation.required': 'error.validation.required',
  'validation.email': 'error.validation.email',
  'validation.password_min': 'error.validation.password_min',
  'validation.phone': 'error.validation.phone',
  'validation.name_profane': 'error.validation.name_profane',
  'validation.photos_required': 'error.validation.photos_required',
  'validation.min': 'error.validation.min',
  'validation.max': 'error.validation.max',
  'validation.size_max': 'error.validation.size_max',
  'validation.positive': 'error.validation.positive',
  'validation.pattern': 'error.validation.pattern',
  'request.body_invalid': 'error.request.body_invalid',
  'dealer.id_required': 'error.dealer.id_required',
  'dealer.company_name_required': 'error.dealer.company_name_required',
  'listing.not_owned': 'error.listing.not_owned',
  'listing.order_requires_salon': 'error.listing.order_requires_salon',
  'listing.order_not_authorized': 'error.listing.order_not_authorized',
  'listing.order_disabled': 'error.listing.order_disabled',
  'listing.order_min_photos': 'error.listing.order_min_photos',
  'listing.customs_required': 'error.listing.customs_required',
  'listing.new_condition_conflict': 'error.listing.new_condition_conflict',
  'listing.create_rate_limit': 'error.listing.create_rate_limit',
  'listing.pending_limit': 'error.listing.pending_limit',
  'listing.duplicate': 'error.listing.duplicate',
  'listing.bump_not_eligible': 'error.listing.bump_not_eligible',
  'customs.calculator_rate_limit': 'error.customs.calculator_rate_limit',
  'customs.calculator_disabled': 'error.customs.calculator_disabled',
  'customs.calculator_unavailable': 'error.customs.calculator_unavailable',
  'media.unsupported_type': 'error.media.unsupported_type',
  'media.decode_failed': 'error.media.decode_failed',
  'media.storage_read_failed': 'error.media.storage_read_failed',
  'media.probe_failed': 'error.media.probe_failed',
  'media.video_too_large': 'error.media.video_too_large',
  'media.image_too_large': 'error.media.image_too_large',
  'media.cover_dimensions': 'error.media.cover_dimensions',
  'media.cover_ratio': 'error.media.cover_ratio',
  'media.image_dimensions': 'error.media.image_dimensions',
  'media.image_blurry': 'error.media.image_blurry',
  'media.image_framed': 'error.media.image_framed',
  'media.image_screenshot': 'error.media.image_screenshot',
  'media.video_duration': 'error.media.video_duration',
  'media.video_trim_required': 'error.media.video_trim_required',
  'media.video_trim_invalid': 'error.media.video_trim_invalid',
  'media.document_too_large': 'error.media.document_too_large',
  'media.not_authorized': 'error.media.not_authorized',
  'media.path_forbidden': 'error.media.path_forbidden',
  'media.path_invalid': 'error.media.path_invalid',
  'media.presign_rate_limit': 'error.media.presign_rate_limit',
  'admin.manage_via_admin_users': 'error.admin.manage_via_admin_users',
  'admin.cannot_assign_admin_role': 'error.admin.cannot_assign_admin_role',
  'admin.already_exists': 'error.admin.already_exists',
  'admin.super_admin_not_seeded': 'error.admin.super_admin_not_seeded',
  'role.name_exists': 'error.role.name_exists',
  'role.cannot_rename_super': 'error.role.cannot_rename_super',
  'role.cannot_modify_super': 'error.role.cannot_modify_super',
  'role.cannot_delete_super': 'error.role.cannot_delete_super',
  'role.cannot_delete_assigned': 'error.role.cannot_delete_assigned',
  'role.reassign_same': 'error.role.reassign_same',
  'role.reassign_not_found': 'error.role.reassign_not_found',
  'role.cannot_assign_super': 'error.role.cannot_assign_super',
  'role.cannot_reassign_super': 'error.role.cannot_reassign_super',
  'staff.cannot_change_super': 'error.staff.cannot_change_super',
  'staff.cannot_disable_super': 'error.staff.cannot_disable_super',
  'staff.cannot_delete_super': 'error.staff.cannot_delete_super',
  'permission.unknown': 'error.permission.unknown',
  'verification.not_pending': 'error.verification.not_pending',
  'business_application.not_pending': 'error.business_application.not_pending',
  'business_application.not_found': 'error.business_application.not_found',
  'business_application.makes_required': 'error.business_application.makes_required',
  'auth.phone_in_use': 'error.auth.phone_in_use',
  'dealer.already_verified': 'error.dealer.already_verified',
  'dealer.already_has_business_type': 'error.dealer.already_has_business_type',
  'dealer.verification_pending': 'error.dealer.verification_pending',
  'salon.not_ready': 'error.salon.not_ready',
  'salon.not_active': 'error.salon.not_active',
  'salon.already_active': 'error.salon.already_active',
  'salon.pending_review': 'error.salon.pending_review',
  'salon.profile_pending': 'error.salon.profile_pending',
  'salon.no_pending': 'error.salon.no_pending',
  'salon.address_required': 'error.salon.address_required',
  'salon.city_required': 'error.salon.city_required',
  'salon.phone_required': 'error.salon.phone_required',
  'salon.whatsapp_required': 'error.salon.whatsapp_required',
  'salon.hours_required': 'error.salon.hours_required',
  'salon.company_required': 'error.salon.company_required',
  'salon.logo_required': 'error.salon.logo_required',
  'salon.cover_required': 'error.salon.cover_required',
  'salon.description_required': 'error.salon.description_required',
  'data.integrity_violation': 'error.data.integrity_violation',
  'service.sms_unavailable': 'error.service.sms_unavailable',
  'service.email_unavailable': 'error.service.email_unavailable',
  'service.backend_unavailable': 'error.service.backend_unavailable',
  'error.internal': 'error.internal',
} as const;

export type ApiErrorCode = keyof typeof ERROR_I18N_KEYS;

export interface ApiErrorBody {
  status?: number;
  code?: string;
  message?: string;
  params?: Record<string, string | number>;
  errors?: Record<string, string>;
  timestamp?: string;
}

/** Accepts app `t` functions with a narrower key union than plain `string`. */
export type TranslateFn = (
  key: string,
  replacements?: Record<string, string>,
) => string;

const LEGACY_MESSAGE_KEYS: Record<string, string> = {
  'Email already in use': 'auth.error.duplicate',
  'Invalid credentials': 'auth.error.invalid.credentials',
  'Role name already exists': 'admin.roles.duplicate',
  'Cannot assign Super Admin role': 'admin.staff.cannotAssignSuperAdmin',
  'Cannot delete Super Admin': 'admin.staff.cannotDeleteSuperAdmin',
  'Admin user not found': 'admin.staff.notFound',
  'Role not found': 'admin.roles.notFound',
  'roles.manage required': 'admin.roles.accessDenied',
  'admin_users.manage required': 'admin.staff.accessDenied',
};

function stringifyParams(params?: Record<string, string | number>): Record<string, string> | undefined {
  if (!params) return undefined;
  return Object.fromEntries(
    Object.entries(params).map(([key, value]) => [key, String(value)]),
  );
}

function translateCode(
  code: string,
  params: Record<string, string | number> | undefined,
  t: TranslateFn,
): string | null {
  const i18nKey = ERROR_I18N_KEYS[code as ApiErrorCode] ?? `error.${code}`;
  const translated = t(i18nKey, stringifyParams(params));
  if (translated !== i18nKey) return translated;
  return null;
}

export function mapApiErrorBody(
  body: ApiErrorBody | null | undefined,
  fallback: string,
  t: TranslateFn,
): string {
  if (!body) return fallback;

  if (body.errors && Object.keys(body.errors).length > 0) {
    const [, fieldCode] = Object.entries(body.errors)[0];
    const fieldMessage = translateCode(fieldCode, undefined, t);
    if (fieldMessage) return fieldMessage;
  }

  if (body.code) {
    const fromCode = translateCode(body.code, body.params, t);
    if (fromCode) return fromCode;
  }

  if (body.message) {
    const assignedMatch = body.message.match(
      /Cannot delete role because it is assigned to (\d+) admin user\(s\)(?:: (.+))?$/,
    );
    if (assignedMatch) {
      const users = assignedMatch[2] ? ` (${assignedMatch[2]})` : '';
      return t('admin.roles.cannotDeleteAssigned', {
        count: assignedMatch[1],
        users,
      });
    }

    const legacyKey = LEGACY_MESSAGE_KEYS[body.message];
    if (legacyKey) {
      const translated = t(legacyKey);
      if (translated !== legacyKey) return translated;
    }
  }

  // Never surface raw API/exception text to the user — codes map to i18n; unknown → fallback.
  // Still log the real code/message so an unmapped error is visible somewhere, not just "Xəta baş verdi".
  console.error('[mapApiErrorBody] unmapped error, showing fallback message:', {
    code: body.code,
    message: body.message,
  });
  return fallback;
}

export function extractApiErrorBody(error: unknown): ApiErrorBody | null {
  if (!error || typeof error !== 'object') return null;

  if ('data' in error && error.data && typeof error.data === 'object') {
    return error.data as ApiErrorBody;
  }

  if ('response' in error) {
    const response = (error as { response?: { data?: unknown } }).response;
    if (response?.data && typeof response.data === 'object') {
      return response.data as ApiErrorBody;
    }
  }

  return null;
}

export function getApiErrorMessage<TKey extends string = string>(
  error: unknown,
  fallback: string,
  t: (key: TKey, replacements?: Record<string, string>) => string,
): string {
  const translate: TranslateFn = (key, params) => t(key as TKey, params);
  return mapApiErrorBody(extractApiErrorBody(error), fallback, translate);
}

export function mapValidationErrors<TKey extends string = string>(
  body: ApiErrorBody | null | undefined,
  t: (key: TKey, replacements?: Record<string, string>) => string,
): Record<string, string> {
  const translate: TranslateFn = (key, params) => t(key as TKey, params);
  if (!body?.errors) return {};
  return Object.fromEntries(
    Object.entries(body.errors).map(([field, code]) => [
      field,
      translateCode(code, undefined, translate) ?? translate('error.validation.failed'),
    ]),
  );
}

/** Axios-shaped network/timeout failure — no response ever came back, so there's nothing for
 * extractApiErrorBody to read (unlike isBackendUnavailableError, which is for the RTK-Query
 * error shape used in the admin app). A real report traced to exactly this: a slow multi-image
 * publish request hit the client-side timeout, and the generic fallback gave no hint that it
 * was a connectivity issue rather than a real server rejection. */
export function isNetworkOrTimeoutError(error: unknown): boolean {
  if (!error || typeof error !== 'object') return false;
  const err = error as { code?: string; message?: string; response?: unknown };
  if (err.code === 'ECONNABORTED' || err.code === 'ERR_NETWORK') return true;
  return !err.response && typeof err.message === 'string' && /network|timeout/i.test(err.message);
}

export function isBackendUnavailableError(error: unknown): boolean {
  if (!error || typeof error !== 'object' || !('status' in error)) {
    return false;
  }
  const { status, data } = error as { status?: number | string; data?: unknown };
  if (status === 'FETCH_ERROR' || status === 'PARSING_ERROR') {
    return true;
  }
  if (status === 502 || status === 503 || status === 504) {
    return true;
  }
  return status === 500 && (data === undefined || data === null || data === '');
}
