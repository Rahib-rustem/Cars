import { describe, expect, it } from 'vitest';
import { getT, localizeModerationReason } from '@cars/shared/i18n';

describe('localizeModerationReason', () => {
  it('translates canonical AI moderation reasons into the active locale', () => {
    const reason = 'Şəkil və ya video elanda göstərilən marka/modellə uyğun gəlmir.';

    expect(localizeModerationReason(reason, getT('az'))).toBe(
      'Şəkil və ya video elanda göstərilən marka və modellə uyğun gəlmir.',
    );
    expect(localizeModerationReason(reason, getT('en'))).toBe(
      'The photo or video does not match the make and model stated in the listing.',
    );
    expect(localizeModerationReason(reason, getT('ru'))).toBe(
      'Фото или видео не соответствует марке и модели, указанным в объявлении.',
    );
  });

  it('keeps an administrator\'s free-form rejection message unchanged', () => {
    const reason = 'Şəkillər qaranlıqdır, daha aydın fotolar əlavə edin.';

    expect(localizeModerationReason(reason, getT('en'))).toBe(reason);
  });
});
