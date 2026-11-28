import 'package:dio/dio.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/app/localization/app_localizations.dart';
import 'package:avtoline_mobile/src/core/errors/app_failure.dart';
import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/features/listings/presentation/listing_submit_failure_text.dart';

/// FLOW §9 #19 (fixed 2026-11-28): sending a listing named no reason — every failure
/// read "check your data and internet connection". Now each server code gets web's words.
void main() {
  late AppLocalizations az;
  late AppLocalizations en;

  setUpAll(() async {
    az = await AppLocalizations.delegate.load(const Locale('az'));
    en = await AppLocalizations.delegate.load(const Locale('en'));
  });

  AppFailure refused(int status, String code) {
    final options = RequestOptions(path: '/api/mobile/v1/cars');
    return const FailureMapper().from(DioException(
      requestOptions: options,
      type: DioExceptionType.badResponse,
      response: Response(requestOptions: options, statusCode: status, data: {'status': status, 'code': code}),
    ));
  }

  test('each server refusal of a listing names its reason, as on web', () {
    final expected = {
      (429, 'listing.create_rate_limit'): 'Elan yaratma limitinə çatdınız (saatlıq və ya gündəlik). Bir az sonra yenidən cəhd edin.',
      (429, 'listing.pending_limit'): 'Gözləmədə olan elan limitinə çatdınız. Mövcud elanlar yoxlanılana qədər gözləyin.',
      (409, 'listing.duplicate'): 'Bu avtomobil üçün oxşar elan artıq mövcuddur.',
      (403, 'auth.account_disabled'): 'Hesabınız deaktiv edilib — elan yerləşdirmək olmur.',
      (403, 'dealer.disabled'): 'Bu salonun hesabı admin tərəfindən bloklanıb — salon adından əməliyyat etmək olmur.',
      (403, 'dealer.permission_denied'): 'Bu əməliyyat sizin rolunuz üçün deyil — salonun sahibi və ya menecerindən xahiş edin.',
      (400, 'listing.order_not_authorized'): 'Bu marka üçün sifarişlə elan vermək səlahiyyətiniz yoxdur.',
      (400, 'listing.order_disabled'): 'Sifarişlə elanlar hazırda aktiv deyil.',
      (400, 'listing.order_min_photos'): 'Sifarişlə elan üçün ən azı 7 şəkil lazımdır.',
      (400, 'listing.new_condition_conflict'): '0 km olan yeni avtomobil qəzalı, rənglənmiş və ya hissə üçün ola bilməz.',
      (400, 'validation.name_profane'): 'Adda təhqiredici və ya uyğunsuz söz ola bilməz.',
      (403, 'listing.not_owned'): 'Bu elan sizə aid deyil.',
      (403, 'media.not_authorized'): 'Şəkillərdən biri bu elana əlavə edilə bilmir. Şəkilləri silib yenidən yükləyin.',
      (400, 'validation.failed'): 'Bəzi məlumatlar server tərəfindən qəbul edilmədi. Sahələri yoxlayıb yenidən cəhd edin.',
      (401, 'auth.unauthorized'): 'Sessiyanın vaxtı bitib. Yenidən daxil olub elanı göndərin.',
    };
    for (final MapEntry(key: (status, code), value: text) in expected.entries) {
      expect(listingSubmitFailureText(az, refused(status, code)), text, reason: code);
    }
  });

  test('no connection is named as such', () {
    expect(listingSubmitFailureText(az, const NetworkFailure()),
        'İnternet bağlantısı yoxdur. Bağlantını yoxlayıb yenidən cəhd edin.');
  });

  test('an unknown code or no failure keeps the general line', () {
    const general = 'Elan göndərilmədi. Məlumatları və internet bağlantısını yoxlayıb yenidən cəhd edin.';
    expect(listingSubmitFailureText(az, refused(500, 'internal.error')), general);
    expect(listingSubmitFailureText(az, const UnexpectedFailure()), general);
    expect(listingSubmitFailureText(az, null), general);
  });

  test('the other languages have their own words', () {
    expect(listingSubmitFailureText(en, refused(429, 'listing.create_rate_limit')),
        'You have reached the listing create limit (hourly or daily). Please try again later.');
  });
}
