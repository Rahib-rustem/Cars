// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for Russian (`ru`).
class AppLocalizationsRu extends AppLocalizations {
  AppLocalizationsRu([String locale = 'ru']) : super(locale);

  @override
  String get appTitle => 'Avtoline';

  @override
  String get homeHeadline => 'Мир автомобилей в одном месте';

  @override
  String get homeDescription =>
      'Находите автомобильные объявления с удобством.';

  @override
  String get browseListings => 'Смотреть объявления';

  @override
  String get catalogTitle => 'Автомобили';

  @override
  String get catalogFilter => 'Фильтр';

  @override
  String get catalogEmptyTitle => 'Подходящих объявлений нет';

  @override
  String get catalogEmptyDescription => 'Измените фильтры и попробуйте снова.';

  @override
  String get catalogErrorTitle => 'Не удалось загрузить объявления';

  @override
  String get catalogOfflineTitle => 'Нет подключения к интернету';

  @override
  String get catalogRetry => 'Повторить';

  @override
  String get catalogLoadMore => 'Показать ещё';

  @override
  String get catalogPartialError =>
      'Новые объявления не загрузились. Показываем текущие результаты.';

  @override
  String get catalogMake => 'Марка';

  @override
  String get catalogModel => 'Модель';

  @override
  String get catalogMinYear => 'Минимальный год';

  @override
  String get catalogMaxPrice => 'Максимальная цена';

  @override
  String get catalogApplyFilter => 'Применить';

  @override
  String get catalogClearFilter => 'Очистить';

  @override
  String get catalogPriceOnRequest => 'Цена по запросу';

  @override
  String catalogMileage(String value) {
    return '$value км';
  }

  @override
  String get detailTitle => 'Детали объявления';

  @override
  String get detailDescription => 'Описание';

  @override
  String get detailSpecifications => 'Характеристики';

  @override
  String get detailSeller => 'Продавец';

  @override
  String get detailVerifiedDealer => 'Проверенный дилер';

  @override
  String get detailYear => 'Год выпуска';

  @override
  String get detailMileage => 'Пробег';

  @override
  String get detailFuel => 'Топливо';

  @override
  String get detailTransmission => 'Коробка передач';

  @override
  String get detailBodyType => 'Тип кузова';

  @override
  String get detailEngine => 'Двигатель';

  @override
  String get detailHorsepower => 'Мощность';

  @override
  String get detailColor => 'Цвет';

  @override
  String get detailLocation => 'Местоположение';

  @override
  String get detailNoDescription => 'Описание не добавлено';

  @override
  String get detailRevealPhone => 'Показать телефон';

  @override
  String detailCallPhone(String phone) {
    return 'Позвонить по номеру $phone';
  }

  @override
  String get detailPhoneError => 'Не удалось показать номер телефона.';

  @override
  String get detailPhoneCallError => 'Не удалось открыть экран вызова.';

  @override
  String get detailPhoneRateLimited =>
      'Слишком много запросов. Повторите попытку позже.';

  @override
  String get detailShare => 'Поделиться объявлением';

  @override
  String get detailShareError => 'Не удалось открыть меню «Поделиться».';
}
