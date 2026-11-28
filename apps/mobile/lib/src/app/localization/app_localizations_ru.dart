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
  String get homeBrowseHint => 'Тысячи объявлений об авто';

  @override
  String get searchTitle => 'Поиск';

  @override
  String get searchPlaceholderPrefix => 'например:';

  @override
  String get searchExample1 => 'Mercedes E200';

  @override
  String get searchExample2 => 'Toyota Prius 2015';

  @override
  String get searchExample3 => 'дешёвый Kia Sportage';

  @override
  String get searchExample4 => 'BMW X5 2020';

  @override
  String get searchLoading => 'Идёт поиск...';

  @override
  String get searchEmpty => 'Результаты не найдены';

  @override
  String get searchClear => 'Сбросить';

  @override
  String searchResultCount(int count) {
    return '$count объявлений';
  }

  @override
  String get catalogTitle => 'Автомобили';

  @override
  String get catalogFilter => 'Фильтр';

  @override
  String get catalogFiltersTitle => 'Фильтры';

  @override
  String get catalogFilterReset => 'Сбросить';

  @override
  String get catalogFilterOptionsError =>
      'Не удалось загрузить марки и модели.';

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
  String get catalogAllOtherMakes => 'Все остальные марки';

  @override
  String get catalogAllModels => 'Все модели';

  @override
  String listingModelMatched(String model) {
    return '$model входит в эту группу';
  }

  @override
  String get catalogFilterPriceRange => 'Цена (₼)';

  @override
  String get catalogFilterYearRange => 'Год';

  @override
  String get catalogFilterPriceLabel => 'Цена';

  @override
  String get catalogFilterYearLabel => 'Год выпуска';

  @override
  String get catalogApplyFilter => 'Поиск';

  @override
  String get catalogClearFilter => 'Очистить';

  @override
  String get catalogFilterClearAll => 'Сбросить фильтры';

  @override
  String get catalogFilterSectionMain => 'Основное';

  @override
  String get catalogFilterSectionSpecs => 'Характеристики';

  @override
  String get catalogFilterAnyCity => 'Все города';

  @override
  String get catalogFilterAdvancedMore => 'Расширенный поиск';

  @override
  String get catalogFilterShowCompact => 'Свернуть';

  @override
  String get catalogFilterAvailability => 'Наличие';

  @override
  String get catalogAvailabilityInStock => 'В наличии';

  @override
  String get catalogAvailabilityByOrder => 'На заказ';

  @override
  String get catalogFilterSectionTech => 'Технические параметры';

  @override
  String get catalogFilterSectionHistory => 'Состояние';

  @override
  String get catalogFilterSectionOther => 'Другое';

  @override
  String get catalogConditionAll => 'Все';

  @override
  String get catalogConditionNew => 'Новый';

  @override
  String get catalogConditionUsed => 'С пробегом';

  @override
  String get catalogFuelGasoline => 'Бензин';

  @override
  String get catalogFuelDiesel => 'Дизель';

  @override
  String get catalogFuelElectric => 'Электро';

  @override
  String get catalogFuelHybrid => 'Гибрид';

  @override
  String get catalogFuelPlugInHybrid => 'Подключаемый гибрид';

  @override
  String get catalogFuelLpg => 'Газ (LPG)';

  @override
  String get catalogFuelCng => 'CNG';

  @override
  String get catalogTransmissionManual => 'Механика';

  @override
  String get catalogTransmissionAutomatic => 'Автомат';

  @override
  String get catalogTransmissionCvt => 'Вариатор';

  @override
  String get catalogTransmissionSemiAutomatic => 'Полуавтомат';

  @override
  String get catalogBodySedan => 'Седан';

  @override
  String get catalogBodyHatchback => 'Хэтчбек';

  @override
  String get catalogBodyWagon => 'Универсал';

  @override
  String get catalogBodyCoupe => 'Купе';

  @override
  String get catalogBodyCabrio => 'Кабриолет';

  @override
  String get catalogBodySuv => 'Внедорожник / SUV';

  @override
  String get catalogBodyPickup => 'Пикап';

  @override
  String get catalogBodyMinivan => 'Минивэн';

  @override
  String get catalogBodyMicrobus => 'Микроавтобус';

  @override
  String get catalogBodyVan => 'Фургон';

  @override
  String get catalogFilterMileageRange => 'Пробег (км)';

  @override
  String get catalogFilterEngineRange => 'Объём двигателя (см³)';

  @override
  String get catalogFilterPowerRange => 'Мощность (л.с.)';

  @override
  String get catalogFilterFrom => 'мин';

  @override
  String get catalogFilterTo => 'макс';

  @override
  String get catalogFilterFuelType => 'Тип топлива';

  @override
  String get catalogFilterTransmission => 'Коробка передач';

  @override
  String get catalogFilterDrivetrain => 'Привод';

  @override
  String get catalogFilterColor => 'Цвет';

  @override
  String get catalogFilterDoors => 'Количество дверей';

  @override
  String get catalogFilterSeats => 'Количество мест';

  @override
  String get catalogFilterMarket => 'Рынок';

  @override
  String get catalogFilterBodyType => 'Тип кузова';

  @override
  String get catalogFilterCondition => 'Состояние';

  @override
  String get catalogFilterLocation => 'Город';

  @override
  String get catalogFilterCredit => 'Кредит';

  @override
  String get catalogFilterBarter => 'Бартер';

  @override
  String get catalogFilterNoHit => 'Без ДТП';

  @override
  String get catalogFilterNoPainted => 'Без покраски';

  @override
  String get catalogFilterNoForParts => 'Не на запчасти';

  @override
  String get catalogFilterVinVerified => 'VIN подтверждён';

  @override
  String get catalogFilterSellerType => 'Продавец';

  @override
  String get catalogFilterSellerAll => 'Все';

  @override
  String get catalogFilterSellerDealer => 'Салон';

  @override
  String get catalogFilterSellerPrivate => 'Частные';

  @override
  String get catalogFilterSort => 'Сортировка';

  @override
  String get catalogFilterExtras => 'Оснащение';

  @override
  String get catalogFilterId => 'ID объявления';

  @override
  String get catalogFilterSuggestLoading => 'Поиск…';

  @override
  String get catalogFilterSuggestEmpty => 'Нет результатов';

  @override
  String get catalogFilterPopularMakes => 'Популярные марки';

  @override
  String get catalogBadgeAccidentDamaged => 'Аварийный';

  @override
  String get catalogBadgeAvailableByOrder => 'На заказ';

  @override
  String get catalogBadgeSalon => 'Салон';

  @override
  String get catalogBadgeOfficial => 'Официальный';

  @override
  String get catalogBadgeBarter => 'Возможен бартер';

  @override
  String get catalogBadgeCredit => 'В кредит';

  @override
  String get catalogBadgeVin => 'VIN';

  @override
  String catalogPriceApproxAzn(String price) {
    return '≈ $price';
  }

  @override
  String get catalogYearSuffix => 'г.';

  @override
  String catalogResultsCount(int count) {
    return 'Найдено объявлений: $count';
  }

  @override
  String get catalogPriceOnRequest => 'Цена по запросу';

  @override
  String catalogMileage(String value) {
    return '$value км';
  }

  @override
  String get detailTitle => 'Детали объявления';

  @override
  String detailListingIdShort(int id) {
    return '№ $id';
  }

  @override
  String get detailListingIdCopy => 'Скопировать номер объявления';

  @override
  String get detailListingIdCopied => 'Номер объявления скопирован';

  @override
  String get detailYearSuffix => 'г.';

  @override
  String get detailKmUnit => 'км';

  @override
  String get detailDescription => 'Описание';

  @override
  String get detailSpecifications => 'Характеристики';

  @override
  String get catalogSimilarListings => 'Похожие объявления';

  @override
  String get detailSeller => 'Продавец';

  @override
  String get detailEstimatedPrice => 'Ориентировочная цена';

  @override
  String get detailOfficialOrderNotice =>
      'Нет в наличии. Поставляется под заказ официальным представителем.';

  @override
  String get detailOrderNotice => 'Нет в наличии. Поставляется под заказ.';

  @override
  String get detailCustomsIncluded => 'Таможенная пошлина включена';

  @override
  String get detailCustomsNotIncluded => 'Таможенная пошлина не включена';

  @override
  String get detailSellerPrivateFallback => 'Частное лицо';

  @override
  String get detailVerifiedDealer => 'Проверенный дилер';

  @override
  String get detailOfficialDistributor => 'Официальный представитель';

  @override
  String get dealerCardCta => 'Подробнее';

  @override
  String get dealerProfileTitle => 'Профиль дилера';

  @override
  String get dealerDirectoryTitle => 'Автосалоны';

  @override
  String get dealerDirectorySearchHint => 'Поиск салонов';

  @override
  String get autoServicesTitle => 'Автосалоны';

  @override
  String get autoServicesBannerTitle => 'Откройте автосалон на Avtoline';

  @override
  String get autoServicesBannerDesc =>
      'Бесплатная страница автосалона: весь ваш сток в одном месте, перед тысячами покупателей.';

  @override
  String get autoServicesCreatePage => 'Создать автосалон';

  @override
  String get dealerDirectoryEmptyTitle => 'Салоны не найдены';

  @override
  String get dealerDirectoryErrorTitle => 'Не удалось загрузить салоны';

  @override
  String dealerListingsCount(int count) {
    return '$count объявлений';
  }

  @override
  String dealerActiveListingsCount(int count) {
    return '$count активных объявлений';
  }

  @override
  String get dealerListingsSectionTitle => 'Объявления';

  @override
  String get dealerMakesAll => 'Все';

  @override
  String get dealerListingsLoadError => 'Не удалось загрузить объявления';

  @override
  String get dealerNoListings => 'Нет активных объявлений';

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
  String get detailCondition => 'Состояние';

  @override
  String get detailHasHit => 'Был в ДТП';

  @override
  String get detailAccidentDamaged => 'После ДТП';

  @override
  String get detailPainted => 'Перекрашен';

  @override
  String get detailForParts => 'На запчасти';

  @override
  String get detailDoors => 'Количество дверей';

  @override
  String get detailSeats => 'Количество мест';

  @override
  String get detailDrivetrain => 'Привод';

  @override
  String get detailMarket => 'Рынок';

  @override
  String get detailYes => 'Да';

  @override
  String get detailNo => 'Нет';

  @override
  String get detailExtras => 'Опции';

  @override
  String get detailCreditAvailable => 'Доступен кредит';

  @override
  String get detailBarterPossible => 'Возможен бартер';

  @override
  String get detailVinVerified => 'VIN подтверждён';

  @override
  String get detailForPartsWarning => 'Продаётся на запчасти';

  @override
  String get detailSafetyDepositWarning =>
      'Не вносите задаток до осмотра автомобиля.';

  @override
  String get detailSoldBanner => 'Это объявление продано';

  @override
  String get detailSoldContactUnavailable =>
      'Связаться с продавцом проданного объявления невозможно.';

  @override
  String detailViewCount(int count) {
    return '$count просмотров';
  }

  @override
  String get detailPublishedAt => 'Опубликовано';

  @override
  String get dateToday => 'Сегодня';

  @override
  String get dateYesterday => 'Вчера';

  @override
  String listingCardTodayAt(String time) {
    return 'сегодня $time';
  }

  @override
  String listingCardYesterdayAt(String time) {
    return 'вчера $time';
  }

  @override
  String get detailNoDescription => 'Описание не добавлено';

  @override
  String get detailRevealPhone => 'Показать телефон';

  @override
  String get detailCall => 'Позвонить';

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
  String get detailSellerInfo => 'О продавце';

  @override
  String get detailSellerDetails => 'Информация о продавце';

  @override
  String get detailSellerMemberSinceLabel => 'НА САЙТЕ С';

  @override
  String detailSellerMemberSinceValue(String year) {
    return '$year года';
  }

  @override
  String get detailActiveListingsLabel => 'АКТИВНЫЕ ОБЪЯВЛЕНИЯ';

  @override
  String detailActiveListingsValue(int count) {
    return '$count авто';
  }

  @override
  String get detailChooseContactMethod => 'Выберите способ связи';

  @override
  String get detailWhatsappWrite => 'Написать в WhatsApp';

  @override
  String get detailSendMessage => 'Отправить сообщение';

  @override
  String get detailMessageAbout => 'Запрос по объявлению:';

  @override
  String detailMessageTemplate(String title) {
    return 'Здравствуйте, объявление $title ещё актуально? Можно обсудить цену?';
  }

  @override
  String get detailShare => 'Поделиться объявлением';

  @override
  String get detailShareError => 'Не удалось открыть меню «Поделиться».';

  @override
  String get detailReportAction => 'Пожаловаться на объявление';

  @override
  String get detailReportAlreadyReported =>
      'Вы уже пожаловались на это объявление';

  @override
  String get detailReportReasonLabel => 'Причина жалобы';

  @override
  String get detailReportReasonRequired => 'Пожалуйста, выберите причину';

  @override
  String get detailReportReasonSpam => 'Спам / реклама';

  @override
  String get detailReportReasonMisleadingPrice => 'Вводящая в заблуждение цена';

  @override
  String get detailReportReasonAlreadySold => 'Уже продано';

  @override
  String get detailReportReasonFraud => 'Подозрение на мошенничество';

  @override
  String get detailReportReasonInappropriateContent => 'Неприемлемый контент';

  @override
  String get detailReportReasonDuplicateListing => 'Дублирующее объявление';

  @override
  String get detailReportReasonWrongCategory => 'Неверная категория';

  @override
  String get detailReportReasonOther => 'Другое';

  @override
  String get detailReportPlaceholder => 'Кратко опишите проблему...';

  @override
  String get detailReportPlaceholderOptional =>
      'Дополнительные детали (необязательно)...';

  @override
  String get detailReportMessageRequired =>
      'Пожалуйста, напишите краткое описание';

  @override
  String get detailReportSubmit => 'Отправить';

  @override
  String get detailReportSuccessTitle => 'Жалоба отправлена';

  @override
  String get detailReportSuccessHint =>
      'Спасибо, мы рассмотрим её в ближайшее время.';

  @override
  String get detailReportError =>
      'Не удалось отправить жалобу. Попробуйте ещё раз.';

  @override
  String get detailReportAlreadyReportedError =>
      'Вы уже пожаловались на это объявление';

  @override
  String get authSignIn => 'Войти';

  @override
  String get authSignInRequired => 'Войдите в аккаунт, чтобы продолжить.';

  @override
  String get navHome => 'Главная';

  @override
  String get navBottomCreate => 'Разместить';

  @override
  String get navMenu => 'Меню';

  @override
  String get authTitle => 'Вход в аккаунт';

  @override
  String get authPhoneHeadline => 'Введите номер телефона';

  @override
  String get authCodeHeadline => 'Подтвердите SMS-код';

  @override
  String get authDescription =>
      'Мы отправим одноразовый SMS-код для безопасного входа в аккаунт.';

  @override
  String get authPhoneLabel => 'Номер телефона';

  @override
  String get authPhoneInvalid => 'Введите корректный номер телефона.';

  @override
  String get authSendCode => 'Отправить код';

  @override
  String authCodeSent(String phone) {
    return 'Код отправлен на номер $phone.';
  }

  @override
  String get authChangePhone => 'Изменить номер';

  @override
  String get authResendCode => 'Отправить код повторно';

  @override
  String get authCodeLabel => '6-значный код';

  @override
  String get authCodeInvalid => 'Введите полный 6-значный код.';

  @override
  String get authVerify => 'Подтвердить';

  @override
  String get authOtpInvalid => 'Неверный код. Проверьте и повторите.';

  @override
  String get authOtpExpired => 'Срок действия кода истёк. Запросите новый.';

  @override
  String get authOtpLimit => 'Лимит попыток исчерпан. Запросите новый код.';

  @override
  String get authOtpRateLimit => 'Слишком много запросов. Подождите немного.';

  @override
  String get authUnexpectedError => 'Не удалось войти. Повторите попытку.';

  @override
  String get authAccountDisabled => 'Аккаунт отключён';

  @override
  String get authSmsUnavailable => 'SMS не отправлено. Попробуйте позже.';

  @override
  String get authDismiss => 'Закрыть';

  @override
  String get authLogout => 'Выйти';

  @override
  String authSignedInAs(String phone) {
    return 'Вы вошли как $phone';
  }

  @override
  String get favoritesAdd => 'Сохранить';

  @override
  String get favoritesRemove => 'Удалить из сохранённого';

  @override
  String get favoritesUpdateError =>
      'Не удалось обновить сохранённое. Повторите попытку.';

  @override
  String get favoritesTitle => 'Сохранённое';

  @override
  String get favoritesErrorTitle => 'Не удалось загрузить сохранённое';

  @override
  String get favoritesEmptyTitle => 'Пока ничего не сохранено';

  @override
  String get favoritesEmptyDescription =>
      'Нажмите на закладку у объявления, чтобы сохранить его здесь.';

  @override
  String get favoritesBrowseCatalog => 'Смотреть объявления';

  @override
  String get inquiriesTitle => 'Сообщения';

  @override
  String get inquiriesErrorTitle => 'Не удалось загрузить сообщения';

  @override
  String get inquiriesEmpty => 'У вас пока нет сообщений';

  @override
  String get inquiriesMessageHint => 'Напишите сообщение';

  @override
  String get inquiriesSend => 'Отправить';

  @override
  String get inquiriesSendError =>
      'Не удалось отправить сообщение. Повторите попытку.';

  @override
  String get inquiriesContactSeller => 'Написать продавцу';

  @override
  String get inquiriesMessageAction => 'Сообщение';

  @override
  String get inquiriesViewListing => 'Смотреть объявление';

  @override
  String get profileTitle => 'Профиль';

  @override
  String get profileBusinessSection => 'Бизнес';

  @override
  String get profilePersonalSection => 'Личный профиль';

  @override
  String get profilePhoneLocked =>
      'Это номер, с которым вы вошли — его нельзя изменить.';

  @override
  String get profileFirstName => 'Имя';

  @override
  String get profileLastName => 'Фамилия';

  @override
  String get profileEmail => 'Электронная почта';

  @override
  String get profilePhone => 'Номер телефона';

  @override
  String get profileSave => 'Сохранить изменения';

  @override
  String get profileSaved => 'Данные профиля обновлены.';

  @override
  String get profileNameTooLong =>
      'Имя и фамилия не могут превышать 80 символов.';

  @override
  String get profileNameInvalid =>
      'Имя или фамилия содержит недопустимые символы.';

  @override
  String get businessEntryTitle => 'Стать автосалоном';

  @override
  String get businessEntryDescription =>
      'Перейдите на бизнес-аккаунт, чтобы размещать больше объявлений.';

  @override
  String get businessTitle => 'Бизнес-заявка';

  @override
  String get businessShowroomDesc =>
      'Если вы не официальный дилер, оставьте галочку пустой.';

  @override
  String get businessActivityLabel => 'Вид деятельности';

  @override
  String get businessActivityHint =>
      'Вид деятельности влияет только на значок объявления. После одобрения вы заполняете профиль, публикуете его и появляетесь в списке дилеров.';

  @override
  String get businessActivityNoSalon => 'У меня нет физического салона';

  @override
  String get businessTypeShowroom => 'Автосалон';

  @override
  String get businessOfficialCheckbox =>
      'Мы официальный представитель (дистрибьютор)';

  @override
  String get businessOfficialHint =>
      'Отметьте, если вы официальный представитель одной или нескольких марок. После одобрения «Официальный» появится только на объявлениях выбранных марок.';

  @override
  String get businessOfficialMakesLabel =>
      'Марки, которые вы официально представляете';

  @override
  String get multiSelectPlaceholder => 'Выберите';

  @override
  String multiSelectCount(int count) {
    return 'Выбрано: $count';
  }

  @override
  String get multiSelectConfirm => 'Подтвердить';

  @override
  String multiSelectConfirmCount(int count) {
    return 'Подтвердить ($count)';
  }

  @override
  String get businessApplicantName => 'Имя заявителя';

  @override
  String get businessTagline => 'Краткое описание';

  @override
  String get businessCompanyName => 'Название компании';

  @override
  String get businessAddress => 'Адрес';

  @override
  String get businessSectionApplicant => 'Заявитель';

  @override
  String get businessSectionBusiness => 'Данные автосалона';

  @override
  String get businessPhone => 'Контактный номер автосалона';

  @override
  String get businessSectionDetails => 'Подробнее';

  @override
  String get businessSectionDetailsHint => 'Часы работы, описание, фото';

  @override
  String get businessRegNo => 'Регистрационный номер';

  @override
  String get businessWebsite => 'Веб-сайт';

  @override
  String get businessNotes => 'О компании';

  @override
  String get businessMakesLabel => 'Марки, которые вы официально представляете';

  @override
  String get businessMakesRequired => 'Выберите хотя бы одну марку.';

  @override
  String get businessDocumentsLabel => 'Документы';

  @override
  String get businessDocumentsHint =>
      'Добавьте регистрационное свидетельство или другой подтверждающий документ в формате PDF (не более 3 МБ).';

  @override
  String get businessAddDocument => 'Добавить документ';

  @override
  String get businessWhatsapp => 'Номер WhatsApp';

  @override
  String get businessWhatsappHint =>
      'Покупатели смогут связаться с вами в WhatsApp.';

  @override
  String get businessOtpPrompt =>
      'Подтвердите номер телефона, чтобы отправить заявку';

  @override
  String get businessSubmit => 'Отправить заявку';

  @override
  String get businessSubmitError => 'Не удалось отправить заявку.';

  @override
  String get businessAlreadyHasType =>
      'У этого аккаунта уже есть тип бизнеса. Чтобы сменить его, удалите аккаунт и подайте заявку заново.';

  @override
  String get businessCompanyNameTaken =>
      'Страница с таким названием уже существует. Выберите другое название.';

  @override
  String get mediaImageTooLargeError =>
      'Изображение слишком большое (макс. 10 МБ).';

  @override
  String get mediaUnsupportedTypeError => 'Принимаются только PNG, JPG и WEBP.';

  @override
  String get mediaDecodeFailedError =>
      'Пустой или повреждённый файл изображения.';

  @override
  String get mediaLogoDimensionsError =>
      'Логотип: минимум 120 пикселей, максимум 10000 на сторону и 40 мегапикселей всего.';

  @override
  String get mediaCoverDimensionsError =>
      'Обложка: минимум 1010×323 пикселя, максимум 10000 на сторону и 40 мегапикселей всего.';

  @override
  String get mediaCoverRatioError =>
      'Обложка должна быть широким баннером: ширина примерно в 3,1 раза больше высоты (например 2020×646 px).';

  @override
  String get mediaDuplicateImageError =>
      'Это изображение уже добавлено — нельзя использовать его и как логотип, и как обложку, а также нельзя добавить одну и ту же обложку дважды.';

  @override
  String get businessStatusPending => 'На рассмотрении';

  @override
  String get businessStatusApproved => 'Одобрено';

  @override
  String get businessStatusRejected => 'Отклонено';

  @override
  String get businessReapply => 'Подать заявку снова';

  @override
  String get businessReviewNote => 'Комментарий';

  @override
  String get businessSubmittedAt => 'Дата подачи';

  @override
  String get businessLoadError => 'Не удалось загрузить заявку.';

  @override
  String get salonTitle => 'Профиль автосалона';

  @override
  String get salonLogo => 'Логотип';

  @override
  String get salonChangeLogo => 'Добавить логотип';

  @override
  String get salonRemove => 'Удалить';

  @override
  String get salonAddCoverPhoto => 'Добавить обложку';

  @override
  String get salonCoverPhotos => 'Обложки';

  @override
  String get salonSectionEmpty => 'Не заполнено';

  @override
  String get salonSectionBasic => 'Основная информация';

  @override
  String get salonSectionBasicHint =>
      'Официальное название компании и краткое описание';

  @override
  String get salonSectionMedia => 'Логотип и обложка';

  @override
  String get salonSectionMediaHint =>
      'Первые изображения, которые видят клиенты в профиле';

  @override
  String get salonSectionAbout => 'О компании';

  @override
  String get salonSectionAboutHint =>
      'Расскажите о салоне в нескольких предложениях';

  @override
  String get salonSectionContact => 'Контакты и адрес';

  @override
  String get salonSectionContactHint => 'Где вас найти и как с вами связаться';

  @override
  String get salonSectionServicesHint =>
      'Выберите, что вы предлагаете клиентам';

  @override
  String salonContactFilledCount(int count, int total) {
    return '$count/$total заполнено';
  }

  @override
  String salonServicesSelectedCount(int count) {
    return 'Выбрано услуг: $count';
  }

  @override
  String get salonHasLogo => 'Есть логотип';

  @override
  String salonCoverCount(int count) {
    return '$count фото';
  }

  @override
  String get salonLoginPhone => 'Номер, с которым вы вошли';

  @override
  String get salonLoginPhoneHint =>
      'Этот номер нельзя изменить — он используется для входа. Поля ниже — дополнительные, необязательные контактные номера.';

  @override
  String get salonCompanyName => 'Название компании';

  @override
  String get salonTagline => 'Сфера деятельности';

  @override
  String get salonTaglineHint =>
      'Короткая необязательная строка. Официальный статус подтверждается отдельно.';

  @override
  String get salonDescription => 'Описание';

  @override
  String get salonCity => 'Город';

  @override
  String get salonAddresses => 'Адреса';

  @override
  String get salonAddAddress => 'Добавить адрес';

  @override
  String get salonWebsite => 'Веб-сайт';

  @override
  String get salonPhone => 'Телефон';

  @override
  String get salonWhatsapp => 'WhatsApp';

  @override
  String get salonEmail => 'Эл. почта';

  @override
  String get salonWorkingHours => 'Часы работы';

  @override
  String get salonWorkingHoursPlaceholder => 'Выберите часы работы';

  @override
  String get salonServices => 'Услуги';

  @override
  String get salonOffersFinancing => 'Кредит';

  @override
  String get salonOffersTradeIn => 'Трейд-ин';

  @override
  String get salonOffersWarranty => 'Гарантия';

  @override
  String get salonOffersTestDrive => 'Тест-драйв';

  @override
  String get salonSaveDraft => 'Сохранить черновик';

  @override
  String get salonSubmit => 'Отправить на проверку';

  @override
  String get salonIncomplete => 'Перед отправкой укажите название компании.';

  @override
  String get salonSaveError =>
      'Не удалось обновить профиль салона. Попробуйте снова.';

  @override
  String get salonActivate => 'Активировать';

  @override
  String get salonDeactivate => 'Деактивировать';

  @override
  String get salonStatusDraft => 'Черновик';

  @override
  String get salonStatusPendingReview => 'На проверке';

  @override
  String get salonStatusReady => 'Готов к активации';

  @override
  String get salonStatusActive => 'Активен';

  @override
  String get salonChangePending => 'Изменение на проверке';

  @override
  String get salonChangePendingDesc =>
      'Ваши изменения проверяются. До этого в публичном профиле отображается ранее утверждённая версия.';

  @override
  String get salonPendingReviewDesc =>
      'Ваша заявка проверяется. После одобрения вы сможете активировать профиль.';

  @override
  String get salonReadyDesc =>
      'Профиль одобрен. Посмотрите предпросмотр, затем активируйте, чтобы он появился в публичном каталоге.';

  @override
  String get salonRejectReason => 'Причина отклонения';

  @override
  String get salonPreview => 'Предпросмотр';

  @override
  String get salonPreviewTitle => 'Профиль автосалона — предпросмотр';

  @override
  String get salonPreviewLive =>
      'Этот профиль сейчас виден в публичном каталоге.';

  @override
  String get dashboardTitle => 'Обзор';

  @override
  String get dashboardActiveListings => 'Активные';

  @override
  String get dashboardPendingListings => 'На проверке';

  @override
  String get dashboardViews => 'Просмотры';

  @override
  String get dashboardInquiriesThisMonth => 'Запросы';

  @override
  String get dashboardRecentListings => 'Мои объявления';

  @override
  String get dashboardRecentInquiries => 'Запросы';

  @override
  String get dashboardViewAll => 'Все';

  @override
  String get dashboardNoResults => 'Нет результатов.';

  @override
  String get dashboardActivityTitle => 'Активность ваших объявлений';

  @override
  String get dashboardPeriod7d => 'Последние 7 дней';

  @override
  String get dashboardPeriod30d => 'Последние 30 дней';

  @override
  String get dashboardPeriod90d => 'Последние 90 дней';

  @override
  String get dashboardStatViews => 'Просмотры';

  @override
  String get dashboardStatPhoneReveals => 'Показы телефона';

  @override
  String get dashboardStatFavorites => 'В избранном';

  @override
  String get dashboardStatInquiries => 'Запросы';

  @override
  String get dashboardStatNew => 'новое';

  @override
  String get dashboardStatNoChange => 'без изменений';

  @override
  String get dashboardStatVsPrevious => 'к прошлому периоду';

  @override
  String get dashboardStatsLast30 => 'Последние 30 дней';

  @override
  String get dashboardStatsOpen => 'Статистика';

  @override
  String get statsColViews => 'Просм.';

  @override
  String get statsColPhone => 'Звонки';

  @override
  String get statsColFavorites => 'Избр.';

  @override
  String get statsColInquiries => 'Запросы';

  @override
  String get marketPriceBelow => 'Дешевле рынка';

  @override
  String get marketPriceMarket => 'По рыночной цене';

  @override
  String get marketPriceAbove => 'Дороже рынка';

  @override
  String marketPriceMedian(int count, String price) {
    return 'Медиана $count похожих объявлений: $price';
  }

  @override
  String dashboardStatsLoadFailed(String reason) {
    return 'Статистика не загрузилась: $reason';
  }

  @override
  String get managedListingStatusDraft => 'Черновик';

  @override
  String get managedListingDraftHint => 'Черновик — пока его никто не видит.';

  @override
  String get managedListingPublishDraft => 'Добавить фото и опубликовать';

  @override
  String get managedListingsImportHint =>
      'Массовая загрузка (Excel/CSV) — на компьютере: avtoline.az → Панель → Массовая загрузка';

  @override
  String get listingEditDraftBanner =>
      'Это черновик: добавьте фото и нажмите «Опубликовать», чтобы отправить на проверку.';

  @override
  String get listingEditPublishDraft => 'Опубликовать';

  @override
  String bulkSelected(int count) {
    return 'Выбрано: $count';
  }

  @override
  String get bulkSelect => 'Выбрать';

  @override
  String get bulkMarkSold => 'Продано';

  @override
  String get bulkBump => 'Поднять';

  @override
  String get bulkChangePrice => 'Изменить цену';

  @override
  String get bulkDelete => 'Удалить';

  @override
  String bulkDeleteConfirm(int count) {
    return 'Удалить объявлений: $count? Это нельзя отменить.';
  }

  @override
  String get bulkCancel => 'Отмена';

  @override
  String get bulkPriceTitle => 'Цена выбранных объявлений';

  @override
  String get bulkPricePercent => 'В процентах (%)';

  @override
  String get bulkPriceAmount => 'Суммой';

  @override
  String get bulkPriceValue => 'Изменение';

  @override
  String get bulkPriceHint => 'Отрицательное число снижает: -5 (%) или -500';

  @override
  String get bulkPriceReview =>
      'Опубликованные объявления с новой ценой снова уйдут на проверку (черновики — нет).';

  @override
  String get bulkPriceBelowZero => 'Новая цена должна быть больше нуля.';

  @override
  String get bulkApply => 'Применить';

  @override
  String bulkDone(int count) {
    return 'Обновлено объявлений: $count';
  }

  @override
  String get bulkFailedTitle => 'Не удалось для этих объявлений';

  @override
  String bulkFailedItem(String title, String reason) {
    return '$title: $reason';
  }

  @override
  String get bulkReasonNotApplicable =>
      'действие не подходит к текущему статусу объявления';

  @override
  String get bulkReasonPriceInvalid => 'новая цена должна быть больше нуля';

  @override
  String get bulkReasonBumpCooldown =>
      'не прошло 24 часа — поднять пока нельзя';

  @override
  String get bulkReasonNotOwned => 'объявление не ваше';

  @override
  String get inquiryStageNew => 'Новый';

  @override
  String get inquiryStageContacted => 'Связались';

  @override
  String get inquiryStageNegotiating => 'Переговоры';

  @override
  String get inquiryStageSold => 'Продано';

  @override
  String get inquiryStageClosed => 'Закрыт';

  @override
  String get inquiryStageAll => 'Все';

  @override
  String inquiryStageWithCount(String stage, int count) {
    return '$stage · $count';
  }

  @override
  String get inquiryDealerSheetTitle => 'Этап и заметка';

  @override
  String get inquiryDealerNoNote => 'Без заметки';

  @override
  String get inquiryDealerEdit => 'Изменить';

  @override
  String get replyTemplatesShort => 'Шаблоны';

  @override
  String get inquiryDealerNote => 'Заметка';

  @override
  String get inquiryDealerNoteHint => 'Видите только вы — покупатель не видит.';

  @override
  String get inquiryDealerSave => 'Сохранить';

  @override
  String get inquiryDealerSaved => 'Сохранено';

  @override
  String inquiryDealerSaveFailed(String reason) {
    return 'Не сохранено: $reason';
  }

  @override
  String get inquiryMarkCarSoldTitle => 'Отметить объявление проданным?';

  @override
  String get inquiryMarkCarSoldBody =>
      'Этот запрос закончился продажей. Отметить и объявление как проданное?';

  @override
  String get inquiryMarkCarSoldYes => 'Да, отметить проданным';

  @override
  String get inquiryInsertTemplate => 'Шаблон';

  @override
  String get inquiryNoTemplates => 'Шаблонов пока нет.';

  @override
  String get replyTemplatesTitle => 'Шаблоны быстрых ответов';

  @override
  String get replyTemplatesIntro =>
      'Ответы, которые вы пишете часто. Вставляются кнопкой «Шаблон» — можно изменить перед отправкой.';

  @override
  String get replyTemplatesAdd => 'Добавить шаблон';

  @override
  String get replyTemplatesName => 'Название';

  @override
  String get replyTemplatesText => 'Текст';

  @override
  String get replyTemplatesDelete => 'Удалить';

  @override
  String replyTemplatesDeleteConfirm(String title) {
    return 'Удалить шаблон «$title»?';
  }

  @override
  String replyTemplatesCount(int count) {
    return '$count / 20';
  }

  @override
  String get replyTemplatesEmpty => 'Шаблонов пока нет. Начните с примера:';

  @override
  String get replyTemplatesSampleAvailableTitle => 'В продаже';

  @override
  String get replyTemplatesSampleAvailableBody =>
      'Здравствуйте! Машина ещё продаётся. Приезжайте посмотреть.';

  @override
  String get replyTemplatesSampleAddressTitle => 'Адрес';

  @override
  String get replyTemplatesSampleAddressBody =>
      'Адрес салона: … Работаем 10:00–19:00.';

  @override
  String get replyTemplatesSampleCreditTitle => 'Кредит';

  @override
  String get replyTemplatesSampleCreditBody =>
      'Эту машину можно купить и в кредит. Позвоните, чтобы узнать условия.';

  @override
  String get replyTemplatesManage => 'Управлять шаблонами';

  @override
  String get teamTitle => 'Команда';

  @override
  String get teamIntro =>
      'Люди, работающие в вашем салоне. Каждый входит со своего телефона.';

  @override
  String get teamRoleOwner => 'Владелец';

  @override
  String get teamRoleManager => 'Менеджер';

  @override
  String get teamRoleStaff => 'Продавец';

  @override
  String get teamRoleManagerHint =>
      'Может удалять объявления, массовые действия, приглашать продавцов';

  @override
  String get teamRoleStaffHint =>
      'Создаёт и редактирует объявления, отвечает на запросы';

  @override
  String teamCount(int count, int max) {
    return '$count / $max';
  }

  @override
  String get teamInvitations => 'Ожидающие приглашения';

  @override
  String get teamInvite => 'Пригласить';

  @override
  String get teamPhone => 'Номер телефона';

  @override
  String get teamSend => 'Отправить приглашение';

  @override
  String get teamSmsFailed => 'SMS не отправлено';

  @override
  String get teamResend => 'Отправить снова';

  @override
  String get teamCancel => 'Отменить';

  @override
  String get teamRemove => 'Удалить из команды';

  @override
  String teamRemoveConfirm(String name) {
    return 'Удалить $name из команды? Доступ к салону закроется сразу.';
  }

  @override
  String get teamLeave => 'Выйти из команды';

  @override
  String get teamLeaveConfirm =>
      'Выйти из команды салона? Доступ закроется сразу.';

  @override
  String get teamInvited => 'Приглашение отправлено';

  @override
  String teamActionFailed(String reason) {
    return 'Не удалось: $reason';
  }

  @override
  String get teamYou => 'вы';

  @override
  String teamCreatedBy(String name) {
    return 'Создал: $name';
  }

  @override
  String get teamMyInvitationsTitle => 'Приглашения в команду';

  @override
  String get teamMyInvitationsNone => 'Открытых приглашений нет.';

  @override
  String teamMyInvitationAs(String salon, String role) {
    return '$salon — $role';
  }

  @override
  String get teamAccept => 'Принять';

  @override
  String get teamDecline => 'Отклонить';

  @override
  String get teamAccepted => 'Вы в команде.';

  @override
  String get listingStatsTitle => 'Статистика объявления';

  @override
  String get listingStatsEmpty =>
      'За этот период активности пока нет. Просмотры и звонки появятся здесь, пока объявление опубликовано.';

  @override
  String get listingStatsChartLabel => 'Просмотры и показы телефона по дням';

  @override
  String get listingStatsDay => 'День';

  @override
  String get notificationPrefWeeklyReport => 'Еженедельный отчёт';

  @override
  String get notificationPrefWeeklyReportHint =>
      'Каждый понедельник: просмотры, звонки и запросы за прошлую неделю';

  @override
  String notificationPrefSaveFailed(String reason) {
    return 'Настройка не сохранена: $reason';
  }

  @override
  String get profileEmailInvalid =>
      'Введите корректный адрес электронной почты.';

  @override
  String get profileEmailInUse =>
      'Эта почта уже используется другим аккаунтом.';

  @override
  String get profileNetworkError =>
      'Проверьте подключение и повторите попытку.';

  @override
  String get profileSaveError =>
      'Не удалось обновить профиль. Повторите попытку.';

  @override
  String get profileListingsTotal => 'Все объявления';

  @override
  String get profileListingsActive => 'Активные';

  @override
  String get profileListingsPending => 'На проверке';

  @override
  String get accountDeleteTitle => 'Удаление аккаунта';

  @override
  String get accountDeleteDescription =>
      'Ваш аккаунт и личные данные будут удалены без возможности восстановления.';

  @override
  String get accountDeleteBlocked =>
      'Аккаунт нельзя удалить, пока есть активные объявления или незавершённые бизнес-процессы.';

  @override
  String get accountDeleteAction => 'Удалить аккаунт';

  @override
  String get accountDeleteConfirmTitle => 'Удалить аккаунт?';

  @override
  String get accountDeleteConfirmDescription =>
      'Для безопасности мы отправим одноразовый код на ваш номер телефона.';

  @override
  String get accountDeleteSendCode => 'Отправить код';

  @override
  String get accountDeleteCodeTitle => 'Подтвердите удаление';

  @override
  String get accountDeleteFinalAction => 'Удалить навсегда';

  @override
  String get legalTitle => 'Конфиденциальность и правовая информация';

  @override
  String get legalTerms => 'Условия использования';

  @override
  String get legalPrivacy => 'Политика конфиденциальности';

  @override
  String get legalCookies => 'Политика cookie';

  @override
  String get legalLaw => 'Полезные законы';

  @override
  String get helpTitle => 'Помощь';

  @override
  String get helpGroupHelp => 'Помощь';

  @override
  String get helpGroupCompany => 'Компания';

  @override
  String get helpGroupShowroom => 'Автосалон';

  @override
  String get helpAbout => 'О нас';

  @override
  String get helpContact => 'Контакты';

  @override
  String get helpBlog => 'Блог';

  @override
  String get helpResources => 'Внешние ресурсы';

  @override
  String get helpFaq => 'FAQ';

  @override
  String get helpSafety => 'Безопасность покупателя';

  @override
  String get helpPostingRules => 'Правила';

  @override
  String get helpCustomsCalculator => 'Таможенный калькулятор';

  @override
  String get helpDealersHelp => 'Для автосалонов';

  @override
  String get helpCanonicalNotice =>
      'Эти страницы публикуются на сайте Avtoline и всегда открываются в браузере в актуальной версии.';

  @override
  String get legalOpenError => 'Не удалось открыть документ в браузере.';

  @override
  String get legalDataTitle => 'Использование данных в приложении';

  @override
  String get legalDataDescription =>
      'Avtoline обрабатывает только данные, необходимые для основных функций приложения и защиты вашего аккаунта.';

  @override
  String get legalDataAccount =>
      'Номер телефона используется для входа, а указанные имя и почта — для профиля и связи.';

  @override
  String get legalDataActivity =>
      'Избранные объявления, сообщения и действия с объявлениями синхронизируются с вашим аккаунтом.';

  @override
  String get legalDataPush =>
      'Когда уведомления активны, Firebase может обрабатывать идентификатор устройства и push-токен для доставки уведомлений аккаунта и объявлений.';

  @override
  String get notificationsEnable => 'Включить уведомления';

  @override
  String get notificationsListTitle => 'Уведомления';

  @override
  String get notificationsErrorTitle => 'Не удалось загрузить уведомления';

  @override
  String get notificationsMarkAllRead => 'Отметить все прочитанными';

  @override
  String get notificationsEmptyTitle => 'Нет уведомлений';

  @override
  String get notificationsEnabled => 'Уведомления включены';

  @override
  String get notificationsDenied =>
      'Уведомления заблокированы в настройках системы.';

  @override
  String get notificationsOpenSettings => 'Открыть настройки';

  @override
  String get settingsTitle => 'Настройки';

  @override
  String get settingsLanguageSection => 'Язык';

  @override
  String get settingsThemeSection => 'Оформление';

  @override
  String get settingsThemeSystem => 'Системная';

  @override
  String get settingsThemeLight => 'Светлая';

  @override
  String get settingsThemeDark => 'Тёмная';

  @override
  String get settingsAppVersion => 'Версия';

  @override
  String get settingsSecuritySection => 'Безопасность';

  @override
  String get settingsLogoutAll => 'Выйти на всех устройствах';

  @override
  String get settingsLogoutAllDescription =>
      'Выйти на всех устройствах, где открыт ваш аккаунт, включая это. Используйте, если телефон или компьютер потерян или оказался у другого человека.';

  @override
  String get settingsLogoutAllConfirmTitle => 'Выйти на всех устройствах?';

  @override
  String get settingsLogoutAllConfirmMessage =>
      'Телефон, планшет, компьютер — выход будет выполнен везде, где открыт аккаунт. Для повторного входа понадобится SMS-код.';

  @override
  String get settingsLogoutAllDone => 'Выход выполнен на всех устройствах';

  @override
  String get settingsLogoutAllNetworkError =>
      'Нет соединения — выход не выполнен ни на одном устройстве. Проверьте подключение и попробуйте снова.';

  @override
  String settingsLogoutAllError(String code) {
    return 'Выйти не удалось, вы по-прежнему в аккаунте. Попробуйте снова. (ошибка: $code)';
  }

  @override
  String get telemetryConsentTitle => 'Отправлять диагностику';

  @override
  String get telemetryConsentDescription =>
      'С вашего согласия анонимные данные о сбоях, производительности и использовании отправляются в Firebase для повышения стабильности. Телефон, электронная почта и токены входа не отправляются.';

  @override
  String get maintenanceTitle => 'Проводятся технические работы';

  @override
  String get maintenanceDescription =>
      'Avtoline временно недоступен. Повторите попытку немного позже.';

  @override
  String get updateRequiredTitle => 'Требуется обновление';

  @override
  String updateRequiredDescription(String version) {
    return 'Чтобы продолжить, обновите Avtoline как минимум до версии $version.';
  }

  @override
  String get updateRequiredAction => 'Обновить приложение';

  @override
  String get legalDataStorage =>
      'Токены входа хранятся в защищённом хранилище устройства; изображения каталога и публичные данные могут временно кешироваться.';

  @override
  String get legalCanonicalNotice =>
      'Полные и актуальные юридические документы опубликованы на сайте Avtoline. Ссылки ниже всегда открывают этот основной источник.';

  @override
  String get authLegalConsent =>
      'Продолжая, вы принимаете Условия использования и подтверждаете ознакомление с Политикой конфиденциальности.';

  @override
  String get listingFreeNote => 'Размещение объявления бесплатно';

  @override
  String get listingInfoTitle => 'О размещении объявления';

  @override
  String get listingLimitsNote =>
      'Лимиты: 5 в час, 10 в сутки; одновременно на модерации — не более 5.';

  @override
  String get listingLimitsNoteDealer =>
      'Активный салон: 50 в час, 200 в сутки; одновременно на модерации — не более 50. Салон ещё не активен: 5 в час, 10 в сутки, не более 5 на модерации.';

  @override
  String get listingInfoDescription =>
      'Заполните данные, загрузите фотографии и проверьте объявление. Комиссии нет.';

  @override
  String get listingCreateTitle => 'Разместить объявление';

  @override
  String get listingVehicleStepTitle => 'Выберите автомобиль';

  @override
  String get listingVehicleStepDescription =>
      'Для точных данных выберите марку и модель из каталога Avtoline.';

  @override
  String get listingYear => 'Год выпуска';

  @override
  String get listingContinue => 'Продолжить';

  @override
  String get listingSignInRequired => 'Войдите, чтобы разместить объявление.';

  @override
  String get listingGeneration => 'Поколение';

  @override
  String get listingBodyType => 'Тип кузова';

  @override
  String get listingFuelType => 'Тип топлива';

  @override
  String get listingEngineSize => 'Двигатель (л)';

  @override
  String get listingEngineSizeHint => '2.0';

  @override
  String get listingEngineSizeCc => 'Двигатель (см³)';

  @override
  String get listingEngineSizeSelectHint => 'Выберите объём двигателя';

  @override
  String get listingHorsepower => 'Лошадиные силы';

  @override
  String get listingHorsepowerHint => '150';

  @override
  String get listingBatteryCapacity => 'Ёмкость батареи (кВт·ч)';

  @override
  String get listingBatteryCapacityHint => '56';

  @override
  String get listingGear => 'Привод';

  @override
  String get listingTransmission => 'Коробка передач';

  @override
  String get listingModification => 'Модификация';

  @override
  String get listingSeats => 'Количество мест';

  @override
  String get listingVehicleGroupCore => 'Авто';

  @override
  String get listingVehicleGroupBody => 'Тип кузова и поколение';

  @override
  String get listingVehicleGroupSpecs => 'Характеристики';

  @override
  String get listingAppearanceTitle => 'Внешний вид';

  @override
  String get listingMarketTitle => 'Рынок';

  @override
  String get listingExtrasTitle => 'Опции';

  @override
  String get listingConditionTitle => 'Состояние автомобиля';

  @override
  String get listingConditionHasHit => 'Был в ДТП';

  @override
  String get listingConditionHasHitHint =>
      'Детали заменены или отремонтированы';

  @override
  String get listingConditionPainted => 'Перекрашен';

  @override
  String get listingConditionPaintedHint => 'Некоторые детали перекрашены';

  @override
  String get listingConditionForParts => 'На запчасти';

  @override
  String get listingConditionForPartsHint =>
      'Требует ремонта или продаётся на запчасти';

  @override
  String get listingVin => 'VIN-код (необязательно)';

  @override
  String get listingVinInvalid =>
      'VIN-код должен состоять из 17 символов (буквы I, O, Q не используются)';

  @override
  String get listingVinWhereToFind => 'Где найти VIN-код?';

  @override
  String get listingVinHelpOld =>
      'На старых автомобилях VIN-код указан в моторном отсеке, под лобовым стеклом или на табличке в дверном проёме.';

  @override
  String get listingVinHelpNew =>
      'На новых автомобилях VIN-код обычно указан в техпаспорте и страховых документах.';

  @override
  String get listingBadgesTitle => 'Метки объявления';

  @override
  String get listingBarterPossible => 'Возможен бартер';

  @override
  String get listingCreditAvailable => 'В кредит';

  @override
  String get listingCommercialTitle => 'Цена и место';

  @override
  String get listingPrice => 'Цена';

  @override
  String listingPriceOutlierWarning(String min, String max) {
    return 'Цена выходит за пределы диапазона $min–$max для похожих объявлений. Объявление будет отправлено на модерацию.';
  }

  @override
  String get listingCurrency => 'Валюта';

  @override
  String get listingMileage => 'Пробег';

  @override
  String get listingMileageUnit => 'Единица пробега';

  @override
  String get listingCondition => 'Состояние автомобиля';

  @override
  String get listingConditionNew => 'Новый';

  @override
  String get listingConditionUsed => 'С пробегом';

  @override
  String get listingConditionCertified => 'Сертифицированный с пробегом';

  @override
  String get listingBack => 'Назад';

  @override
  String get listingContactTitle => 'Контактные данные';

  @override
  String get listingColor => 'Цвет';

  @override
  String get listingContactName => 'Ваше имя';

  @override
  String get listingContactPhone => 'Телефон (+994XXXXXXXXX)';

  @override
  String get listingContactPhoneInvalid =>
      'Введите корректный мобильный или городской номер (напр. 050 123 45 67, 012 345 67 89).';

  @override
  String get listingContactDealerLocked =>
      'Название и номер салона нельзя менять в объявлении.';

  @override
  String get listingContactEmail => 'Эл. почта (необязательно)';

  @override
  String get listingLocation => 'Город';

  @override
  String get listingLocationPlaceholder => 'Выберите город';

  @override
  String get listingDescriptionTitle => 'Описание';

  @override
  String get listingDescription => 'Описание';

  @override
  String get listingMediaTitle => 'Фото и видео';

  @override
  String get listingMediaDescription =>
      'Добавьте от 3 до 25 фотографий. Можно добавить одно видео.';

  @override
  String listingMediaRequiredAnglesTitle(int count, int total) {
    return 'Обязательные ракурсы: $count/$total';
  }

  @override
  String get listingMediaAngleFront => 'Вид спереди';

  @override
  String get listingMediaAngleRear => 'Вид сзади';

  @override
  String get listingMediaAngleDashboard => 'Передняя панель';

  @override
  String get listingMediaCamera => 'Сделать фото';

  @override
  String get listingMediaGallery => 'Выбрать из галереи';

  @override
  String get listingMediaVideo => 'Видео';

  @override
  String get listingMediaGalleryVideo => 'Галерея';

  @override
  String get listingMediaRecordVideo => 'Снять видео';

  @override
  String get listingMediaPhotoWarning =>
      'Запрещено! Скриншоты, фото в рамке, размытые снимки и фото, не относящиеся к автомобилю.';

  @override
  String get listingMediaPhotoLimits => 'Минимум 3 фото, максимум 25 фото.';

  @override
  String get listingMediaVideoOptionalBadge => 'Необязательно';

  @override
  String get listingMediaVideoGuidance =>
      'Снимайте в горизонтальном формате. Оптимально 30-60 секунд — покажите внешний вид, салон и детали.';

  @override
  String get listingMediaVideoSpec =>
      'MP4, MOV · 5-90 сек. · Макс. 200МБ · Необязательно, 1 видео';

  @override
  String get listingMediaSummary =>
      'Минимум 3, максимум 25 фото. Видео необязательно (1 шт., 5-90 сек.).';

  @override
  String get listingMediaPrivacy =>
      'Загружаются только выбранные вами файлы. Метаданные изображений не сохраняются при обработке.';

  @override
  String get listingMediaPermissionDenied =>
      'Доступ к камере, микрофону или фото запрещён. Разрешите доступ в настройках устройства.';

  @override
  String get listingMediaPickerError => 'Не удалось выбрать медиафайл.';

  @override
  String get listingMediaDuplicate => 'Этот файл уже добавлен.';

  @override
  String get listingMediaTypeError => 'Этот формат файла не поддерживается.';

  @override
  String get listingMediaSizeError => 'Размер файла превышает допустимый.';

  @override
  String get listingMediaImageLimit => 'Можно добавить не более 25 фотографий.';

  @override
  String get listingMediaVideoLimit => 'Можно добавить только одно видео.';

  @override
  String get listingMediaQueued => 'Готово к загрузке';

  @override
  String get listingMediaUploaded => 'Загружено';

  @override
  String get listingMediaFailed => 'Ошибка загрузки — повторите попытку';

  @override
  String get listingMediaErrorUnsupportedType => 'Неподдерживаемый тип файла';

  @override
  String get listingMediaErrorImageTooLarge =>
      'Изображение слишком большое (макс. 10 МБ)';

  @override
  String get listingMediaErrorVideoTooLarge =>
      'Видео слишком большое (макс. 200 МБ)';

  @override
  String listingMediaErrorImageDimensions(
    String width,
    String height,
    String min,
    String max,
  ) {
    return 'Размер фото $width×${height}px — нужен диапазон: ${min}px - ${max}px (короткая/длинная сторона)';
  }

  @override
  String get listingMediaErrorImageBlurry =>
      'Фото слишком размытое — загрузите более чёткое изображение';

  @override
  String get listingMediaErrorImageFramed =>
      'Фото в рамках или с декоративными полями не принимаются';

  @override
  String get listingMediaErrorImageScreenshot =>
      'Скриншоты и снимки экрана не принимаются';

  @override
  String get listingMediaErrorDecodeFailed =>
      'Не удалось прочитать файл — возможно, он повреждён. Попробуйте другой файл.';

  @override
  String get listingMediaErrorStorageReadFailed =>
      'Не удалось проверить файл. Повторите попытку позже.';

  @override
  String get listingMediaErrorProbeFailed =>
      'Не удалось проверить качество файла. Попробуйте другой файл.';

  @override
  String get listingMediaErrorNotFound => 'Медиа не найдено';

  @override
  String get listingMediaErrorRateLimit =>
      'Вы отправили слишком много запросов на загрузку за короткое время. Подождите немного и попробуйте снова.';

  @override
  String get listingMediaErrorNetwork =>
      'Соединение потеряно. Проверьте интернет и повторите попытку.';

  @override
  String get listingMediaCancelled => 'Загрузка отменена';

  @override
  String get listingMediaUploadAll => 'Загрузить всё';

  @override
  String get listingMediaPrimaryPhoto => 'Главное фото';

  @override
  String get listingMediaRemove => 'Удалить';

  @override
  String get listingMediaCancel => 'Отменить';

  @override
  String get listingMediaDurationError =>
      'Видео должно быть от 5 до 600 секунд.';

  @override
  String get listingMediaTrimTitle => 'Обрежьте видео';

  @override
  String listingMediaTrimDescription(String max) {
    return 'Выберите часть для объявления (до $max сек.). Если ничего не менять, загрузится всё видео.';
  }

  @override
  String listingMediaTrimSelected(String seconds, String max) {
    return 'Выбрано: $secondsс / $maxс макс.';
  }

  @override
  String get listingMediaTrimStart => 'Начало';

  @override
  String get listingMediaTrimEnd => 'Конец';

  @override
  String get listingMediaTrimPlay => 'Воспроизвести выбранное';

  @override
  String get listingMediaTrimPause => 'Пауза';

  @override
  String get listingMediaTrimConfirm => 'Подтвердить и загрузить';

  @override
  String get listingMediaTrimCancel => 'Отмена';

  @override
  String get listingMediaTrimProcessing => 'Обрезка...';

  @override
  String get listingMediaTrimProcessingHint =>
      'Видео обрезается и загружается — это может занять несколько секунд, оставайтесь на этом экране.';

  @override
  String get listingMediaTrimFailed =>
      'Не удалось обрезать видео. Попробуйте ещё раз.';

  @override
  String get listingReviewTitle => 'Проверьте объявление';

  @override
  String get listingAgreementPrefix => 'Публикуя объявление, вы соглашаетесь с';

  @override
  String get listingAgreementTerms => 'Пользовательским соглашением';

  @override
  String get listingAgreementMiddle => 'и';

  @override
  String get listingAgreementRules => 'Правилами размещения объявлений';

  @override
  String get listingAgreementSuffix => '.';

  @override
  String get listingModerationNotice =>
      'Ваше объявление станет активным после модерации.';

  @override
  String get listingSubmit => 'Отправить объявление';

  @override
  String get listingSubmitError =>
      'Объявление не отправлено. Проверьте данные и подключение, затем повторите попытку.';

  @override
  String get listingSubmitErrorRateLimit =>
      'Достигнут лимит создания объявлений (в час или в сутки). Попробуйте позже.';

  @override
  String get listingSubmitErrorPendingLimit =>
      'Достигнут лимит объявлений на проверке. Дождитесь проверки текущих.';

  @override
  String get listingSubmitErrorDuplicate =>
      'Похожее объявление для этого автомобиля уже существует.';

  @override
  String get listingSubmitErrorAccountDisabled =>
      'Ваш аккаунт отключён — размещать объявления нельзя.';

  @override
  String get listingSubmitErrorDealerDisabled =>
      'Аккаунт этого салона заблокирован администратором — действовать от имени салона нельзя.';

  @override
  String get listingSubmitErrorDealerPermission =>
      'Вашей роли это недоступно — обратитесь к владельцу или менеджеру салона.';

  @override
  String get listingSubmitErrorOrderNotAuthorized =>
      'У вас нет права размещать объявления «на заказ» для этой марки.';

  @override
  String get listingSubmitErrorOrderDisabled =>
      'Объявления «на заказ» сейчас недоступны.';

  @override
  String get listingSubmitErrorOrderMinPhotos =>
      'Для объявления «на заказ» требуется минимум 7 фотографий.';

  @override
  String get listingSubmitErrorNewConditionConflict =>
      'Новый автомобиль с пробегом 0 км не может быть аварийным, окрашенным или на запчасти.';

  @override
  String get listingSubmitErrorNameProfane =>
      'В имени нельзя использовать оскорбления или неприемлемые слова.';

  @override
  String get listingSubmitErrorNotOwned => 'Это объявление вам не принадлежит.';

  @override
  String get listingSubmitErrorMediaNotAuthorized =>
      'Одно из фото нельзя прикрепить к этому объявлению. Удалите фото и загрузите их заново.';

  @override
  String get listingSubmitErrorInvalid =>
      'Сервер не принял некоторые данные. Проверьте поля и попробуйте снова.';

  @override
  String get listingSubmitErrorNetwork =>
      'Нет подключения к интернету. Проверьте соединение и попробуйте снова.';

  @override
  String get listingSubmitErrorSessionExpired =>
      'Сессия истекла. Войдите снова и отправьте объявление.';

  @override
  String get listingSubmitLoginPrompt =>
      'Подтвердите номер телефона, чтобы опубликовать объявление';

  @override
  String get listingSubmitMediaPending =>
      'Загрузка фото/видео не завершена. Попробуйте снова.';

  @override
  String get listingOptionSearchHint => 'Поиск';

  @override
  String get listingOptionSearchEmpty => 'Ничего не найдено';

  @override
  String get listingOptionClearTooltip => 'Сбросить выбор';

  @override
  String get managedListingsTitle => 'Мои объявления';

  @override
  String get managedListingsEmpty => 'У вас пока нет объявлений.';

  @override
  String managedListingsCount(int count) {
    return 'Объявлений: $count';
  }

  @override
  String get managedListingEdit => 'Редактировать';

  @override
  String get managedListingStatusPending => 'На проверке';

  @override
  String get managedListingStatusActive => 'Активно';

  @override
  String get managedListingStatusSold => 'Продано';

  @override
  String get managedListingStatusRejected => 'Отклонено';

  @override
  String get managedListingStatusArchived => 'В архиве';

  @override
  String get managedListingStatusExpired => 'Истёк срок';

  @override
  String managedListingRejectedReason(String reason) {
    return 'Причина отклонения: $reason';
  }

  @override
  String get managedListingsLoadMore => 'Показать ещё';

  @override
  String get managedListingsLoadError =>
      'Не удалось загрузить объявления. Повторите попытку.';

  @override
  String get listingEditTitle => 'Редактировать объявление';

  @override
  String get listingUpdate => 'Отправить изменения';

  @override
  String get managedListingMarkSold => 'Отметить как проданное';

  @override
  String get managedListingDelete => 'Удалить';

  @override
  String get managedListingSoldConfirmTitle => 'Автомобиль продан?';

  @override
  String get managedListingSoldConfirmBody =>
      'Объявление будет отмечено как проданное и скрыто из активных результатов поиска.';

  @override
  String get managedListingDeleteConfirmTitle => 'Удалить объявление?';

  @override
  String get managedListingDeleteConfirmBody => 'Это действие нельзя отменить.';

  @override
  String get managedListingCancel => 'Отмена';

  @override
  String get managedListingActionError =>
      'Не удалось выполнить действие. Попробуйте ещё раз.';

  @override
  String get managedListingBumpAction => 'Поднять';

  @override
  String managedListingBumpAvailableAt(String time) {
    return 'Снова в $time';
  }

  @override
  String get managedListingBumpSuccess => 'Объявление поднято';

  @override
  String get managedListingReactivateAction => 'Реактивировать';

  @override
  String get managedListingReactivateSuccess => 'Объявление реактивировано';

  @override
  String get listingAvailableByOrder => 'Под заказ';

  @override
  String get listingAvailableByOrderDescription =>
      'У вас есть разрешение предлагать эту марку под заказ.';

  @override
  String get listingCustomsTitle => 'Таможня рассчитывается автоматически';

  @override
  String get listingCustomsHint =>
      'Укажите в поле цены стоимость с доставкой в Баку (без растаможки). Таможенную пошлину система рассчитает сама — нужно только выбрать, откуда ввозится автомобиль.';

  @override
  String get listingCustomsInfo =>
      'Пошлина рассчитывается официальным калькулятором Государственного таможенного комитета по году выпуска, типу топлива, объёму двигателя, цене и стране ввоза. При сохранении объявления сумма пересчитывается на сервере. Покупатель видит в блоке «Из чего состоит цена» цену с доставкой и таможню, а основной ценой — ≈ доставка + таможня.';

  @override
  String get listingCustomsOriginOtherDesc =>
      'Европа, США, Корея, Китай, Япония, ОАЭ и др. Применяется ввозная пошлина — сюда относится большинство авто под заказ.';

  @override
  String get listingCustomsOriginFreeTradeDesc =>
      'Ввозная пошлина не взимается, если автомобиль и произведён, и ввозится из страны свободной торговли.';

  @override
  String get listingCustomsBuyerSees => 'Покупатель увидит';

  @override
  String get listingCustomsHeadline => 'Цена объявления';

  @override
  String get listingCustomsFreeTradeCountries =>
      'Страны свободной торговли: Россия, Грузия, Молдова, Украина, Узбекистан, Туркменистан, Казахстан, Кыргызстан, Таджикистан. Ввозная пошлина не взимается, только если автомобиль и произведён, и ввозится из такой страны.';

  @override
  String get listingCustomsInfoTitle => 'Как рассчитывается';

  @override
  String get listingCustomsOriginLabel => 'Откуда ввозится автомобиль?';

  @override
  String get listingCustomsOriginOther => 'Другие страны';

  @override
  String get listingCustomsOriginFreeTrade => 'Страна свободной торговли';

  @override
  String get listingCustomsNeedsSpecs =>
      'Укажите год, тип топлива, объём двигателя и цену, чтобы увидеть таможню.';

  @override
  String get listingCustomsLoading => 'Таможня рассчитывается…';

  @override
  String get listingCustomsUnavailable =>
      'Калькулятор таможни сейчас не отвечает — сумма будет рассчитана автоматически после публикации.';

  @override
  String get orderPriceTitle => 'Из чего состоит цена';

  @override
  String get orderPriceDelivery => 'С доставкой в Баку';

  @override
  String get orderPriceCustoms => 'Таможенные расходы';

  @override
  String get orderPriceCustomsPending => 'Таможенные расходы рассчитываются…';

  @override
  String get orderPriceCityAbroad => 'Привозится из-за рубежа';

  @override
  String get listingOrderRequiredTitle => 'Объявление под заказ';

  @override
  String get listingOrderRequiredDescription =>
      'Это объявление публикуется под заказ и только для одобренных марок.';

  @override
  String listingMediaMinimumDescription(int count) {
    return 'Добавьте минимум $count фото и загрузите все файлы.';
  }

  @override
  String get listingPolicyLoadError =>
      'Не удалось загрузить правила публикации. Проверьте подключение и повторите попытку.';

  @override
  String get listingPolicyCreationBlocked =>
      'Публикация объявлений сейчас недоступна. Проверьте одобренные марки и доступность услуги «Под заказ».';
}
