import 'dart:async';

import 'package:flutter/foundation.dart';
import 'package:flutter/widgets.dart';
import 'package:flutter_localizations/flutter_localizations.dart';
import 'package:intl/intl.dart' as intl;

import 'app_localizations_az.dart';
import 'app_localizations_en.dart';
import 'app_localizations_ru.dart';

// ignore_for_file: type=lint

/// Callers can lookup localized strings with an instance of AppLocalizations
/// returned by `AppLocalizations.of(context)`.
///
/// Applications need to include `AppLocalizations.delegate()` in their app's
/// `localizationDelegates` list, and the locales they support in the app's
/// `supportedLocales` list. For example:
///
/// ```dart
/// import 'localization/app_localizations.dart';
///
/// return MaterialApp(
///   localizationsDelegates: AppLocalizations.localizationsDelegates,
///   supportedLocales: AppLocalizations.supportedLocales,
///   home: MyApplicationHome(),
/// );
/// ```
///
/// ## Update pubspec.yaml
///
/// Please make sure to update your pubspec.yaml to include the following
/// packages:
///
/// ```yaml
/// dependencies:
///   # Internationalization support.
///   flutter_localizations:
///     sdk: flutter
///   intl: any # Use the pinned version from flutter_localizations
///
///   # Rest of dependencies
/// ```
///
/// ## iOS Applications
///
/// iOS applications define key application metadata, including supported
/// locales, in an Info.plist file that is built into the application bundle.
/// To configure the locales supported by your app, you’ll need to edit this
/// file.
///
/// First, open your project’s ios/Runner.xcworkspace Xcode workspace file.
/// Then, in the Project Navigator, open the Info.plist file under the Runner
/// project’s Runner folder.
///
/// Next, select the Information Property List item, select Add Item from the
/// Editor menu, then select Localizations from the pop-up menu.
///
/// Select and expand the newly-created Localizations item then, for each
/// locale your application supports, add a new item and select the locale
/// you wish to add from the pop-up menu in the Value field. This list should
/// be consistent with the languages listed in the AppLocalizations.supportedLocales
/// property.
abstract class AppLocalizations {
  AppLocalizations(String locale)
    : localeName = intl.Intl.canonicalizedLocale(locale.toString());

  final String localeName;

  static AppLocalizations of(BuildContext context) {
    return Localizations.of<AppLocalizations>(context, AppLocalizations)!;
  }

  static const LocalizationsDelegate<AppLocalizations> delegate =
      _AppLocalizationsDelegate();

  /// A list of this localizations delegate along with the default localizations
  /// delegates.
  ///
  /// Returns a list of localizations delegates containing this delegate along with
  /// GlobalMaterialLocalizations.delegate, GlobalCupertinoLocalizations.delegate,
  /// and GlobalWidgetsLocalizations.delegate.
  ///
  /// Additional delegates can be added by appending to this list in
  /// MaterialApp. This list does not have to be used at all if a custom list
  /// of delegates is preferred or required.
  static const List<LocalizationsDelegate<dynamic>> localizationsDelegates =
      <LocalizationsDelegate<dynamic>>[
        delegate,
        GlobalMaterialLocalizations.delegate,
        GlobalCupertinoLocalizations.delegate,
        GlobalWidgetsLocalizations.delegate,
      ];

  /// A list of this localizations delegate's supported locales.
  static const List<Locale> supportedLocales = <Locale>[
    Locale('az'),
    Locale('en'),
    Locale('ru'),
  ];

  /// No description provided for @appTitle.
  ///
  /// In az, this message translates to:
  /// **'Avtoline'**
  String get appTitle;

  /// No description provided for @homeHeadline.
  ///
  /// In az, this message translates to:
  /// **'Avtomobil dünyası bir ünvanda'**
  String get homeHeadline;

  /// No description provided for @homeDescription.
  ///
  /// In az, this message translates to:
  /// **'Avtomobil elanlarını rahatlıqla kəşf edin.'**
  String get homeDescription;

  /// No description provided for @browseListings.
  ///
  /// In az, this message translates to:
  /// **'Elanlara bax'**
  String get browseListings;

  /// No description provided for @homeBrowseHint.
  ///
  /// In az, this message translates to:
  /// **'Minlərlə avtomobil elanı'**
  String get homeBrowseHint;

  /// No description provided for @searchTitle.
  ///
  /// In az, this message translates to:
  /// **'Axtarış'**
  String get searchTitle;

  /// No description provided for @searchPlaceholderPrefix.
  ///
  /// In az, this message translates to:
  /// **'Məsələn:'**
  String get searchPlaceholderPrefix;

  /// No description provided for @searchExample1.
  ///
  /// In az, this message translates to:
  /// **'Mercedes E200'**
  String get searchExample1;

  /// No description provided for @searchExample2.
  ///
  /// In az, this message translates to:
  /// **'Prius 2015'**
  String get searchExample2;

  /// No description provided for @searchExample3.
  ///
  /// In az, this message translates to:
  /// **'ucuz Kia Sportage'**
  String get searchExample3;

  /// No description provided for @searchExample4.
  ///
  /// In az, this message translates to:
  /// **'BMW X5 2020'**
  String get searchExample4;

  /// No description provided for @searchLoading.
  ///
  /// In az, this message translates to:
  /// **'Axtarılır...'**
  String get searchLoading;

  /// No description provided for @searchEmpty.
  ///
  /// In az, this message translates to:
  /// **'Nəticə tapılmadı'**
  String get searchEmpty;

  /// No description provided for @searchClear.
  ///
  /// In az, this message translates to:
  /// **'Sıfırla'**
  String get searchClear;

  /// No description provided for @searchResultCount.
  ///
  /// In az, this message translates to:
  /// **'{count} elan'**
  String searchResultCount(int count);

  /// No description provided for @catalogTitle.
  ///
  /// In az, this message translates to:
  /// **'Avtomobillər'**
  String get catalogTitle;

  /// No description provided for @catalogFilter.
  ///
  /// In az, this message translates to:
  /// **'Filtr'**
  String get catalogFilter;

  /// No description provided for @catalogFiltersTitle.
  ///
  /// In az, this message translates to:
  /// **'Filtrlər'**
  String get catalogFiltersTitle;

  /// No description provided for @catalogFilterReset.
  ///
  /// In az, this message translates to:
  /// **'Sıfırla'**
  String get catalogFilterReset;

  /// No description provided for @catalogFilterOptionsError.
  ///
  /// In az, this message translates to:
  /// **'Marka və modellər yüklənmədi.'**
  String get catalogFilterOptionsError;

  /// No description provided for @catalogEmptyTitle.
  ///
  /// In az, this message translates to:
  /// **'Uyğun elan tapılmadı'**
  String get catalogEmptyTitle;

  /// No description provided for @catalogEmptyDescription.
  ///
  /// In az, this message translates to:
  /// **'Filterləri dəyişərək yenidən yoxlayın.'**
  String get catalogEmptyDescription;

  /// No description provided for @catalogErrorTitle.
  ///
  /// In az, this message translates to:
  /// **'Elanları yükləmək mümkün olmadı'**
  String get catalogErrorTitle;

  /// No description provided for @catalogOfflineTitle.
  ///
  /// In az, this message translates to:
  /// **'İnternet bağlantısı yoxdur'**
  String get catalogOfflineTitle;

  /// No description provided for @catalogRetry.
  ///
  /// In az, this message translates to:
  /// **'Yenidən yoxla'**
  String get catalogRetry;

  /// No description provided for @catalogLoadMore.
  ///
  /// In az, this message translates to:
  /// **'Daha çox göstər'**
  String get catalogLoadMore;

  /// No description provided for @catalogPartialError.
  ///
  /// In az, this message translates to:
  /// **'Yeni elanlar yüklənmədi. Mövcud nəticələri göstəririk.'**
  String get catalogPartialError;

  /// No description provided for @catalogMake.
  ///
  /// In az, this message translates to:
  /// **'Marka'**
  String get catalogMake;

  /// No description provided for @catalogModel.
  ///
  /// In az, this message translates to:
  /// **'Model'**
  String get catalogModel;

  /// No description provided for @catalogAllOtherMakes.
  ///
  /// In az, this message translates to:
  /// **'Bütün digər markalar'**
  String get catalogAllOtherMakes;

  /// No description provided for @catalogAllModels.
  ///
  /// In az, this message translates to:
  /// **'Bütün modellər'**
  String get catalogAllModels;

  /// No description provided for @listingModelMatched.
  ///
  /// In az, this message translates to:
  /// **'{model} bu qrupdadır'**
  String listingModelMatched(String model);

  /// No description provided for @catalogFilterPriceRange.
  ///
  /// In az, this message translates to:
  /// **'Qiymət (₼)'**
  String get catalogFilterPriceRange;

  /// No description provided for @catalogFilterYearRange.
  ///
  /// In az, this message translates to:
  /// **'İl'**
  String get catalogFilterYearRange;

  /// No description provided for @catalogFilterPriceLabel.
  ///
  /// In az, this message translates to:
  /// **'Qiymət'**
  String get catalogFilterPriceLabel;

  /// No description provided for @catalogFilterYearLabel.
  ///
  /// In az, this message translates to:
  /// **'Buraxılış ili'**
  String get catalogFilterYearLabel;

  /// No description provided for @catalogApplyFilter.
  ///
  /// In az, this message translates to:
  /// **'Axtar'**
  String get catalogApplyFilter;

  /// No description provided for @catalogClearFilter.
  ///
  /// In az, this message translates to:
  /// **'Təmizlə'**
  String get catalogClearFilter;

  /// No description provided for @catalogFilterClearAll.
  ///
  /// In az, this message translates to:
  /// **'Filtrləri təmizlə'**
  String get catalogFilterClearAll;

  /// No description provided for @catalogFilterSectionMain.
  ///
  /// In az, this message translates to:
  /// **'Əsas'**
  String get catalogFilterSectionMain;

  /// No description provided for @catalogFilterSectionSpecs.
  ///
  /// In az, this message translates to:
  /// **'Xüsusiyyətlər'**
  String get catalogFilterSectionSpecs;

  /// No description provided for @catalogFilterAnyCity.
  ///
  /// In az, this message translates to:
  /// **'Bütün şəhərlər'**
  String get catalogFilterAnyCity;

  /// No description provided for @catalogFilterAdvancedMore.
  ///
  /// In az, this message translates to:
  /// **'Ətraflı axtarış'**
  String get catalogFilterAdvancedMore;

  /// No description provided for @catalogFilterShowCompact.
  ///
  /// In az, this message translates to:
  /// **'Yığcam göstər'**
  String get catalogFilterShowCompact;

  /// No description provided for @catalogFilterAvailability.
  ///
  /// In az, this message translates to:
  /// **'Mövcudluq'**
  String get catalogFilterAvailability;

  /// No description provided for @catalogAvailabilityInStock.
  ///
  /// In az, this message translates to:
  /// **'Satışdadır'**
  String get catalogAvailabilityInStock;

  /// No description provided for @catalogAvailabilityByOrder.
  ///
  /// In az, this message translates to:
  /// **'Sifarişlə'**
  String get catalogAvailabilityByOrder;

  /// No description provided for @catalogFilterSectionTech.
  ///
  /// In az, this message translates to:
  /// **'Texniki parametrlər'**
  String get catalogFilterSectionTech;

  /// No description provided for @catalogFilterSectionHistory.
  ///
  /// In az, this message translates to:
  /// **'Vəziyyət'**
  String get catalogFilterSectionHistory;

  /// No description provided for @catalogFilterSectionOther.
  ///
  /// In az, this message translates to:
  /// **'Digər'**
  String get catalogFilterSectionOther;

  /// No description provided for @catalogConditionAll.
  ///
  /// In az, this message translates to:
  /// **'Hamısı'**
  String get catalogConditionAll;

  /// No description provided for @catalogConditionNew.
  ///
  /// In az, this message translates to:
  /// **'Yeni'**
  String get catalogConditionNew;

  /// No description provided for @catalogConditionUsed.
  ///
  /// In az, this message translates to:
  /// **'İşlənmiş'**
  String get catalogConditionUsed;

  /// No description provided for @catalogFuelGasoline.
  ///
  /// In az, this message translates to:
  /// **'Benzin'**
  String get catalogFuelGasoline;

  /// No description provided for @catalogFuelDiesel.
  ///
  /// In az, this message translates to:
  /// **'Dizel'**
  String get catalogFuelDiesel;

  /// No description provided for @catalogFuelElectric.
  ///
  /// In az, this message translates to:
  /// **'Elektrik'**
  String get catalogFuelElectric;

  /// No description provided for @catalogFuelHybrid.
  ///
  /// In az, this message translates to:
  /// **'Hibrid'**
  String get catalogFuelHybrid;

  /// No description provided for @catalogFuelPlugInHybrid.
  ///
  /// In az, this message translates to:
  /// **'Plug-in hibrid'**
  String get catalogFuelPlugInHybrid;

  /// No description provided for @catalogFuelLpg.
  ///
  /// In az, this message translates to:
  /// **'Qaz (LPG)'**
  String get catalogFuelLpg;

  /// No description provided for @catalogFuelCng.
  ///
  /// In az, this message translates to:
  /// **'CNG'**
  String get catalogFuelCng;

  /// No description provided for @catalogTransmissionManual.
  ///
  /// In az, this message translates to:
  /// **'Mexaniki'**
  String get catalogTransmissionManual;

  /// No description provided for @catalogTransmissionAutomatic.
  ///
  /// In az, this message translates to:
  /// **'Avtomat'**
  String get catalogTransmissionAutomatic;

  /// No description provided for @catalogTransmissionCvt.
  ///
  /// In az, this message translates to:
  /// **'Variator'**
  String get catalogTransmissionCvt;

  /// No description provided for @catalogTransmissionSemiAutomatic.
  ///
  /// In az, this message translates to:
  /// **'Yarıavtomat'**
  String get catalogTransmissionSemiAutomatic;

  /// No description provided for @catalogBodySedan.
  ///
  /// In az, this message translates to:
  /// **'Sedan'**
  String get catalogBodySedan;

  /// No description provided for @catalogBodyHatchback.
  ///
  /// In az, this message translates to:
  /// **'Hetçbek'**
  String get catalogBodyHatchback;

  /// No description provided for @catalogBodyWagon.
  ///
  /// In az, this message translates to:
  /// **'Universal'**
  String get catalogBodyWagon;

  /// No description provided for @catalogBodyCoupe.
  ///
  /// In az, this message translates to:
  /// **'Kupe'**
  String get catalogBodyCoupe;

  /// No description provided for @catalogBodyCabrio.
  ///
  /// In az, this message translates to:
  /// **'Kabriolet'**
  String get catalogBodyCabrio;

  /// No description provided for @catalogBodySuv.
  ///
  /// In az, this message translates to:
  /// **'Offroader / SUV'**
  String get catalogBodySuv;

  /// No description provided for @catalogBodyPickup.
  ///
  /// In az, this message translates to:
  /// **'Pikap'**
  String get catalogBodyPickup;

  /// No description provided for @catalogBodyMinivan.
  ///
  /// In az, this message translates to:
  /// **'Minivan'**
  String get catalogBodyMinivan;

  /// No description provided for @catalogBodyMicrobus.
  ///
  /// In az, this message translates to:
  /// **'Mikroavtobus'**
  String get catalogBodyMicrobus;

  /// No description provided for @catalogBodyVan.
  ///
  /// In az, this message translates to:
  /// **'Furqon'**
  String get catalogBodyVan;

  /// No description provided for @catalogFilterMileageRange.
  ///
  /// In az, this message translates to:
  /// **'Yürüş (km)'**
  String get catalogFilterMileageRange;

  /// No description provided for @catalogFilterEngineRange.
  ///
  /// In az, this message translates to:
  /// **'Mühərrik həcmi (sm³)'**
  String get catalogFilterEngineRange;

  /// No description provided for @catalogFilterPowerRange.
  ///
  /// In az, this message translates to:
  /// **'Güc (a.g.)'**
  String get catalogFilterPowerRange;

  /// No description provided for @catalogFilterFrom.
  ///
  /// In az, this message translates to:
  /// **'min'**
  String get catalogFilterFrom;

  /// No description provided for @catalogFilterTo.
  ///
  /// In az, this message translates to:
  /// **'maks'**
  String get catalogFilterTo;

  /// No description provided for @catalogFilterFuelType.
  ///
  /// In az, this message translates to:
  /// **'Yanacaq növü'**
  String get catalogFilterFuelType;

  /// No description provided for @catalogFilterTransmission.
  ///
  /// In az, this message translates to:
  /// **'Ötürücü qutusu'**
  String get catalogFilterTransmission;

  /// No description provided for @catalogFilterDrivetrain.
  ///
  /// In az, this message translates to:
  /// **'Ötürücü'**
  String get catalogFilterDrivetrain;

  /// No description provided for @catalogFilterColor.
  ///
  /// In az, this message translates to:
  /// **'Rəng'**
  String get catalogFilterColor;

  /// No description provided for @catalogFilterDoors.
  ///
  /// In az, this message translates to:
  /// **'Qapı sayı'**
  String get catalogFilterDoors;

  /// No description provided for @catalogFilterSeats.
  ///
  /// In az, this message translates to:
  /// **'Yer sayı'**
  String get catalogFilterSeats;

  /// No description provided for @catalogFilterMarket.
  ///
  /// In az, this message translates to:
  /// **'Bazar'**
  String get catalogFilterMarket;

  /// No description provided for @catalogFilterBodyType.
  ///
  /// In az, this message translates to:
  /// **'Ban növü'**
  String get catalogFilterBodyType;

  /// No description provided for @catalogFilterCondition.
  ///
  /// In az, this message translates to:
  /// **'Vəziyyət'**
  String get catalogFilterCondition;

  /// No description provided for @catalogFilterLocation.
  ///
  /// In az, this message translates to:
  /// **'Şəhər'**
  String get catalogFilterLocation;

  /// No description provided for @catalogFilterCredit.
  ///
  /// In az, this message translates to:
  /// **'Kredit'**
  String get catalogFilterCredit;

  /// No description provided for @catalogFilterBarter.
  ///
  /// In az, this message translates to:
  /// **'Barter'**
  String get catalogFilterBarter;

  /// No description provided for @catalogFilterNoHit.
  ///
  /// In az, this message translates to:
  /// **'Zərbəsiz'**
  String get catalogFilterNoHit;

  /// No description provided for @catalogFilterNoPainted.
  ///
  /// In az, this message translates to:
  /// **'Rənglənməmiş'**
  String get catalogFilterNoPainted;

  /// No description provided for @catalogFilterNoForParts.
  ///
  /// In az, this message translates to:
  /// **'Ehtiyat hissəsi üçün deyil'**
  String get catalogFilterNoForParts;

  /// No description provided for @catalogFilterVinVerified.
  ///
  /// In az, this message translates to:
  /// **'VIN yoxlanılıb'**
  String get catalogFilterVinVerified;

  /// No description provided for @catalogFilterSellerType.
  ///
  /// In az, this message translates to:
  /// **'Satıcı'**
  String get catalogFilterSellerType;

  /// No description provided for @catalogFilterSellerAll.
  ///
  /// In az, this message translates to:
  /// **'Hamısı'**
  String get catalogFilterSellerAll;

  /// No description provided for @catalogFilterSellerDealer.
  ///
  /// In az, this message translates to:
  /// **'Salon'**
  String get catalogFilterSellerDealer;

  /// No description provided for @catalogFilterSellerPrivate.
  ///
  /// In az, this message translates to:
  /// **'Şəxsi'**
  String get catalogFilterSellerPrivate;

  /// No description provided for @catalogFilterSort.
  ///
  /// In az, this message translates to:
  /// **'Sıralama'**
  String get catalogFilterSort;

  /// No description provided for @catalogFilterExtras.
  ///
  /// In az, this message translates to:
  /// **'Avadanlıq'**
  String get catalogFilterExtras;

  /// No description provided for @catalogFilterId.
  ///
  /// In az, this message translates to:
  /// **'Elan ID'**
  String get catalogFilterId;

  /// No description provided for @catalogFilterSuggestLoading.
  ///
  /// In az, this message translates to:
  /// **'Axtarılır…'**
  String get catalogFilterSuggestLoading;

  /// No description provided for @catalogFilterSuggestEmpty.
  ///
  /// In az, this message translates to:
  /// **'Nəticə yoxdur'**
  String get catalogFilterSuggestEmpty;

  /// No description provided for @catalogFilterPopularMakes.
  ///
  /// In az, this message translates to:
  /// **'Populyar markalar'**
  String get catalogFilterPopularMakes;

  /// No description provided for @catalogBadgeAccidentDamaged.
  ///
  /// In az, this message translates to:
  /// **'Qəzalı'**
  String get catalogBadgeAccidentDamaged;

  /// No description provided for @catalogBadgeAvailableByOrder.
  ///
  /// In az, this message translates to:
  /// **'Sifarişlə'**
  String get catalogBadgeAvailableByOrder;

  /// No description provided for @catalogBadgeSalon.
  ///
  /// In az, this message translates to:
  /// **'Salon'**
  String get catalogBadgeSalon;

  /// No description provided for @catalogBadgeOfficial.
  ///
  /// In az, this message translates to:
  /// **'Rəsmi'**
  String get catalogBadgeOfficial;

  /// No description provided for @catalogBadgeBarter.
  ///
  /// In az, this message translates to:
  /// **'Barter mümkündür'**
  String get catalogBadgeBarter;

  /// No description provided for @catalogBadgeCredit.
  ///
  /// In az, this message translates to:
  /// **'Kreditlə'**
  String get catalogBadgeCredit;

  /// No description provided for @catalogBadgeVin.
  ///
  /// In az, this message translates to:
  /// **'VİN'**
  String get catalogBadgeVin;

  /// No description provided for @catalogPriceApproxAzn.
  ///
  /// In az, this message translates to:
  /// **'≈ {price}'**
  String catalogPriceApproxAzn(String price);

  /// No description provided for @catalogYearSuffix.
  ///
  /// In az, this message translates to:
  /// **'il'**
  String get catalogYearSuffix;

  /// No description provided for @catalogResultsCount.
  ///
  /// In az, this message translates to:
  /// **'{count} elan tapıldı'**
  String catalogResultsCount(int count);

  /// No description provided for @catalogPriceOnRequest.
  ///
  /// In az, this message translates to:
  /// **'Qiymət razılaşma ilə'**
  String get catalogPriceOnRequest;

  /// No description provided for @catalogMileage.
  ///
  /// In az, this message translates to:
  /// **'{value} km'**
  String catalogMileage(String value);

  /// No description provided for @detailTitle.
  ///
  /// In az, this message translates to:
  /// **'Elan detalları'**
  String get detailTitle;

  /// No description provided for @detailListingIdShort.
  ///
  /// In az, this message translates to:
  /// **'№ {id}'**
  String detailListingIdShort(int id);

  /// No description provided for @detailListingIdCopy.
  ///
  /// In az, this message translates to:
  /// **'Elan nömrəsini kopyala'**
  String get detailListingIdCopy;

  /// No description provided for @detailListingIdCopied.
  ///
  /// In az, this message translates to:
  /// **'Elan nömrəsi kopyalandı'**
  String get detailListingIdCopied;

  /// No description provided for @detailYearSuffix.
  ///
  /// In az, this message translates to:
  /// **'il'**
  String get detailYearSuffix;

  /// No description provided for @detailKmUnit.
  ///
  /// In az, this message translates to:
  /// **'km'**
  String get detailKmUnit;

  /// No description provided for @detailDescription.
  ///
  /// In az, this message translates to:
  /// **'Təsvir'**
  String get detailDescription;

  /// No description provided for @detailSpecifications.
  ///
  /// In az, this message translates to:
  /// **'Xüsusiyyətlər'**
  String get detailSpecifications;

  /// No description provided for @catalogSimilarListings.
  ///
  /// In az, this message translates to:
  /// **'Oxşar elanlar'**
  String get catalogSimilarListings;

  /// No description provided for @detailSeller.
  ///
  /// In az, this message translates to:
  /// **'Satıcı'**
  String get detailSeller;

  /// No description provided for @detailEstimatedPrice.
  ///
  /// In az, this message translates to:
  /// **'Təxmin edilən qiymət'**
  String get detailEstimatedPrice;

  /// No description provided for @detailOfficialOrderNotice.
  ///
  /// In az, this message translates to:
  /// **'Stokda yoxdur. Rəsmi nümayəndəlik tərəfindən sifarişlə gətirilir.'**
  String get detailOfficialOrderNotice;

  /// No description provided for @detailOrderNotice.
  ///
  /// In az, this message translates to:
  /// **'Stokda yoxdur. Sifarişlə gətirilir.'**
  String get detailOrderNotice;

  /// No description provided for @detailCustomsIncluded.
  ///
  /// In az, this message translates to:
  /// **'Gömrük rüsumu daxildir'**
  String get detailCustomsIncluded;

  /// No description provided for @detailCustomsNotIncluded.
  ///
  /// In az, this message translates to:
  /// **'Gömrük rüsumu daxil deyil'**
  String get detailCustomsNotIncluded;

  /// No description provided for @detailSellerPrivateFallback.
  ///
  /// In az, this message translates to:
  /// **'Fərdi'**
  String get detailSellerPrivateFallback;

  /// No description provided for @detailVerifiedDealer.
  ///
  /// In az, this message translates to:
  /// **'Doğrulanmış diler'**
  String get detailVerifiedDealer;

  /// No description provided for @detailOfficialDistributor.
  ///
  /// In az, this message translates to:
  /// **'Rəsmi nümayəndə'**
  String get detailOfficialDistributor;

  /// No description provided for @dealerCardCta.
  ///
  /// In az, this message translates to:
  /// **'Daha ətraflı'**
  String get dealerCardCta;

  /// No description provided for @dealerProfileTitle.
  ///
  /// In az, this message translates to:
  /// **'Diler profili'**
  String get dealerProfileTitle;

  /// No description provided for @dealerDirectoryTitle.
  ///
  /// In az, this message translates to:
  /// **'Avtosalonlar'**
  String get dealerDirectoryTitle;

  /// No description provided for @dealerDirectorySearchHint.
  ///
  /// In az, this message translates to:
  /// **'Salon axtar'**
  String get dealerDirectorySearchHint;

  /// No description provided for @autoServicesTitle.
  ///
  /// In az, this message translates to:
  /// **'Salonlar'**
  String get autoServicesTitle;

  /// No description provided for @autoServicesBannerTitle.
  ///
  /// In az, this message translates to:
  /// **'Avtosalonunuzu Avtoline-da açın'**
  String get autoServicesBannerTitle;

  /// No description provided for @autoServicesBannerDesc.
  ///
  /// In az, this message translates to:
  /// **'Pulsuz avtosalon səhifəsi: bütün stok elanlarınız bir yerdə, minlərlə alıcının qarşısında.'**
  String get autoServicesBannerDesc;

  /// No description provided for @autoServicesCreatePage.
  ///
  /// In az, this message translates to:
  /// **'Avtosalon yarat'**
  String get autoServicesCreatePage;

  /// No description provided for @dealerDirectoryEmptyTitle.
  ///
  /// In az, this message translates to:
  /// **'Salon tapılmadı'**
  String get dealerDirectoryEmptyTitle;

  /// No description provided for @dealerDirectoryErrorTitle.
  ///
  /// In az, this message translates to:
  /// **'Salonları yükləmək mümkün olmadı'**
  String get dealerDirectoryErrorTitle;

  /// No description provided for @dealerListingsCount.
  ///
  /// In az, this message translates to:
  /// **'{count} elan'**
  String dealerListingsCount(int count);

  /// No description provided for @dealerActiveListingsCount.
  ///
  /// In az, this message translates to:
  /// **'{count} aktiv elan'**
  String dealerActiveListingsCount(int count);

  /// No description provided for @dealerListingsSectionTitle.
  ///
  /// In az, this message translates to:
  /// **'Elanlar'**
  String get dealerListingsSectionTitle;

  /// No description provided for @dealerMakesAll.
  ///
  /// In az, this message translates to:
  /// **'Hamısı'**
  String get dealerMakesAll;

  /// No description provided for @dealerListingsLoadError.
  ///
  /// In az, this message translates to:
  /// **'Elanları yükləmək mümkün olmadı'**
  String get dealerListingsLoadError;

  /// No description provided for @dealerNoListings.
  ///
  /// In az, this message translates to:
  /// **'Hazırda aktiv elan yoxdur'**
  String get dealerNoListings;

  /// No description provided for @detailYear.
  ///
  /// In az, this message translates to:
  /// **'Buraxılış ili'**
  String get detailYear;

  /// No description provided for @detailMileage.
  ///
  /// In az, this message translates to:
  /// **'Yürüş'**
  String get detailMileage;

  /// No description provided for @detailFuel.
  ///
  /// In az, this message translates to:
  /// **'Yanacaq'**
  String get detailFuel;

  /// No description provided for @detailTransmission.
  ///
  /// In az, this message translates to:
  /// **'Sürətlər qutusu'**
  String get detailTransmission;

  /// No description provided for @detailBodyType.
  ///
  /// In az, this message translates to:
  /// **'Ban növü'**
  String get detailBodyType;

  /// No description provided for @detailEngine.
  ///
  /// In az, this message translates to:
  /// **'Mühərrik'**
  String get detailEngine;

  /// No description provided for @detailHorsepower.
  ///
  /// In az, this message translates to:
  /// **'At gücü'**
  String get detailHorsepower;

  /// No description provided for @detailColor.
  ///
  /// In az, this message translates to:
  /// **'Rəng'**
  String get detailColor;

  /// No description provided for @detailLocation.
  ///
  /// In az, this message translates to:
  /// **'Məkan'**
  String get detailLocation;

  /// No description provided for @detailCondition.
  ///
  /// In az, this message translates to:
  /// **'Vəziyyət'**
  String get detailCondition;

  /// No description provided for @detailHasHit.
  ///
  /// In az, this message translates to:
  /// **'Zərbə olub'**
  String get detailHasHit;

  /// No description provided for @detailAccidentDamaged.
  ///
  /// In az, this message translates to:
  /// **'Qəzalı'**
  String get detailAccidentDamaged;

  /// No description provided for @detailPainted.
  ///
  /// In az, this message translates to:
  /// **'Rənglənib'**
  String get detailPainted;

  /// No description provided for @detailForParts.
  ///
  /// In az, this message translates to:
  /// **'Ehtiyat hissəsi üçün'**
  String get detailForParts;

  /// No description provided for @detailDoors.
  ///
  /// In az, this message translates to:
  /// **'Qapı sayı'**
  String get detailDoors;

  /// No description provided for @detailSeats.
  ///
  /// In az, this message translates to:
  /// **'Yer sayı'**
  String get detailSeats;

  /// No description provided for @detailDrivetrain.
  ///
  /// In az, this message translates to:
  /// **'Ban tipi'**
  String get detailDrivetrain;

  /// No description provided for @detailMarket.
  ///
  /// In az, this message translates to:
  /// **'Bazar'**
  String get detailMarket;

  /// No description provided for @detailYes.
  ///
  /// In az, this message translates to:
  /// **'Bəli'**
  String get detailYes;

  /// No description provided for @detailNo.
  ///
  /// In az, this message translates to:
  /// **'Xeyr'**
  String get detailNo;

  /// No description provided for @detailExtras.
  ///
  /// In az, this message translates to:
  /// **'Əlavələr'**
  String get detailExtras;

  /// No description provided for @detailCreditAvailable.
  ///
  /// In az, this message translates to:
  /// **'Kredit mümkündür'**
  String get detailCreditAvailable;

  /// No description provided for @detailBarterPossible.
  ///
  /// In az, this message translates to:
  /// **'Barter mümkündür'**
  String get detailBarterPossible;

  /// No description provided for @detailVinVerified.
  ///
  /// In az, this message translates to:
  /// **'VIN yoxlanılıb'**
  String get detailVinVerified;

  /// No description provided for @detailForPartsWarning.
  ///
  /// In az, this message translates to:
  /// **'Ehtiyat hissəsi üçün satılır'**
  String get detailForPartsWarning;

  /// No description provided for @detailSafetyDepositWarning.
  ///
  /// In az, this message translates to:
  /// **'Avtomobilə baxış keçirmədən beh verməyin.'**
  String get detailSafetyDepositWarning;

  /// No description provided for @detailSoldBanner.
  ///
  /// In az, this message translates to:
  /// **'Bu elan satılıb'**
  String get detailSoldBanner;

  /// No description provided for @detailSoldContactUnavailable.
  ///
  /// In az, this message translates to:
  /// **'Satılmış elanla əlaqə saxlamaq mümkün deyil.'**
  String get detailSoldContactUnavailable;

  /// No description provided for @detailViewCount.
  ///
  /// In az, this message translates to:
  /// **'{count} baxış'**
  String detailViewCount(int count);

  /// No description provided for @detailPublishedAt.
  ///
  /// In az, this message translates to:
  /// **'Dərc olunub'**
  String get detailPublishedAt;

  /// No description provided for @dateToday.
  ///
  /// In az, this message translates to:
  /// **'Bu gün'**
  String get dateToday;

  /// No description provided for @dateYesterday.
  ///
  /// In az, this message translates to:
  /// **'Dünən'**
  String get dateYesterday;

  /// No description provided for @listingCardTodayAt.
  ///
  /// In az, this message translates to:
  /// **'bugün {time}'**
  String listingCardTodayAt(String time);

  /// No description provided for @listingCardYesterdayAt.
  ///
  /// In az, this message translates to:
  /// **'dünən {time}'**
  String listingCardYesterdayAt(String time);

  /// No description provided for @detailNoDescription.
  ///
  /// In az, this message translates to:
  /// **'Təsvir əlavə edilməyib'**
  String get detailNoDescription;

  /// No description provided for @detailRevealPhone.
  ///
  /// In az, this message translates to:
  /// **'Telefonu göstər'**
  String get detailRevealPhone;

  /// No description provided for @detailCall.
  ///
  /// In az, this message translates to:
  /// **'Zəng et'**
  String get detailCall;

  /// No description provided for @detailCallPhone.
  ///
  /// In az, this message translates to:
  /// **'{phone} nömrəsinə zəng et'**
  String detailCallPhone(String phone);

  /// No description provided for @detailPhoneError.
  ///
  /// In az, this message translates to:
  /// **'Telefon nömrəsini göstərmək mümkün olmadı.'**
  String get detailPhoneError;

  /// No description provided for @detailPhoneCallError.
  ///
  /// In az, this message translates to:
  /// **'Zəng ekranını açmaq mümkün olmadı.'**
  String get detailPhoneCallError;

  /// No description provided for @detailPhoneRateLimited.
  ///
  /// In az, this message translates to:
  /// **'Çox sayda sorğu göndərildi. Bir qədər sonra yenidən yoxlayın.'**
  String get detailPhoneRateLimited;

  /// No description provided for @detailSellerInfo.
  ///
  /// In az, this message translates to:
  /// **'Satıcı haqqında'**
  String get detailSellerInfo;

  /// No description provided for @detailSellerDetails.
  ///
  /// In az, this message translates to:
  /// **'Satıcı məlumatları'**
  String get detailSellerDetails;

  /// No description provided for @detailSellerMemberSinceLabel.
  ///
  /// In az, this message translates to:
  /// **'SAYTDA'**
  String get detailSellerMemberSinceLabel;

  /// No description provided for @detailSellerMemberSinceValue.
  ///
  /// In az, this message translates to:
  /// **'{year}-ci ildən'**
  String detailSellerMemberSinceValue(String year);

  /// No description provided for @detailActiveListingsLabel.
  ///
  /// In az, this message translates to:
  /// **'AKTİV ELANLAR'**
  String get detailActiveListingsLabel;

  /// No description provided for @detailActiveListingsValue.
  ///
  /// In az, this message translates to:
  /// **'{count} Avtomobil'**
  String detailActiveListingsValue(int count);

  /// No description provided for @detailChooseContactMethod.
  ///
  /// In az, this message translates to:
  /// **'Əlaqə üsulunu seçin'**
  String get detailChooseContactMethod;

  /// No description provided for @detailWhatsappWrite.
  ///
  /// In az, this message translates to:
  /// **'WhatsApp-da yazın'**
  String get detailWhatsappWrite;

  /// No description provided for @detailSendMessage.
  ///
  /// In az, this message translates to:
  /// **'Mesajı göndər'**
  String get detailSendMessage;

  /// No description provided for @detailMessageAbout.
  ///
  /// In az, this message translates to:
  /// **'Sorğu elan haqqında:'**
  String get detailMessageAbout;

  /// No description provided for @detailMessageTemplate.
  ///
  /// In az, this message translates to:
  /// **'Salam, {title} elanı hələ də aktivdir? Qiymətdə razılaşmaq olar?'**
  String detailMessageTemplate(String title);

  /// No description provided for @detailShare.
  ///
  /// In az, this message translates to:
  /// **'Elanı paylaş'**
  String get detailShare;

  /// No description provided for @detailShareError.
  ///
  /// In az, this message translates to:
  /// **'Paylaşma panelini açmaq mümkün olmadı.'**
  String get detailShareError;

  /// No description provided for @detailReportAction.
  ///
  /// In az, this message translates to:
  /// **'Elanı şikayət et'**
  String get detailReportAction;

  /// No description provided for @detailReportAlreadyReported.
  ///
  /// In az, this message translates to:
  /// **'Siz bu elanı artıq şikayət etmisiniz'**
  String get detailReportAlreadyReported;

  /// No description provided for @detailReportReasonLabel.
  ///
  /// In az, this message translates to:
  /// **'Şikayət səbəbi'**
  String get detailReportReasonLabel;

  /// No description provided for @detailReportReasonRequired.
  ///
  /// In az, this message translates to:
  /// **'Zəhmət olmasa səbəb seçin'**
  String get detailReportReasonRequired;

  /// No description provided for @detailReportReasonSpam.
  ///
  /// In az, this message translates to:
  /// **'Spam / reklam'**
  String get detailReportReasonSpam;

  /// No description provided for @detailReportReasonMisleadingPrice.
  ///
  /// In az, this message translates to:
  /// **'Qiymət aldadıcıdır'**
  String get detailReportReasonMisleadingPrice;

  /// No description provided for @detailReportReasonAlreadySold.
  ///
  /// In az, this message translates to:
  /// **'Artıq satılıb'**
  String get detailReportReasonAlreadySold;

  /// No description provided for @detailReportReasonFraud.
  ///
  /// In az, this message translates to:
  /// **'Fırıldaqçılıq şübhəsi'**
  String get detailReportReasonFraud;

  /// No description provided for @detailReportReasonInappropriateContent.
  ///
  /// In az, this message translates to:
  /// **'Uyğunsuz məzmun'**
  String get detailReportReasonInappropriateContent;

  /// No description provided for @detailReportReasonDuplicateListing.
  ///
  /// In az, this message translates to:
  /// **'Dublikat elan'**
  String get detailReportReasonDuplicateListing;

  /// No description provided for @detailReportReasonWrongCategory.
  ///
  /// In az, this message translates to:
  /// **'Yanlış kateqoriya'**
  String get detailReportReasonWrongCategory;

  /// No description provided for @detailReportReasonOther.
  ///
  /// In az, this message translates to:
  /// **'Digər'**
  String get detailReportReasonOther;

  /// No description provided for @detailReportPlaceholder.
  ///
  /// In az, this message translates to:
  /// **'Problemi qısaca izah edin...'**
  String get detailReportPlaceholder;

  /// No description provided for @detailReportPlaceholderOptional.
  ///
  /// In az, this message translates to:
  /// **'Əlavə izahat (istəyə bağlı)...'**
  String get detailReportPlaceholderOptional;

  /// No description provided for @detailReportMessageRequired.
  ///
  /// In az, this message translates to:
  /// **'Zəhmət olmasa qısa izahat yazın'**
  String get detailReportMessageRequired;

  /// No description provided for @detailReportSubmit.
  ///
  /// In az, this message translates to:
  /// **'Göndər'**
  String get detailReportSubmit;

  /// No description provided for @detailReportSuccessTitle.
  ///
  /// In az, this message translates to:
  /// **'Şikayətiniz göndərildi'**
  String get detailReportSuccessTitle;

  /// No description provided for @detailReportSuccessHint.
  ///
  /// In az, this message translates to:
  /// **'Təşəkkür edirik, ən qısa zamanda araşdıracağıq.'**
  String get detailReportSuccessHint;

  /// No description provided for @detailReportError.
  ///
  /// In az, this message translates to:
  /// **'Şikayət göndərilmədi. Yenidən cəhd edin.'**
  String get detailReportError;

  /// No description provided for @detailReportAlreadyReportedError.
  ///
  /// In az, this message translates to:
  /// **'Siz bu elanı artıq şikayət etmisiniz'**
  String get detailReportAlreadyReportedError;

  /// No description provided for @authSignIn.
  ///
  /// In az, this message translates to:
  /// **'Daxil ol'**
  String get authSignIn;

  /// No description provided for @authSignInRequired.
  ///
  /// In az, this message translates to:
  /// **'Davam etmək üçün hesabınıza daxil olun.'**
  String get authSignInRequired;

  /// No description provided for @navHome.
  ///
  /// In az, this message translates to:
  /// **'Ana səhifə'**
  String get navHome;

  /// No description provided for @navBottomCreate.
  ///
  /// In az, this message translates to:
  /// **'Yeni elan'**
  String get navBottomCreate;

  /// No description provided for @navMenu.
  ///
  /// In az, this message translates to:
  /// **'Menyu'**
  String get navMenu;

  /// No description provided for @authTitle.
  ///
  /// In az, this message translates to:
  /// **'Hesaba giriş'**
  String get authTitle;

  /// No description provided for @authPhoneHeadline.
  ///
  /// In az, this message translates to:
  /// **'Mobil nömrənizi daxil edin'**
  String get authPhoneHeadline;

  /// No description provided for @authCodeHeadline.
  ///
  /// In az, this message translates to:
  /// **'SMS kodunu təsdiqləyin'**
  String get authCodeHeadline;

  /// No description provided for @authDescription.
  ///
  /// In az, this message translates to:
  /// **'Hesabınıza təhlükəsiz giriş üçün birdəfəlik SMS kodu göndərəcəyik.'**
  String get authDescription;

  /// No description provided for @authPhoneLabel.
  ///
  /// In az, this message translates to:
  /// **'Mobil nömrə'**
  String get authPhoneLabel;

  /// No description provided for @authPhoneInvalid.
  ///
  /// In az, this message translates to:
  /// **'Düzgün mobil nömrə daxil edin.'**
  String get authPhoneInvalid;

  /// No description provided for @authSendCode.
  ///
  /// In az, this message translates to:
  /// **'Kodu göndər'**
  String get authSendCode;

  /// No description provided for @authCodeSent.
  ///
  /// In az, this message translates to:
  /// **'Kod {phone} nömrəsinə göndərildi.'**
  String authCodeSent(String phone);

  /// No description provided for @authChangePhone.
  ///
  /// In az, this message translates to:
  /// **'Nömrəni dəyiş'**
  String get authChangePhone;

  /// No description provided for @authResendCode.
  ///
  /// In az, this message translates to:
  /// **'Kodu yenidən göndər'**
  String get authResendCode;

  /// No description provided for @authCodeLabel.
  ///
  /// In az, this message translates to:
  /// **'6 rəqəmli kod'**
  String get authCodeLabel;

  /// No description provided for @authCodeInvalid.
  ///
  /// In az, this message translates to:
  /// **'6 rəqəmli kodu tam daxil edin.'**
  String get authCodeInvalid;

  /// No description provided for @authVerify.
  ///
  /// In az, this message translates to:
  /// **'Təsdiqlə'**
  String get authVerify;

  /// No description provided for @authOtpInvalid.
  ///
  /// In az, this message translates to:
  /// **'Kod yanlışdır. Yenidən yoxlayın.'**
  String get authOtpInvalid;

  /// No description provided for @authOtpExpired.
  ///
  /// In az, this message translates to:
  /// **'Kodun vaxtı keçib. Yeni kod tələb edin.'**
  String get authOtpExpired;

  /// No description provided for @authOtpLimit.
  ///
  /// In az, this message translates to:
  /// **'Kod cəhdlərinin limiti bitib. Yeni kod tələb edin.'**
  String get authOtpLimit;

  /// No description provided for @authOtpRateLimit.
  ///
  /// In az, this message translates to:
  /// **'Çox sayda sorğu göndərildi. Bir qədər gözləyin.'**
  String get authOtpRateLimit;

  /// No description provided for @authUnexpectedError.
  ///
  /// In az, this message translates to:
  /// **'Giriş zamanı xəta baş verdi. Yenidən yoxlayın.'**
  String get authUnexpectedError;

  /// No description provided for @authAccountDisabled.
  ///
  /// In az, this message translates to:
  /// **'Hesab deaktiv edilib'**
  String get authAccountDisabled;

  /// No description provided for @authSmsUnavailable.
  ///
  /// In az, this message translates to:
  /// **'SMS göndərilmədi. Bir az sonra cəhd edin.'**
  String get authSmsUnavailable;

  /// No description provided for @authDismiss.
  ///
  /// In az, this message translates to:
  /// **'Bağla'**
  String get authDismiss;

  /// No description provided for @authLogout.
  ///
  /// In az, this message translates to:
  /// **'Çıxış et'**
  String get authLogout;

  /// No description provided for @authSignedInAs.
  ///
  /// In az, this message translates to:
  /// **'{phone} nömrəsi ilə daxil olmusunuz'**
  String authSignedInAs(String phone);

  /// No description provided for @favoritesAdd.
  ///
  /// In az, this message translates to:
  /// **'Yadda saxla'**
  String get favoritesAdd;

  /// No description provided for @favoritesRemove.
  ///
  /// In az, this message translates to:
  /// **'Saxlanılanlardan sil'**
  String get favoritesRemove;

  /// No description provided for @favoritesUpdateError.
  ///
  /// In az, this message translates to:
  /// **'Saxlanılanlar yenilənmədi. Yenidən cəhd edin.'**
  String get favoritesUpdateError;

  /// No description provided for @favoritesTitle.
  ///
  /// In az, this message translates to:
  /// **'Saxlanılanlar'**
  String get favoritesTitle;

  /// No description provided for @favoritesErrorTitle.
  ///
  /// In az, this message translates to:
  /// **'Saxlanılanları yükləmək mümkün olmadı'**
  String get favoritesErrorTitle;

  /// No description provided for @favoritesEmptyTitle.
  ///
  /// In az, this message translates to:
  /// **'Saxlanılan elan yoxdur'**
  String get favoritesEmptyTitle;

  /// No description provided for @favoritesEmptyDescription.
  ///
  /// In az, this message translates to:
  /// **'Bəyəndiyiniz elanları saxlama düyməsinə toxunaraq buraya əlavə edə bilərsiniz.'**
  String get favoritesEmptyDescription;

  /// No description provided for @favoritesBrowseCatalog.
  ///
  /// In az, this message translates to:
  /// **'Kataloqa bax'**
  String get favoritesBrowseCatalog;

  /// No description provided for @inquiriesTitle.
  ///
  /// In az, this message translates to:
  /// **'Mesajlar'**
  String get inquiriesTitle;

  /// No description provided for @inquiriesErrorTitle.
  ///
  /// In az, this message translates to:
  /// **'Mesajları yükləmək mümkün olmadı'**
  String get inquiriesErrorTitle;

  /// No description provided for @inquiriesEmpty.
  ///
  /// In az, this message translates to:
  /// **'Hələ mesajınız yoxdur'**
  String get inquiriesEmpty;

  /// No description provided for @inquiriesMessageHint.
  ///
  /// In az, this message translates to:
  /// **'Mesajınızı yazın'**
  String get inquiriesMessageHint;

  /// No description provided for @inquiriesSend.
  ///
  /// In az, this message translates to:
  /// **'Göndər'**
  String get inquiriesSend;

  /// No description provided for @inquiriesSendError.
  ///
  /// In az, this message translates to:
  /// **'Mesaj göndərilmədi. Yenidən cəhd edin.'**
  String get inquiriesSendError;

  /// No description provided for @inquiriesContactSeller.
  ///
  /// In az, this message translates to:
  /// **'Satıcıya yaz'**
  String get inquiriesContactSeller;

  /// No description provided for @inquiriesMessageAction.
  ///
  /// In az, this message translates to:
  /// **'Mesaj'**
  String get inquiriesMessageAction;

  /// No description provided for @inquiriesViewListing.
  ///
  /// In az, this message translates to:
  /// **'Elana bax'**
  String get inquiriesViewListing;

  /// No description provided for @profileTitle.
  ///
  /// In az, this message translates to:
  /// **'Profil'**
  String get profileTitle;

  /// No description provided for @profileBusinessSection.
  ///
  /// In az, this message translates to:
  /// **'Biznes'**
  String get profileBusinessSection;

  /// No description provided for @profilePersonalSection.
  ///
  /// In az, this message translates to:
  /// **'Şəxsi profil'**
  String get profilePersonalSection;

  /// No description provided for @profilePhoneLocked.
  ///
  /// In az, this message translates to:
  /// **'Bu, hesaba giriş etdiyiniz nömrədir və dəyişdirilə bilməz.'**
  String get profilePhoneLocked;

  /// No description provided for @profileFirstName.
  ///
  /// In az, this message translates to:
  /// **'Ad'**
  String get profileFirstName;

  /// No description provided for @profileLastName.
  ///
  /// In az, this message translates to:
  /// **'Soyad'**
  String get profileLastName;

  /// No description provided for @profileEmail.
  ///
  /// In az, this message translates to:
  /// **'E-poçt'**
  String get profileEmail;

  /// No description provided for @profilePhone.
  ///
  /// In az, this message translates to:
  /// **'Mobil nömrə'**
  String get profilePhone;

  /// No description provided for @profileSave.
  ///
  /// In az, this message translates to:
  /// **'Dəyişiklikləri yadda saxla'**
  String get profileSave;

  /// No description provided for @profileSaved.
  ///
  /// In az, this message translates to:
  /// **'Profil məlumatları yeniləndi.'**
  String get profileSaved;

  /// No description provided for @profileNameTooLong.
  ///
  /// In az, this message translates to:
  /// **'Ad və soyad 80 simvoldan uzun ola bilməz.'**
  String get profileNameTooLong;

  /// No description provided for @profileNameInvalid.
  ///
  /// In az, this message translates to:
  /// **'Ad və soyadda uyğun olmayan simvollar var.'**
  String get profileNameInvalid;

  /// No description provided for @businessEntryTitle.
  ///
  /// In az, this message translates to:
  /// **'Avtosalon olun'**
  String get businessEntryTitle;

  /// No description provided for @businessEntryDescription.
  ///
  /// In az, this message translates to:
  /// **'Biznes hesabına keçib elan yerləşdirin.'**
  String get businessEntryDescription;

  /// No description provided for @businessTitle.
  ///
  /// In az, this message translates to:
  /// **'Biznes müraciyəti'**
  String get businessTitle;

  /// No description provided for @businessShowroomDesc.
  ///
  /// In az, this message translates to:
  /// **'Rəsmi diler deyilsinizsə qutunu boş buraxın.'**
  String get businessShowroomDesc;

  /// No description provided for @businessActivityLabel.
  ///
  /// In az, this message translates to:
  /// **'Fəaliyyət növü'**
  String get businessActivityLabel;

  /// No description provided for @businessActivityHint.
  ///
  /// In az, this message translates to:
  /// **'Fəaliyyət növü yalnız elan nişanına təsir edir. Təsdiqdən sonra profili doldurub dərc edirsiniz və dilerlər siyahısında görünürsünüz.'**
  String get businessActivityHint;

  /// No description provided for @businessActivityNoSalon.
  ///
  /// In az, this message translates to:
  /// **'Fiziki salonum yoxdur'**
  String get businessActivityNoSalon;

  /// No description provided for @businessTypeShowroom.
  ///
  /// In az, this message translates to:
  /// **'Avtosalon'**
  String get businessTypeShowroom;

  /// No description provided for @businessOfficialCheckbox.
  ///
  /// In az, this message translates to:
  /// **'Rəsmi nümayəndəyəm (Distributor)'**
  String get businessOfficialCheckbox;

  /// No description provided for @businessOfficialHint.
  ///
  /// In az, this message translates to:
  /// **'Bir və ya bir neçə markanın rəsmi təmsilçisisinizsə işarələyin. Təsdiqdən sonra yalnız seçdiyiniz markaların elanlarında Rəsmi görünəcək.'**
  String get businessOfficialHint;

  /// No description provided for @businessOfficialMakesLabel.
  ///
  /// In az, this message translates to:
  /// **'Rəsmi təmsil etdiyiniz markalar'**
  String get businessOfficialMakesLabel;

  /// No description provided for @multiSelectPlaceholder.
  ///
  /// In az, this message translates to:
  /// **'Seçin'**
  String get multiSelectPlaceholder;

  /// No description provided for @multiSelectCount.
  ///
  /// In az, this message translates to:
  /// **'{count} seçildi'**
  String multiSelectCount(int count);

  /// No description provided for @multiSelectConfirm.
  ///
  /// In az, this message translates to:
  /// **'Təsdiqlə'**
  String get multiSelectConfirm;

  /// No description provided for @multiSelectConfirmCount.
  ///
  /// In az, this message translates to:
  /// **'Təsdiqlə ({count})'**
  String multiSelectConfirmCount(int count);

  /// No description provided for @businessApplicantName.
  ///
  /// In az, this message translates to:
  /// **'Müraciət edən şəxsin adı'**
  String get businessApplicantName;

  /// No description provided for @businessTagline.
  ///
  /// In az, this message translates to:
  /// **'Qısa təsvir'**
  String get businessTagline;

  /// No description provided for @businessCompanyName.
  ///
  /// In az, this message translates to:
  /// **'Şirkət adı'**
  String get businessCompanyName;

  /// No description provided for @businessAddress.
  ///
  /// In az, this message translates to:
  /// **'Ünvan'**
  String get businessAddress;

  /// No description provided for @businessSectionApplicant.
  ///
  /// In az, this message translates to:
  /// **'Müraciət edən şəxs'**
  String get businessSectionApplicant;

  /// No description provided for @businessSectionBusiness.
  ///
  /// In az, this message translates to:
  /// **'Avtosalon məlumatları'**
  String get businessSectionBusiness;

  /// No description provided for @businessPhone.
  ///
  /// In az, this message translates to:
  /// **'Avtosalonun əlaqə nömrəsi'**
  String get businessPhone;

  /// No description provided for @businessSectionDetails.
  ///
  /// In az, this message translates to:
  /// **'Ətraflı məlumat'**
  String get businessSectionDetails;

  /// No description provided for @businessSectionDetailsHint.
  ///
  /// In az, this message translates to:
  /// **'İş saatları, təsvir, şəkillər'**
  String get businessSectionDetailsHint;

  /// No description provided for @businessRegNo.
  ///
  /// In az, this message translates to:
  /// **'Qeydiyyat nömrəsi'**
  String get businessRegNo;

  /// No description provided for @businessWebsite.
  ///
  /// In az, this message translates to:
  /// **'Veb-sayt'**
  String get businessWebsite;

  /// No description provided for @businessNotes.
  ///
  /// In az, this message translates to:
  /// **'Şirkət haqqında'**
  String get businessNotes;

  /// No description provided for @businessMakesLabel.
  ///
  /// In az, this message translates to:
  /// **'Rəsmi təmsil etdiyiniz markalar'**
  String get businessMakesLabel;

  /// No description provided for @businessMakesRequired.
  ///
  /// In az, this message translates to:
  /// **'Ən azı bir marka seçin.'**
  String get businessMakesRequired;

  /// No description provided for @businessDocumentsLabel.
  ///
  /// In az, this message translates to:
  /// **'Sənədlər'**
  String get businessDocumentsLabel;

  /// No description provided for @businessDocumentsHint.
  ///
  /// In az, this message translates to:
  /// **'Qeydiyyat şəhadətnaməsini və ya digər təsdiqedici sənədi PDF formatında əlavə edin (maksimum 3 MB).'**
  String get businessDocumentsHint;

  /// No description provided for @businessAddDocument.
  ///
  /// In az, this message translates to:
  /// **'Sənəd əlavə et'**
  String get businessAddDocument;

  /// No description provided for @businessWhatsapp.
  ///
  /// In az, this message translates to:
  /// **'WhatsApp nömrəsi'**
  String get businessWhatsapp;

  /// No description provided for @businessWhatsappHint.
  ///
  /// In az, this message translates to:
  /// **'Alıcılar sizinlə WhatsApp üzərindən əlaqə saxlaya biləcək.'**
  String get businessWhatsappHint;

  /// No description provided for @businessOtpPrompt.
  ///
  /// In az, this message translates to:
  /// **'Müraciəti göndərmək üçün mobil nömrənizi təsdiqləyin'**
  String get businessOtpPrompt;

  /// No description provided for @businessSubmit.
  ///
  /// In az, this message translates to:
  /// **'Müraciəti göndər'**
  String get businessSubmit;

  /// No description provided for @businessSubmitError.
  ///
  /// In az, this message translates to:
  /// **'Müraciəti göndərmək mümkün olmadı.'**
  String get businessSubmitError;

  /// No description provided for @businessAlreadyHasType.
  ///
  /// In az, this message translates to:
  /// **'Hesabınız artıq biznes tipinə malikdir. Digər tipə keçmək üçün hesabı silib yenidən müraciət etməlisiniz.'**
  String get businessAlreadyHasType;

  /// No description provided for @businessCompanyNameTaken.
  ///
  /// In az, this message translates to:
  /// **'Bu adla artıq bir səhifə var. Başqa ad seçin.'**
  String get businessCompanyNameTaken;

  /// No description provided for @mediaImageTooLargeError.
  ///
  /// In az, this message translates to:
  /// **'Şəkil çox böyükdür (maks. 10MB).'**
  String get mediaImageTooLargeError;

  /// No description provided for @mediaUnsupportedTypeError.
  ///
  /// In az, this message translates to:
  /// **'Yalnız PNG, JPG və WEBP qəbul edilir.'**
  String get mediaUnsupportedTypeError;

  /// No description provided for @mediaDecodeFailedError.
  ///
  /// In az, this message translates to:
  /// **'Boş və ya zədələnmiş şəkil faylı.'**
  String get mediaDecodeFailedError;

  /// No description provided for @mediaLogoDimensionsError.
  ///
  /// In az, this message translates to:
  /// **'Loqo ən az 120 px, hər tərəfi ən çox 10000 px və ümumilikdə ən çox 40 meqapiksel olmalıdır.'**
  String get mediaLogoDimensionsError;

  /// No description provided for @mediaCoverDimensionsError.
  ///
  /// In az, this message translates to:
  /// **'Örtük ən az 1010×323 px, hər tərəfi ən çox 10000 px və ümumilikdə ən çox 40 meqapiksel olmalıdır.'**
  String get mediaCoverDimensionsError;

  /// No description provided for @mediaCoverRatioError.
  ///
  /// In az, this message translates to:
  /// **'Örtük enli banner olmalıdır: eni hündürlüyündən təxminən 3,1 dəfə böyük (məsələn 2020×646 px).'**
  String get mediaCoverRatioError;

  /// No description provided for @mediaDuplicateImageError.
  ///
  /// In az, this message translates to:
  /// **'Bu şəkil artıq əlavə edilib — loqo və örtük şəkilləri arasında (və örtük şəkillərinin öz aralarında) təkrar ola bilməz.'**
  String get mediaDuplicateImageError;

  /// No description provided for @businessStatusPending.
  ///
  /// In az, this message translates to:
  /// **'Nəzərdən keçirilir'**
  String get businessStatusPending;

  /// No description provided for @businessStatusApproved.
  ///
  /// In az, this message translates to:
  /// **'Təsdiqlənib'**
  String get businessStatusApproved;

  /// No description provided for @businessStatusRejected.
  ///
  /// In az, this message translates to:
  /// **'İmtina edilib'**
  String get businessStatusRejected;

  /// No description provided for @businessReapply.
  ///
  /// In az, this message translates to:
  /// **'Yenidən müraciyət et'**
  String get businessReapply;

  /// No description provided for @businessReviewNote.
  ///
  /// In az, this message translates to:
  /// **'Rəy'**
  String get businessReviewNote;

  /// No description provided for @businessSubmittedAt.
  ///
  /// In az, this message translates to:
  /// **'Müraciət tarixi'**
  String get businessSubmittedAt;

  /// No description provided for @businessLoadError.
  ///
  /// In az, this message translates to:
  /// **'Müraciət məlumatı yüklənmədi.'**
  String get businessLoadError;

  /// No description provided for @salonTitle.
  ///
  /// In az, this message translates to:
  /// **'Avtosalon profili'**
  String get salonTitle;

  /// No description provided for @salonLogo.
  ///
  /// In az, this message translates to:
  /// **'Loqo'**
  String get salonLogo;

  /// No description provided for @salonChangeLogo.
  ///
  /// In az, this message translates to:
  /// **'Loqo əlavə et'**
  String get salonChangeLogo;

  /// No description provided for @salonRemove.
  ///
  /// In az, this message translates to:
  /// **'Sil'**
  String get salonRemove;

  /// No description provided for @salonAddCoverPhoto.
  ///
  /// In az, this message translates to:
  /// **'Örtük şəkli əlavə et'**
  String get salonAddCoverPhoto;

  /// No description provided for @salonCoverPhotos.
  ///
  /// In az, this message translates to:
  /// **'Örtük şəkillər'**
  String get salonCoverPhotos;

  /// No description provided for @salonSectionEmpty.
  ///
  /// In az, this message translates to:
  /// **'Doldurulmayıb'**
  String get salonSectionEmpty;

  /// No description provided for @salonSectionBasic.
  ///
  /// In az, this message translates to:
  /// **'Əsas məlumat'**
  String get salonSectionBasic;

  /// No description provided for @salonSectionBasicHint.
  ///
  /// In az, this message translates to:
  /// **'Şirkətinizin rəsmi adı və qısa təsviri'**
  String get salonSectionBasicHint;

  /// No description provided for @salonSectionMedia.
  ///
  /// In az, this message translates to:
  /// **'Loqo və örtük'**
  String get salonSectionMedia;

  /// No description provided for @salonSectionMediaHint.
  ///
  /// In az, this message translates to:
  /// **'Müştərilərin profildə ilk gördüyü şəkillər'**
  String get salonSectionMediaHint;

  /// No description provided for @salonSectionAbout.
  ///
  /// In az, this message translates to:
  /// **'Haqqında'**
  String get salonSectionAbout;

  /// No description provided for @salonSectionAboutHint.
  ///
  /// In az, this message translates to:
  /// **'Şirkətinizi bir neçə cümlə ilə tanıdın'**
  String get salonSectionAboutHint;

  /// No description provided for @salonSectionContact.
  ///
  /// In az, this message translates to:
  /// **'Əlaqə və yerləşmə'**
  String get salonSectionContact;

  /// No description provided for @salonSectionContactHint.
  ///
  /// In az, this message translates to:
  /// **'Müştərilər sizi harda tapsın, necə əlaqə saxlasın'**
  String get salonSectionContactHint;

  /// No description provided for @salonSectionServicesHint.
  ///
  /// In az, this message translates to:
  /// **'Müştərilərə təklif etdiyiniz xidmətləri seçin'**
  String get salonSectionServicesHint;

  /// No description provided for @salonContactFilledCount.
  ///
  /// In az, this message translates to:
  /// **'{count}/{total} dolduruldu'**
  String salonContactFilledCount(int count, int total);

  /// No description provided for @salonServicesSelectedCount.
  ///
  /// In az, this message translates to:
  /// **'{count} xidmət seçilib'**
  String salonServicesSelectedCount(int count);

  /// No description provided for @salonHasLogo.
  ///
  /// In az, this message translates to:
  /// **'Loqo var'**
  String get salonHasLogo;

  /// No description provided for @salonCoverCount.
  ///
  /// In az, this message translates to:
  /// **'{count} şəkil'**
  String salonCoverCount(int count);

  /// No description provided for @salonLoginPhone.
  ///
  /// In az, this message translates to:
  /// **'Hesabınıza daxil olduğunuz nömrə'**
  String get salonLoginPhone;

  /// No description provided for @salonLoginPhoneHint.
  ///
  /// In az, this message translates to:
  /// **'Bu nömrə dəyişdirilə bilməz — girişdə istifadə olunur. Aşağıdakı sahələr əlavə, könüllü əlaqə nömrələridir.'**
  String get salonLoginPhoneHint;

  /// No description provided for @salonCompanyName.
  ///
  /// In az, this message translates to:
  /// **'Şirkət adı'**
  String get salonCompanyName;

  /// No description provided for @salonTagline.
  ///
  /// In az, this message translates to:
  /// **'Fəaliyyət sahəsi'**
  String get salonTagline;

  /// No description provided for @salonTaglineHint.
  ///
  /// In az, this message translates to:
  /// **'Qısa sətir, istəyə bağlıdır. Rəsmi ayrıca təsdiqlənir.'**
  String get salonTaglineHint;

  /// No description provided for @salonDescription.
  ///
  /// In az, this message translates to:
  /// **'Təsvir'**
  String get salonDescription;

  /// No description provided for @salonCity.
  ///
  /// In az, this message translates to:
  /// **'Şəhər'**
  String get salonCity;

  /// No description provided for @salonAddresses.
  ///
  /// In az, this message translates to:
  /// **'Ünvanlar'**
  String get salonAddresses;

  /// No description provided for @salonAddAddress.
  ///
  /// In az, this message translates to:
  /// **'Ünvan əlavə et'**
  String get salonAddAddress;

  /// No description provided for @salonWebsite.
  ///
  /// In az, this message translates to:
  /// **'Veb-sayt'**
  String get salonWebsite;

  /// No description provided for @salonPhone.
  ///
  /// In az, this message translates to:
  /// **'Telefon'**
  String get salonPhone;

  /// No description provided for @salonWhatsapp.
  ///
  /// In az, this message translates to:
  /// **'WhatsApp'**
  String get salonWhatsapp;

  /// No description provided for @salonEmail.
  ///
  /// In az, this message translates to:
  /// **'E-poçt'**
  String get salonEmail;

  /// No description provided for @salonWorkingHours.
  ///
  /// In az, this message translates to:
  /// **'İş saatları'**
  String get salonWorkingHours;

  /// No description provided for @salonWorkingHoursPlaceholder.
  ///
  /// In az, this message translates to:
  /// **'İş saatlarını seçin'**
  String get salonWorkingHoursPlaceholder;

  /// No description provided for @salonServices.
  ///
  /// In az, this message translates to:
  /// **'Xidmətlər'**
  String get salonServices;

  /// No description provided for @salonOffersFinancing.
  ///
  /// In az, this message translates to:
  /// **'Kredit'**
  String get salonOffersFinancing;

  /// No description provided for @salonOffersTradeIn.
  ///
  /// In az, this message translates to:
  /// **'Trade-in'**
  String get salonOffersTradeIn;

  /// No description provided for @salonOffersWarranty.
  ///
  /// In az, this message translates to:
  /// **'Zəmanət'**
  String get salonOffersWarranty;

  /// No description provided for @salonOffersTestDrive.
  ///
  /// In az, this message translates to:
  /// **'Test-drayv'**
  String get salonOffersTestDrive;

  /// No description provided for @salonSaveDraft.
  ///
  /// In az, this message translates to:
  /// **'Qaralamanı saxla'**
  String get salonSaveDraft;

  /// No description provided for @salonSubmit.
  ///
  /// In az, this message translates to:
  /// **'Təsdiqə göndər'**
  String get salonSubmit;

  /// No description provided for @salonIncomplete.
  ///
  /// In az, this message translates to:
  /// **'Təsdiqə göndərmək üçün şirkət adını daxil edin.'**
  String get salonIncomplete;

  /// No description provided for @salonSaveError.
  ///
  /// In az, this message translates to:
  /// **'Salon profili yenilənmədi. Yenidən cəhd edin.'**
  String get salonSaveError;

  /// No description provided for @salonActivate.
  ///
  /// In az, this message translates to:
  /// **'Aktivləşdir'**
  String get salonActivate;

  /// No description provided for @salonDeactivate.
  ///
  /// In az, this message translates to:
  /// **'Deaktiv et'**
  String get salonDeactivate;

  /// No description provided for @salonStatusDraft.
  ///
  /// In az, this message translates to:
  /// **'Qaralama'**
  String get salonStatusDraft;

  /// No description provided for @salonStatusPendingReview.
  ///
  /// In az, this message translates to:
  /// **'Nəzərdən keçirilir'**
  String get salonStatusPendingReview;

  /// No description provided for @salonStatusReady.
  ///
  /// In az, this message translates to:
  /// **'Aktivləşdirməyə hazırdır'**
  String get salonStatusReady;

  /// No description provided for @salonStatusActive.
  ///
  /// In az, this message translates to:
  /// **'Aktiv'**
  String get salonStatusActive;

  /// No description provided for @salonChangePending.
  ///
  /// In az, this message translates to:
  /// **'Dəyişiklik nəzərdən keçirilir'**
  String get salonChangePending;

  /// No description provided for @salonChangePendingDesc.
  ///
  /// In az, this message translates to:
  /// **'Dəyişiklikləriniz yoxlanır. Bu müddətdə public profilinizdə əvvəlki təsdiqlənmiş məlumat görünməyə davam edir.'**
  String get salonChangePendingDesc;

  /// No description provided for @salonPendingReviewDesc.
  ///
  /// In az, this message translates to:
  /// **'Müraciətiniz yoxlanır. Təsdiqləndikdən sonra profilinizi aktivləşdirə biləcəksiniz.'**
  String get salonPendingReviewDesc;

  /// No description provided for @salonReadyDesc.
  ///
  /// In az, this message translates to:
  /// **'Profiliniz təsdiqlənib. Ön izləməyə baxın, sonra aktivləşdirin ki, ictimai kataloqda görünsün.'**
  String get salonReadyDesc;

  /// No description provided for @salonRejectReason.
  ///
  /// In az, this message translates to:
  /// **'İmtina səbəbi'**
  String get salonRejectReason;

  /// No description provided for @salonPreview.
  ///
  /// In az, this message translates to:
  /// **'Ön izləmə'**
  String get salonPreview;

  /// No description provided for @salonPreviewTitle.
  ///
  /// In az, this message translates to:
  /// **'Avtosalon profili — ön izləmə'**
  String get salonPreviewTitle;

  /// No description provided for @salonPreviewLive.
  ///
  /// In az, this message translates to:
  /// **'Bu profil hazırda ictimai kataloqda görünür.'**
  String get salonPreviewLive;

  /// No description provided for @dashboardTitle.
  ///
  /// In az, this message translates to:
  /// **'Ümumi baxış'**
  String get dashboardTitle;

  /// No description provided for @dashboardActiveListings.
  ///
  /// In az, this message translates to:
  /// **'Aktiv'**
  String get dashboardActiveListings;

  /// No description provided for @dashboardPendingListings.
  ///
  /// In az, this message translates to:
  /// **'Yoxlanılır'**
  String get dashboardPendingListings;

  /// No description provided for @dashboardViews.
  ///
  /// In az, this message translates to:
  /// **'Baxış'**
  String get dashboardViews;

  /// No description provided for @dashboardInquiriesThisMonth.
  ///
  /// In az, this message translates to:
  /// **'Sorğular'**
  String get dashboardInquiriesThisMonth;

  /// No description provided for @dashboardRecentListings.
  ///
  /// In az, this message translates to:
  /// **'Elanlarım'**
  String get dashboardRecentListings;

  /// No description provided for @dashboardRecentInquiries.
  ///
  /// In az, this message translates to:
  /// **'Sorğular'**
  String get dashboardRecentInquiries;

  /// No description provided for @dashboardViewAll.
  ///
  /// In az, this message translates to:
  /// **'Daha çox'**
  String get dashboardViewAll;

  /// No description provided for @dashboardNoResults.
  ///
  /// In az, this message translates to:
  /// **'Nəticə yoxdur.'**
  String get dashboardNoResults;

  /// No description provided for @dashboardActivityTitle.
  ///
  /// In az, this message translates to:
  /// **'Elanlarınızın fəaliyyəti'**
  String get dashboardActivityTitle;

  /// No description provided for @dashboardPeriod7d.
  ///
  /// In az, this message translates to:
  /// **'Son 7 gün'**
  String get dashboardPeriod7d;

  /// No description provided for @dashboardPeriod30d.
  ///
  /// In az, this message translates to:
  /// **'Son 30 gün'**
  String get dashboardPeriod30d;

  /// No description provided for @dashboardPeriod90d.
  ///
  /// In az, this message translates to:
  /// **'Son 90 gün'**
  String get dashboardPeriod90d;

  /// No description provided for @dashboardStatViews.
  ///
  /// In az, this message translates to:
  /// **'Baxış'**
  String get dashboardStatViews;

  /// No description provided for @dashboardStatPhoneReveals.
  ///
  /// In az, this message translates to:
  /// **'Telefon açılışı'**
  String get dashboardStatPhoneReveals;

  /// No description provided for @dashboardStatFavorites.
  ///
  /// In az, this message translates to:
  /// **'Sevimlilərə əlavə'**
  String get dashboardStatFavorites;

  /// No description provided for @dashboardStatInquiries.
  ///
  /// In az, this message translates to:
  /// **'Sorğu'**
  String get dashboardStatInquiries;

  /// No description provided for @dashboardStatNew.
  ///
  /// In az, this message translates to:
  /// **'yeni'**
  String get dashboardStatNew;

  /// No description provided for @dashboardStatNoChange.
  ///
  /// In az, this message translates to:
  /// **'dəyişməyib'**
  String get dashboardStatNoChange;

  /// No description provided for @dashboardStatVsPrevious.
  ///
  /// In az, this message translates to:
  /// **'əvvəlki dövrə görə'**
  String get dashboardStatVsPrevious;

  /// No description provided for @dashboardStatsLast30.
  ///
  /// In az, this message translates to:
  /// **'Son 30 gün'**
  String get dashboardStatsLast30;

  /// No description provided for @dashboardStatsOpen.
  ///
  /// In az, this message translates to:
  /// **'Statistika'**
  String get dashboardStatsOpen;

  /// No description provided for @statsColViews.
  ///
  /// In az, this message translates to:
  /// **'Baxış'**
  String get statsColViews;

  /// No description provided for @statsColPhone.
  ///
  /// In az, this message translates to:
  /// **'Telefon'**
  String get statsColPhone;

  /// No description provided for @statsColFavorites.
  ///
  /// In az, this message translates to:
  /// **'Sevimli'**
  String get statsColFavorites;

  /// No description provided for @statsColInquiries.
  ///
  /// In az, this message translates to:
  /// **'Sorğu'**
  String get statsColInquiries;

  /// No description provided for @marketPriceBelow.
  ///
  /// In az, this message translates to:
  /// **'Bazardan ucuz'**
  String get marketPriceBelow;

  /// No description provided for @marketPriceMarket.
  ///
  /// In az, this message translates to:
  /// **'Bazar qiymətində'**
  String get marketPriceMarket;

  /// No description provided for @marketPriceAbove.
  ///
  /// In az, this message translates to:
  /// **'Bazardan baha'**
  String get marketPriceAbove;

  /// No description provided for @marketPriceMedian.
  ///
  /// In az, this message translates to:
  /// **'Oxşar {count} elanın median qiyməti: {price}'**
  String marketPriceMedian(int count, String price);

  /// No description provided for @dashboardStatsLoadFailed.
  ///
  /// In az, this message translates to:
  /// **'Statistika yüklənmədi: {reason}'**
  String dashboardStatsLoadFailed(String reason);

  /// No description provided for @managedListingStatusDraft.
  ///
  /// In az, this message translates to:
  /// **'Qaralama'**
  String get managedListingStatusDraft;

  /// No description provided for @managedListingDraftHint.
  ///
  /// In az, this message translates to:
  /// **'Qaralama — hələ heç kim görmür.'**
  String get managedListingDraftHint;

  /// No description provided for @managedListingPublishDraft.
  ///
  /// In az, this message translates to:
  /// **'Foto əlavə et və yayımla'**
  String get managedListingPublishDraft;

  /// No description provided for @managedListingsImportHint.
  ///
  /// In az, this message translates to:
  /// **'Toplu yükləmə (Excel/CSV) kompüterdən: avtoline.az → Panel → Toplu yüklə'**
  String get managedListingsImportHint;

  /// No description provided for @listingEditDraftBanner.
  ///
  /// In az, this message translates to:
  /// **'Bu elan qaralamadır: foto əlavə edib \"Yayımla\" basanda yoxlamaya gedəcək.'**
  String get listingEditDraftBanner;

  /// No description provided for @listingEditPublishDraft.
  ///
  /// In az, this message translates to:
  /// **'Yayımla'**
  String get listingEditPublishDraft;

  /// No description provided for @bulkSelected.
  ///
  /// In az, this message translates to:
  /// **'{count} seçildi'**
  String bulkSelected(int count);

  /// No description provided for @bulkSelect.
  ///
  /// In az, this message translates to:
  /// **'Seç'**
  String get bulkSelect;

  /// No description provided for @bulkMarkSold.
  ///
  /// In az, this message translates to:
  /// **'Satıldı'**
  String get bulkMarkSold;

  /// No description provided for @bulkBump.
  ///
  /// In az, this message translates to:
  /// **'İrəli çək'**
  String get bulkBump;

  /// No description provided for @bulkChangePrice.
  ///
  /// In az, this message translates to:
  /// **'Qiyməti dəyiş'**
  String get bulkChangePrice;

  /// No description provided for @bulkDelete.
  ///
  /// In az, this message translates to:
  /// **'Sil'**
  String get bulkDelete;

  /// No description provided for @bulkDeleteConfirm.
  ///
  /// In az, this message translates to:
  /// **'{count} elan silinsin? Bu geri qaytarılmır.'**
  String bulkDeleteConfirm(int count);

  /// No description provided for @bulkCancel.
  ///
  /// In az, this message translates to:
  /// **'Ləğv et'**
  String get bulkCancel;

  /// No description provided for @bulkPriceTitle.
  ///
  /// In az, this message translates to:
  /// **'Seçilmiş elanların qiyməti'**
  String get bulkPriceTitle;

  /// No description provided for @bulkPricePercent.
  ///
  /// In az, this message translates to:
  /// **'Faizlə (%)'**
  String get bulkPricePercent;

  /// No description provided for @bulkPriceAmount.
  ///
  /// In az, this message translates to:
  /// **'Məbləğlə'**
  String get bulkPriceAmount;

  /// No description provided for @bulkPriceValue.
  ///
  /// In az, this message translates to:
  /// **'Dəyişiklik'**
  String get bulkPriceValue;

  /// No description provided for @bulkPriceHint.
  ///
  /// In az, this message translates to:
  /// **'Mənfi rəqəm ucuzlaşdırır: -5 (%) və ya -500'**
  String get bulkPriceHint;

  /// No description provided for @bulkPriceReview.
  ///
  /// In az, this message translates to:
  /// **'Qiyməti dəyişən aktiv elanlar yenidən yoxlamaya gedəcək (qaralamalar getmir).'**
  String get bulkPriceReview;

  /// No description provided for @bulkPriceBelowZero.
  ///
  /// In az, this message translates to:
  /// **'Yeni qiymət sıfırdan böyük olmalıdır.'**
  String get bulkPriceBelowZero;

  /// No description provided for @bulkApply.
  ///
  /// In az, this message translates to:
  /// **'Tətbiq et'**
  String get bulkApply;

  /// No description provided for @bulkDone.
  ///
  /// In az, this message translates to:
  /// **'{count} elan yeniləndi'**
  String bulkDone(int count);

  /// No description provided for @bulkFailedTitle.
  ///
  /// In az, this message translates to:
  /// **'Bu elanlarda alınmadı'**
  String get bulkFailedTitle;

  /// No description provided for @bulkFailedItem.
  ///
  /// In az, this message translates to:
  /// **'{title}: {reason}'**
  String bulkFailedItem(String title, String reason);

  /// No description provided for @bulkReasonNotApplicable.
  ///
  /// In az, this message translates to:
  /// **'əməliyyat elanın indiki statusuna uyğun deyil'**
  String get bulkReasonNotApplicable;

  /// No description provided for @bulkReasonPriceInvalid.
  ///
  /// In az, this message translates to:
  /// **'yeni qiymət sıfırdan böyük olmalıdır'**
  String get bulkReasonPriceInvalid;

  /// No description provided for @bulkReasonBumpCooldown.
  ///
  /// In az, this message translates to:
  /// **'24 saat keçməyib, irəli çəkmək hələ olmur'**
  String get bulkReasonBumpCooldown;

  /// No description provided for @bulkReasonNotOwned.
  ///
  /// In az, this message translates to:
  /// **'elan sizin deyil'**
  String get bulkReasonNotOwned;

  /// No description provided for @inquiryStageNew.
  ///
  /// In az, this message translates to:
  /// **'Yeni'**
  String get inquiryStageNew;

  /// No description provided for @inquiryStageContacted.
  ///
  /// In az, this message translates to:
  /// **'Əlaqə saxlanıldı'**
  String get inquiryStageContacted;

  /// No description provided for @inquiryStageNegotiating.
  ///
  /// In az, this message translates to:
  /// **'Danışıqda'**
  String get inquiryStageNegotiating;

  /// No description provided for @inquiryStageSold.
  ///
  /// In az, this message translates to:
  /// **'Satıldı'**
  String get inquiryStageSold;

  /// No description provided for @inquiryStageClosed.
  ///
  /// In az, this message translates to:
  /// **'Bağlandı'**
  String get inquiryStageClosed;

  /// No description provided for @inquiryStageAll.
  ///
  /// In az, this message translates to:
  /// **'Hamısı'**
  String get inquiryStageAll;

  /// No description provided for @inquiryStageWithCount.
  ///
  /// In az, this message translates to:
  /// **'{stage} · {count}'**
  String inquiryStageWithCount(String stage, int count);

  /// No description provided for @inquiryDealerSheetTitle.
  ///
  /// In az, this message translates to:
  /// **'Mərhələ və qeyd'**
  String get inquiryDealerSheetTitle;

  /// No description provided for @inquiryDealerNoNote.
  ///
  /// In az, this message translates to:
  /// **'Qeyd yoxdur'**
  String get inquiryDealerNoNote;

  /// No description provided for @inquiryDealerEdit.
  ///
  /// In az, this message translates to:
  /// **'Dəyiş'**
  String get inquiryDealerEdit;

  /// No description provided for @replyTemplatesShort.
  ///
  /// In az, this message translates to:
  /// **'Şablonlar'**
  String get replyTemplatesShort;

  /// No description provided for @inquiryDealerNote.
  ///
  /// In az, this message translates to:
  /// **'Qeyd'**
  String get inquiryDealerNote;

  /// No description provided for @inquiryDealerNoteHint.
  ///
  /// In az, this message translates to:
  /// **'Yalnız siz görürsünüz — alıcıya göstərilmir.'**
  String get inquiryDealerNoteHint;

  /// No description provided for @inquiryDealerSave.
  ///
  /// In az, this message translates to:
  /// **'Yadda saxla'**
  String get inquiryDealerSave;

  /// No description provided for @inquiryDealerSaved.
  ///
  /// In az, this message translates to:
  /// **'Saxlanıldı'**
  String get inquiryDealerSaved;

  /// No description provided for @inquiryDealerSaveFailed.
  ///
  /// In az, this message translates to:
  /// **'Saxlanılmadı: {reason}'**
  String inquiryDealerSaveFailed(String reason);

  /// No description provided for @inquiryMarkCarSoldTitle.
  ///
  /// In az, this message translates to:
  /// **'Elanı da \"Satıldı\" edək?'**
  String get inquiryMarkCarSoldTitle;

  /// No description provided for @inquiryMarkCarSoldBody.
  ///
  /// In az, this message translates to:
  /// **'Bu sorğu satışla bitdi. Elan da \"Satıldı\" kimi qeyd olunsun?'**
  String get inquiryMarkCarSoldBody;

  /// No description provided for @inquiryMarkCarSoldYes.
  ///
  /// In az, this message translates to:
  /// **'Bəli, elanı satıldı et'**
  String get inquiryMarkCarSoldYes;

  /// No description provided for @inquiryInsertTemplate.
  ///
  /// In az, this message translates to:
  /// **'Şablon'**
  String get inquiryInsertTemplate;

  /// No description provided for @inquiryNoTemplates.
  ///
  /// In az, this message translates to:
  /// **'Hələ şablon yoxdur.'**
  String get inquiryNoTemplates;

  /// No description provided for @replyTemplatesTitle.
  ///
  /// In az, this message translates to:
  /// **'Tez cavab şablonları'**
  String get replyTemplatesTitle;

  /// No description provided for @replyTemplatesIntro.
  ///
  /// In az, this message translates to:
  /// **'Tez-tez yazdığınız cavablar. Mesaj yazarkən \"Şablon\" ilə daxil olur — göndərməzdən əvvəl dəyişə bilərsiniz.'**
  String get replyTemplatesIntro;

  /// No description provided for @replyTemplatesAdd.
  ///
  /// In az, this message translates to:
  /// **'Şablon əlavə et'**
  String get replyTemplatesAdd;

  /// No description provided for @replyTemplatesName.
  ///
  /// In az, this message translates to:
  /// **'Ad'**
  String get replyTemplatesName;

  /// No description provided for @replyTemplatesText.
  ///
  /// In az, this message translates to:
  /// **'Mətn'**
  String get replyTemplatesText;

  /// No description provided for @replyTemplatesDelete.
  ///
  /// In az, this message translates to:
  /// **'Sil'**
  String get replyTemplatesDelete;

  /// No description provided for @replyTemplatesDeleteConfirm.
  ///
  /// In az, this message translates to:
  /// **'\"{title}\" şablonu silinsin?'**
  String replyTemplatesDeleteConfirm(String title);

  /// No description provided for @replyTemplatesCount.
  ///
  /// In az, this message translates to:
  /// **'{count} / 20'**
  String replyTemplatesCount(int count);

  /// No description provided for @replyTemplatesEmpty.
  ///
  /// In az, this message translates to:
  /// **'Hələ şablon yoxdur. Nümunə ilə başlayın:'**
  String get replyTemplatesEmpty;

  /// No description provided for @replyTemplatesSampleAvailableTitle.
  ///
  /// In az, this message translates to:
  /// **'Satışdadır'**
  String get replyTemplatesSampleAvailableTitle;

  /// No description provided for @replyTemplatesSampleAvailableBody.
  ///
  /// In az, this message translates to:
  /// **'Salam! Maşın hələ satışdadır. Baxmaq üçün gəlməyinizi gözləyirik.'**
  String get replyTemplatesSampleAvailableBody;

  /// No description provided for @replyTemplatesSampleAddressTitle.
  ///
  /// In az, this message translates to:
  /// **'Ünvan'**
  String get replyTemplatesSampleAddressTitle;

  /// No description provided for @replyTemplatesSampleAddressBody.
  ///
  /// In az, this message translates to:
  /// **'Salonumuzun ünvanı: … İş saatları: 10:00–19:00.'**
  String get replyTemplatesSampleAddressBody;

  /// No description provided for @replyTemplatesSampleCreditTitle.
  ///
  /// In az, this message translates to:
  /// **'Kredit'**
  String get replyTemplatesSampleCreditTitle;

  /// No description provided for @replyTemplatesSampleCreditBody.
  ///
  /// In az, this message translates to:
  /// **'Bu maşını kreditlə də ala bilərsiniz. Şərtlər üçün zəng edin.'**
  String get replyTemplatesSampleCreditBody;

  /// No description provided for @replyTemplatesManage.
  ///
  /// In az, this message translates to:
  /// **'Şablonları idarə et'**
  String get replyTemplatesManage;

  /// No description provided for @teamTitle.
  ///
  /// In az, this message translates to:
  /// **'Komanda'**
  String get teamTitle;

  /// No description provided for @teamIntro.
  ///
  /// In az, this message translates to:
  /// **'Salonunuzda işləyən insanlar. Hər kəs öz telefonu ilə daxil olur.'**
  String get teamIntro;

  /// No description provided for @teamRoleOwner.
  ///
  /// In az, this message translates to:
  /// **'Sahib'**
  String get teamRoleOwner;

  /// No description provided for @teamRoleManager.
  ///
  /// In az, this message translates to:
  /// **'Menecer'**
  String get teamRoleManager;

  /// No description provided for @teamRoleStaff.
  ///
  /// In az, this message translates to:
  /// **'Satıcı'**
  String get teamRoleStaff;

  /// No description provided for @teamRoleManagerHint.
  ///
  /// In az, this message translates to:
  /// **'Elanları silə, toplu işləyə, satıcı dəvət edə bilər'**
  String get teamRoleManagerHint;

  /// No description provided for @teamRoleStaffHint.
  ///
  /// In az, this message translates to:
  /// **'Elan yaradır və redaktə edir, sorğulara cavab verir'**
  String get teamRoleStaffHint;

  /// No description provided for @teamCount.
  ///
  /// In az, this message translates to:
  /// **'{count} / {max}'**
  String teamCount(int count, int max);

  /// No description provided for @teamInvitations.
  ///
  /// In az, this message translates to:
  /// **'Gözləyən dəvətlər'**
  String get teamInvitations;

  /// No description provided for @teamInvite.
  ///
  /// In az, this message translates to:
  /// **'Dəvət et'**
  String get teamInvite;

  /// No description provided for @teamPhone.
  ///
  /// In az, this message translates to:
  /// **'Telefon nömrəsi'**
  String get teamPhone;

  /// No description provided for @teamSend.
  ///
  /// In az, this message translates to:
  /// **'Dəvət göndər'**
  String get teamSend;

  /// No description provided for @teamSmsFailed.
  ///
  /// In az, this message translates to:
  /// **'SMS göndərilmədi'**
  String get teamSmsFailed;

  /// No description provided for @teamResend.
  ///
  /// In az, this message translates to:
  /// **'Yenidən göndər'**
  String get teamResend;

  /// No description provided for @teamCancel.
  ///
  /// In az, this message translates to:
  /// **'Ləğv et'**
  String get teamCancel;

  /// No description provided for @teamRemove.
  ///
  /// In az, this message translates to:
  /// **'Komandadan çıxar'**
  String get teamRemove;

  /// No description provided for @teamRemoveConfirm.
  ///
  /// In az, this message translates to:
  /// **'{name} komandadan çıxarılsın? Salona girişi dərhal bağlanır.'**
  String teamRemoveConfirm(String name);

  /// No description provided for @teamLeave.
  ///
  /// In az, this message translates to:
  /// **'Komandadan çıx'**
  String get teamLeave;

  /// No description provided for @teamLeaveConfirm.
  ///
  /// In az, this message translates to:
  /// **'Salonun komandasından çıxırsınız? Girişiniz dərhal bağlanır.'**
  String get teamLeaveConfirm;

  /// No description provided for @teamInvited.
  ///
  /// In az, this message translates to:
  /// **'Dəvət göndərildi'**
  String get teamInvited;

  /// No description provided for @teamActionFailed.
  ///
  /// In az, this message translates to:
  /// **'Alınmadı: {reason}'**
  String teamActionFailed(String reason);

  /// No description provided for @teamYou.
  ///
  /// In az, this message translates to:
  /// **'siz'**
  String get teamYou;

  /// No description provided for @teamCreatedBy.
  ///
  /// In az, this message translates to:
  /// **'Yaradan: {name}'**
  String teamCreatedBy(String name);

  /// No description provided for @teamMyInvitationsTitle.
  ///
  /// In az, this message translates to:
  /// **'Komandaya dəvətlər'**
  String get teamMyInvitationsTitle;

  /// No description provided for @teamMyInvitationsNone.
  ///
  /// In az, this message translates to:
  /// **'Sizə açıq dəvət yoxdur.'**
  String get teamMyInvitationsNone;

  /// No description provided for @teamMyInvitationAs.
  ///
  /// In az, this message translates to:
  /// **'{salon} — {role}'**
  String teamMyInvitationAs(String salon, String role);

  /// No description provided for @teamAccept.
  ///
  /// In az, this message translates to:
  /// **'Qəbul et'**
  String get teamAccept;

  /// No description provided for @teamDecline.
  ///
  /// In az, this message translates to:
  /// **'İmtina et'**
  String get teamDecline;

  /// No description provided for @teamAccepted.
  ///
  /// In az, this message translates to:
  /// **'Komandaya qoşuldunuz.'**
  String get teamAccepted;

  /// No description provided for @listingStatsTitle.
  ///
  /// In az, this message translates to:
  /// **'Elan statistikası'**
  String get listingStatsTitle;

  /// No description provided for @listingStatsEmpty.
  ///
  /// In az, this message translates to:
  /// **'Bu dövrdə hələ fəaliyyət yoxdur. Elan yayımda olduqca baxışlar və zənglər burada görünəcək.'**
  String get listingStatsEmpty;

  /// No description provided for @listingStatsChartLabel.
  ///
  /// In az, this message translates to:
  /// **'Gün üzrə baxış və telefon açılışı'**
  String get listingStatsChartLabel;

  /// No description provided for @listingStatsDay.
  ///
  /// In az, this message translates to:
  /// **'Gün'**
  String get listingStatsDay;

  /// No description provided for @notificationPrefWeeklyReport.
  ///
  /// In az, this message translates to:
  /// **'Həftəlik hesabat'**
  String get notificationPrefWeeklyReport;

  /// No description provided for @notificationPrefWeeklyReportHint.
  ///
  /// In az, this message translates to:
  /// **'Hər bazar ertəsi keçən həftənin baxış, zəng və sorğu sayı'**
  String get notificationPrefWeeklyReportHint;

  /// No description provided for @notificationPrefSaveFailed.
  ///
  /// In az, this message translates to:
  /// **'Ayar yadda saxlanılmadı: {reason}'**
  String notificationPrefSaveFailed(String reason);

  /// No description provided for @profileEmailInvalid.
  ///
  /// In az, this message translates to:
  /// **'Düzgün e-poçt ünvanı daxil edin.'**
  String get profileEmailInvalid;

  /// No description provided for @profileEmailInUse.
  ///
  /// In az, this message translates to:
  /// **'Bu e-poçt başqa hesabda istifadə olunur.'**
  String get profileEmailInUse;

  /// No description provided for @profileNetworkError.
  ///
  /// In az, this message translates to:
  /// **'Şəbəkə bağlantısını yoxlayıb yenidən cəhd edin.'**
  String get profileNetworkError;

  /// No description provided for @profileSaveError.
  ///
  /// In az, this message translates to:
  /// **'Profil yenilənmədi. Yenidən cəhd edin.'**
  String get profileSaveError;

  /// No description provided for @profileListingsTotal.
  ///
  /// In az, this message translates to:
  /// **'Bütün elanlar'**
  String get profileListingsTotal;

  /// No description provided for @profileListingsActive.
  ///
  /// In az, this message translates to:
  /// **'Aktiv'**
  String get profileListingsActive;

  /// No description provided for @profileListingsPending.
  ///
  /// In az, this message translates to:
  /// **'Yoxlamada'**
  String get profileListingsPending;

  /// No description provided for @accountDeleteTitle.
  ///
  /// In az, this message translates to:
  /// **'Hesabın silinməsi'**
  String get accountDeleteTitle;

  /// No description provided for @accountDeleteDescription.
  ///
  /// In az, this message translates to:
  /// **'Hesabınız və şəxsi məlumatlarınız geri qaytarılmadan silinəcək.'**
  String get accountDeleteDescription;

  /// No description provided for @accountDeleteBlocked.
  ///
  /// In az, this message translates to:
  /// **'Aktiv elan və ya davam edən biznes prosesi olduğu üçün hesab hazırda silinə bilməz.'**
  String get accountDeleteBlocked;

  /// No description provided for @accountDeleteAction.
  ///
  /// In az, this message translates to:
  /// **'Hesabı sil'**
  String get accountDeleteAction;

  /// No description provided for @accountDeleteConfirmTitle.
  ///
  /// In az, this message translates to:
  /// **'Hesabı silmək istəyirsiniz?'**
  String get accountDeleteConfirmTitle;

  /// No description provided for @accountDeleteConfirmDescription.
  ///
  /// In az, this message translates to:
  /// **'Təhlükəsizlik üçün mobil nömrənizə birdəfəlik kod göndəriləcək.'**
  String get accountDeleteConfirmDescription;

  /// No description provided for @accountDeleteSendCode.
  ///
  /// In az, this message translates to:
  /// **'Kod göndər'**
  String get accountDeleteSendCode;

  /// No description provided for @accountDeleteCodeTitle.
  ///
  /// In az, this message translates to:
  /// **'Silinməni təsdiqləyin'**
  String get accountDeleteCodeTitle;

  /// No description provided for @accountDeleteFinalAction.
  ///
  /// In az, this message translates to:
  /// **'Həmişəlik sil'**
  String get accountDeleteFinalAction;

  /// No description provided for @legalTitle.
  ///
  /// In az, this message translates to:
  /// **'Məxfilik və hüquqi məlumatlar'**
  String get legalTitle;

  /// No description provided for @legalTerms.
  ///
  /// In az, this message translates to:
  /// **'İstifadə şərtləri'**
  String get legalTerms;

  /// No description provided for @legalPrivacy.
  ///
  /// In az, this message translates to:
  /// **'Məxfilik siyasəti'**
  String get legalPrivacy;

  /// No description provided for @legalCookies.
  ///
  /// In az, this message translates to:
  /// **'Kuki siyasəti'**
  String get legalCookies;

  /// No description provided for @legalLaw.
  ///
  /// In az, this message translates to:
  /// **'Faydalı qanunlar'**
  String get legalLaw;

  /// No description provided for @helpTitle.
  ///
  /// In az, this message translates to:
  /// **'Kömək'**
  String get helpTitle;

  /// No description provided for @helpGroupHelp.
  ///
  /// In az, this message translates to:
  /// **'Kömək'**
  String get helpGroupHelp;

  /// No description provided for @helpGroupCompany.
  ///
  /// In az, this message translates to:
  /// **'Şirkət'**
  String get helpGroupCompany;

  /// No description provided for @helpGroupShowroom.
  ///
  /// In az, this message translates to:
  /// **'Avtosalon'**
  String get helpGroupShowroom;

  /// No description provided for @helpAbout.
  ///
  /// In az, this message translates to:
  /// **'Haqqımızda'**
  String get helpAbout;

  /// No description provided for @helpContact.
  ///
  /// In az, this message translates to:
  /// **'Əlaqə'**
  String get helpContact;

  /// No description provided for @helpBlog.
  ///
  /// In az, this message translates to:
  /// **'Bloq'**
  String get helpBlog;

  /// No description provided for @helpResources.
  ///
  /// In az, this message translates to:
  /// **'Xarici resurslar'**
  String get helpResources;

  /// No description provided for @helpFaq.
  ///
  /// In az, this message translates to:
  /// **'Tez-tez verilən suallar'**
  String get helpFaq;

  /// No description provided for @helpSafety.
  ///
  /// In az, this message translates to:
  /// **'Alıcı təhlükəsizliyi'**
  String get helpSafety;

  /// No description provided for @helpPostingRules.
  ///
  /// In az, this message translates to:
  /// **'Qaydalar'**
  String get helpPostingRules;

  /// No description provided for @helpCustomsCalculator.
  ///
  /// In az, this message translates to:
  /// **'Gömrük kalkulyatoru'**
  String get helpCustomsCalculator;

  /// No description provided for @helpDealersHelp.
  ///
  /// In az, this message translates to:
  /// **'Avtosalonlar üçün'**
  String get helpDealersHelp;

  /// No description provided for @helpCanonicalNotice.
  ///
  /// In az, this message translates to:
  /// **'Bu səhifələr Avtoline saytında yayımlanır və həmişə ən son versiyası brauzerdə açılır.'**
  String get helpCanonicalNotice;

  /// No description provided for @legalOpenError.
  ///
  /// In az, this message translates to:
  /// **'Sənədi brauzerdə açmaq mümkün olmadı.'**
  String get legalOpenError;

  /// No description provided for @legalDataTitle.
  ///
  /// In az, this message translates to:
  /// **'Mobil tətbiqdə məlumat istifadəsi'**
  String get legalDataTitle;

  /// No description provided for @legalDataDescription.
  ///
  /// In az, this message translates to:
  /// **'Avtoline yalnız tətbiqin əsas funksiyalarını təmin etmək və hesabınızı qorumaq üçün lazım olan məlumatları emal edir.'**
  String get legalDataDescription;

  /// No description provided for @legalDataAccount.
  ///
  /// In az, this message translates to:
  /// **'Telefon nömrəsi autentifikasiya üçün, təqdim etdiyiniz ad və e-poçt isə profil və əlaqə funksiyaları üçün istifadə olunur.'**
  String get legalDataAccount;

  /// No description provided for @legalDataActivity.
  ///
  /// In az, this message translates to:
  /// **'Seçilmiş elanlar, mesajlar və elan fəaliyyətləri hesabınızla sinxronlaşdırılır.'**
  String get legalDataActivity;

  /// No description provided for @legalDataPush.
  ///
  /// In az, this message translates to:
  /// **'Bildiriş funksiyası aktiv olduqda Firebase cihaz identifikatoru və push tokeni hesab və elan bildirişlərinin çatdırılması üçün emal edə bilər.'**
  String get legalDataPush;

  /// No description provided for @notificationsEnable.
  ///
  /// In az, this message translates to:
  /// **'Bildirişləri aktiv et'**
  String get notificationsEnable;

  /// No description provided for @notificationsListTitle.
  ///
  /// In az, this message translates to:
  /// **'Bildirişlər'**
  String get notificationsListTitle;

  /// No description provided for @notificationsErrorTitle.
  ///
  /// In az, this message translates to:
  /// **'Bildirişləri yükləmək mümkün olmadı'**
  String get notificationsErrorTitle;

  /// No description provided for @notificationsMarkAllRead.
  ///
  /// In az, this message translates to:
  /// **'Hamısını oxunmuş et'**
  String get notificationsMarkAllRead;

  /// No description provided for @notificationsEmptyTitle.
  ///
  /// In az, this message translates to:
  /// **'Bildiriş yoxdur'**
  String get notificationsEmptyTitle;

  /// No description provided for @notificationsEnabled.
  ///
  /// In az, this message translates to:
  /// **'Bildirişlər aktivdir'**
  String get notificationsEnabled;

  /// No description provided for @notificationsDenied.
  ///
  /// In az, this message translates to:
  /// **'Bildirişlər sistem tənzimləmələrində bloklanıb.'**
  String get notificationsDenied;

  /// No description provided for @notificationsOpenSettings.
  ///
  /// In az, this message translates to:
  /// **'Tənzimləmələri aç'**
  String get notificationsOpenSettings;

  /// No description provided for @settingsTitle.
  ///
  /// In az, this message translates to:
  /// **'Tənzimləmələr'**
  String get settingsTitle;

  /// No description provided for @settingsLanguageSection.
  ///
  /// In az, this message translates to:
  /// **'Dil'**
  String get settingsLanguageSection;

  /// No description provided for @settingsThemeSection.
  ///
  /// In az, this message translates to:
  /// **'Görünüş'**
  String get settingsThemeSection;

  /// No description provided for @settingsThemeSystem.
  ///
  /// In az, this message translates to:
  /// **'Sistem'**
  String get settingsThemeSystem;

  /// No description provided for @settingsThemeLight.
  ///
  /// In az, this message translates to:
  /// **'İşıqlı'**
  String get settingsThemeLight;

  /// No description provided for @settingsThemeDark.
  ///
  /// In az, this message translates to:
  /// **'Qaranlıq'**
  String get settingsThemeDark;

  /// No description provided for @settingsAppVersion.
  ///
  /// In az, this message translates to:
  /// **'Versiya'**
  String get settingsAppVersion;

  /// No description provided for @settingsSecuritySection.
  ///
  /// In az, this message translates to:
  /// **'Təhlükəsizlik'**
  String get settingsSecuritySection;

  /// No description provided for @settingsLogoutAll.
  ///
  /// In az, this message translates to:
  /// **'Bütün cihazlardan çıx'**
  String get settingsLogoutAll;

  /// No description provided for @settingsLogoutAllDescription.
  ///
  /// In az, this message translates to:
  /// **'Hesabınıza daxil olunmuş bütün cihazlardan — bu cihaz da daxil — çıxış edin. Telefonunuz və ya kompüteriniz itibsə, ya başqasının əlinə keçibsə, bundan istifadə edin.'**
  String get settingsLogoutAllDescription;

  /// No description provided for @settingsLogoutAllConfirmTitle.
  ///
  /// In az, this message translates to:
  /// **'Bütün cihazlardan çıxılsın?'**
  String get settingsLogoutAllConfirmTitle;

  /// No description provided for @settingsLogoutAllConfirmMessage.
  ///
  /// In az, this message translates to:
  /// **'Telefon, planşet, kompüter — hesabınız açıq olan hər yerdə çıxış ediləcək. Yenidən daxil olmaq üçün SMS kodu lazım olacaq.'**
  String get settingsLogoutAllConfirmMessage;

  /// No description provided for @settingsLogoutAllDone.
  ///
  /// In az, this message translates to:
  /// **'Bütün cihazlardan çıxış edildi'**
  String get settingsLogoutAllDone;

  /// No description provided for @settingsLogoutAllNetworkError.
  ///
  /// In az, this message translates to:
  /// **'Şəbəkə yoxdur — heç bir cihazdan çıxış edilmədi. Bağlantını yoxlayıb yenidən cəhd edin.'**
  String get settingsLogoutAllNetworkError;

  /// No description provided for @settingsLogoutAllError.
  ///
  /// In az, this message translates to:
  /// **'Çıxış alınmadı, hələ daxil olmusunuz. Yenidən cəhd edin. (xəta: {code})'**
  String settingsLogoutAllError(String code);

  /// No description provided for @telemetryConsentTitle.
  ///
  /// In az, this message translates to:
  /// **'Diaqnostika məlumatlarını paylaş'**
  String get telemetryConsentTitle;

  /// No description provided for @telemetryConsentDescription.
  ///
  /// In az, this message translates to:
  /// **'Razılıq verdikdə tətbiqin sabitliyini yaxşılaşdırmaq üçün anonim qəza, performans və istifadə hadisələri Firebase-ə göndərilir. Telefon, e-poçt və giriş tokenləri göndərilmir.'**
  String get telemetryConsentDescription;

  /// No description provided for @maintenanceTitle.
  ///
  /// In az, this message translates to:
  /// **'Texniki xidmət aparılır'**
  String get maintenanceTitle;

  /// No description provided for @maintenanceDescription.
  ///
  /// In az, this message translates to:
  /// **'Avtoline qısa müddətə əlçatan deyil. Bir qədər sonra yenidən yoxlayın.'**
  String get maintenanceDescription;

  /// No description provided for @updateRequiredTitle.
  ///
  /// In az, this message translates to:
  /// **'Yeniləmə tələb olunur'**
  String get updateRequiredTitle;

  /// No description provided for @updateRequiredDescription.
  ///
  /// In az, this message translates to:
  /// **'Davam etmək üçün Avtoline tətbiqini ən azı {version} versiyasına yeniləyin.'**
  String updateRequiredDescription(String version);

  /// No description provided for @updateRequiredAction.
  ///
  /// In az, this message translates to:
  /// **'Tətbiqi yenilə'**
  String get updateRequiredAction;

  /// No description provided for @legalDataStorage.
  ///
  /// In az, this message translates to:
  /// **'Giriş tokenləri cihazın təhlükəsiz yaddaşında saxlanılır; kataloq şəkilləri və ictimai məlumatlar performans üçün müvəqqəti keşlənə bilər.'**
  String get legalDataStorage;

  /// No description provided for @legalCanonicalNotice.
  ///
  /// In az, this message translates to:
  /// **'Tam və aktual hüquqi mətnlər Avtoline saytında yayımlanır. Aşağıdakı keçidlər həmişə həmin əsas mənbəni açır.'**
  String get legalCanonicalNotice;

  /// No description provided for @authLegalConsent.
  ///
  /// In az, this message translates to:
  /// **'Davam etməklə İstifadə şərtlərini qəbul etdiyinizi və Məxfilik siyasəti ilə tanış olduğunuzu təsdiqləyirsiniz.'**
  String get authLegalConsent;

  /// No description provided for @listingFreeNote.
  ///
  /// In az, this message translates to:
  /// **'Elan yerləşdirmək pulsuzdur'**
  String get listingFreeNote;

  /// No description provided for @listingInfoTitle.
  ///
  /// In az, this message translates to:
  /// **'Elan yerləşdirmə haqqında'**
  String get listingInfoTitle;

  /// No description provided for @listingLimitsNote.
  ///
  /// In az, this message translates to:
  /// **'Limitlər: saatda 5, gündə 10 yeni elan; eyni anda ən çox 5 gözləmədə.'**
  String get listingLimitsNote;

  /// No description provided for @listingLimitsNoteDealer.
  ///
  /// In az, this message translates to:
  /// **'Aktiv salon: saatda 50, gündə 200 yeni elan; eyni anda ən çox 50 gözləmədə. Salon hələ aktiv deyilsə: saatda 5, gündə 10, ən çox 5 gözləmədə.'**
  String get listingLimitsNoteDealer;

  /// No description provided for @listingInfoDescription.
  ///
  /// In az, this message translates to:
  /// **'Məlumatları doldurun, şəkilləri yükləyin və elanı yoxlayın. Komissiya yoxdur.'**
  String get listingInfoDescription;

  /// No description provided for @listingCreateTitle.
  ///
  /// In az, this message translates to:
  /// **'Elan yerləşdir'**
  String get listingCreateTitle;

  /// No description provided for @listingVehicleStepTitle.
  ///
  /// In az, this message translates to:
  /// **'Avtomobili seçin'**
  String get listingVehicleStepTitle;

  /// No description provided for @listingVehicleStepDescription.
  ///
  /// In az, this message translates to:
  /// **'Dəqiq məlumat üçün marka və modeli Avtoline kataloqundan seçin.'**
  String get listingVehicleStepDescription;

  /// No description provided for @listingYear.
  ///
  /// In az, this message translates to:
  /// **'Buraxılış ili'**
  String get listingYear;

  /// No description provided for @listingContinue.
  ///
  /// In az, this message translates to:
  /// **'Davam et'**
  String get listingContinue;

  /// No description provided for @listingSignInRequired.
  ///
  /// In az, this message translates to:
  /// **'Elan yerləşdirmək üçün hesabınıza daxil olun.'**
  String get listingSignInRequired;

  /// No description provided for @listingGeneration.
  ///
  /// In az, this message translates to:
  /// **'Nəsil'**
  String get listingGeneration;

  /// No description provided for @listingBodyType.
  ///
  /// In az, this message translates to:
  /// **'Ban növü'**
  String get listingBodyType;

  /// No description provided for @listingFuelType.
  ///
  /// In az, this message translates to:
  /// **'Yanacaq növü'**
  String get listingFuelType;

  /// No description provided for @listingEngineSize.
  ///
  /// In az, this message translates to:
  /// **'Mühərrik (L)'**
  String get listingEngineSize;

  /// No description provided for @listingEngineSizeHint.
  ///
  /// In az, this message translates to:
  /// **'2.0'**
  String get listingEngineSizeHint;

  /// No description provided for @listingEngineSizeCc.
  ///
  /// In az, this message translates to:
  /// **'Mühərrik (sm³)'**
  String get listingEngineSizeCc;

  /// No description provided for @listingEngineSizeSelectHint.
  ///
  /// In az, this message translates to:
  /// **'Mühərrikin həcmini seçin'**
  String get listingEngineSizeSelectHint;

  /// No description provided for @listingHorsepower.
  ///
  /// In az, this message translates to:
  /// **'At gücü'**
  String get listingHorsepower;

  /// No description provided for @listingHorsepowerHint.
  ///
  /// In az, this message translates to:
  /// **'150'**
  String get listingHorsepowerHint;

  /// No description provided for @listingBatteryCapacity.
  ///
  /// In az, this message translates to:
  /// **'Batareyanın tutumu (kWh)'**
  String get listingBatteryCapacity;

  /// No description provided for @listingBatteryCapacityHint.
  ///
  /// In az, this message translates to:
  /// **'56'**
  String get listingBatteryCapacityHint;

  /// No description provided for @listingGear.
  ///
  /// In az, this message translates to:
  /// **'Ötürücü'**
  String get listingGear;

  /// No description provided for @listingTransmission.
  ///
  /// In az, this message translates to:
  /// **'Sürətlər qutusu'**
  String get listingTransmission;

  /// No description provided for @listingModification.
  ///
  /// In az, this message translates to:
  /// **'Modifikasiya'**
  String get listingModification;

  /// No description provided for @listingSeats.
  ///
  /// In az, this message translates to:
  /// **'Yerlərin sayı'**
  String get listingSeats;

  /// No description provided for @listingVehicleGroupCore.
  ///
  /// In az, this message translates to:
  /// **'Avtomobil'**
  String get listingVehicleGroupCore;

  /// No description provided for @listingVehicleGroupBody.
  ///
  /// In az, this message translates to:
  /// **'Ban növü və nəsil'**
  String get listingVehicleGroupBody;

  /// No description provided for @listingVehicleGroupSpecs.
  ///
  /// In az, this message translates to:
  /// **'Xüsusiyyətlər'**
  String get listingVehicleGroupSpecs;

  /// No description provided for @listingAppearanceTitle.
  ///
  /// In az, this message translates to:
  /// **'Görünüş'**
  String get listingAppearanceTitle;

  /// No description provided for @listingMarketTitle.
  ///
  /// In az, this message translates to:
  /// **'Bazar'**
  String get listingMarketTitle;

  /// No description provided for @listingExtrasTitle.
  ///
  /// In az, this message translates to:
  /// **'Avadanlıq'**
  String get listingExtrasTitle;

  /// No description provided for @listingConditionTitle.
  ///
  /// In az, this message translates to:
  /// **'Avtomobilin vəziyyəti'**
  String get listingConditionTitle;

  /// No description provided for @listingConditionHasHit.
  ///
  /// In az, this message translates to:
  /// **'Vuruğu var'**
  String get listingConditionHasHit;

  /// No description provided for @listingConditionHasHitHint.
  ///
  /// In az, this message translates to:
  /// **'Detallar dəyişdirilib və ya təmir olunub'**
  String get listingConditionHasHitHint;

  /// No description provided for @listingConditionPainted.
  ///
  /// In az, this message translates to:
  /// **'Ranglənib'**
  String get listingConditionPainted;

  /// No description provided for @listingConditionPaintedHint.
  ///
  /// In az, this message translates to:
  /// **'Hissələri boyanıb və ya rənglənib'**
  String get listingConditionPaintedHint;

  /// No description provided for @listingConditionForParts.
  ///
  /// In az, this message translates to:
  /// **'Qəzalıdır'**
  String get listingConditionForParts;

  /// No description provided for @listingConditionForPartsHint.
  ///
  /// In az, this message translates to:
  /// **'Təmirə ehtiyacı var və ya ehtiyat hissə üçündür'**
  String get listingConditionForPartsHint;

  /// No description provided for @listingVin.
  ///
  /// In az, this message translates to:
  /// **'VIN-kod (istəyə bağlı)'**
  String get listingVin;

  /// No description provided for @listingVinInvalid.
  ///
  /// In az, this message translates to:
  /// **'VIN-kod 17 simvoldan ibarət olmalıdır (I, O, Q hərfləri istisna)'**
  String get listingVinInvalid;

  /// No description provided for @listingVinWhereToFind.
  ///
  /// In az, this message translates to:
  /// **'VIN-kodu haradan tapmaq olar?'**
  String get listingVinWhereToFind;

  /// No description provided for @listingVinHelpOld.
  ///
  /// In az, this message translates to:
  /// **'Köhnə avtomobillərdə VIN-kod mühərrik bölməsində, ön şüşənin altında və ya qapı çərçivəsindəki nişanın üzərində göstərilir.'**
  String get listingVinHelpOld;

  /// No description provided for @listingVinHelpNew.
  ///
  /// In az, this message translates to:
  /// **'Yeni avtomobillərdə VIN-kod adətən texniki pasportda və sığorta sənədlərində qeyd olunur.'**
  String get listingVinHelpNew;

  /// No description provided for @listingBadgesTitle.
  ///
  /// In az, this message translates to:
  /// **'Elan nişanları'**
  String get listingBadgesTitle;

  /// No description provided for @listingBarterPossible.
  ///
  /// In az, this message translates to:
  /// **'Barter mümkündür'**
  String get listingBarterPossible;

  /// No description provided for @listingCreditAvailable.
  ///
  /// In az, this message translates to:
  /// **'Kreditlə'**
  String get listingCreditAvailable;

  /// No description provided for @listingCommercialTitle.
  ///
  /// In az, this message translates to:
  /// **'Qiymət və yer'**
  String get listingCommercialTitle;

  /// No description provided for @listingPrice.
  ///
  /// In az, this message translates to:
  /// **'Qiymət'**
  String get listingPrice;

  /// No description provided for @listingPriceOutlierWarning.
  ///
  /// In az, this message translates to:
  /// **'Qiymət bənzər elanların {min}–{max} aralığından kənardadır. Elan moderasiyaya göndəriləcək.'**
  String listingPriceOutlierWarning(String min, String max);

  /// No description provided for @listingCurrency.
  ///
  /// In az, this message translates to:
  /// **'Valyuta'**
  String get listingCurrency;

  /// No description provided for @listingMileage.
  ///
  /// In az, this message translates to:
  /// **'Yürüş'**
  String get listingMileage;

  /// No description provided for @listingMileageUnit.
  ///
  /// In az, this message translates to:
  /// **'Yürüş vahidi'**
  String get listingMileageUnit;

  /// No description provided for @listingCondition.
  ///
  /// In az, this message translates to:
  /// **'Avtomobilin vəziyyəti'**
  String get listingCondition;

  /// No description provided for @listingConditionNew.
  ///
  /// In az, this message translates to:
  /// **'Yeni'**
  String get listingConditionNew;

  /// No description provided for @listingConditionUsed.
  ///
  /// In az, this message translates to:
  /// **'İşlənmiş'**
  String get listingConditionUsed;

  /// No description provided for @listingConditionCertified.
  ///
  /// In az, this message translates to:
  /// **'Sertifikatlı işlənmiş'**
  String get listingConditionCertified;

  /// No description provided for @listingBack.
  ///
  /// In az, this message translates to:
  /// **'Geri'**
  String get listingBack;

  /// No description provided for @listingContactTitle.
  ///
  /// In az, this message translates to:
  /// **'Əlaqə məlumatları'**
  String get listingContactTitle;

  /// No description provided for @listingColor.
  ///
  /// In az, this message translates to:
  /// **'Rəng'**
  String get listingColor;

  /// No description provided for @listingContactName.
  ///
  /// In az, this message translates to:
  /// **'Adınız'**
  String get listingContactName;

  /// No description provided for @listingContactPhone.
  ///
  /// In az, this message translates to:
  /// **'Telefon (+994XXXXXXXXX)'**
  String get listingContactPhone;

  /// No description provided for @listingContactPhoneInvalid.
  ///
  /// In az, this message translates to:
  /// **'Düzgün mobil və ya şəhər nömrəsi daxil edin (məs: 050 123 45 67, 012 345 67 89).'**
  String get listingContactPhoneInvalid;

  /// No description provided for @listingContactDealerLocked.
  ///
  /// In az, this message translates to:
  /// **'Salon adı və nömrəsi elan üzrə dəyişdirilə bilmir.'**
  String get listingContactDealerLocked;

  /// No description provided for @listingContactEmail.
  ///
  /// In az, this message translates to:
  /// **'E-poçt (istəyə bağlı)'**
  String get listingContactEmail;

  /// No description provided for @listingLocation.
  ///
  /// In az, this message translates to:
  /// **'Şəhər'**
  String get listingLocation;

  /// No description provided for @listingLocationPlaceholder.
  ///
  /// In az, this message translates to:
  /// **'Şəhər seçin'**
  String get listingLocationPlaceholder;

  /// No description provided for @listingDescriptionTitle.
  ///
  /// In az, this message translates to:
  /// **'Təsvir'**
  String get listingDescriptionTitle;

  /// No description provided for @listingDescription.
  ///
  /// In az, this message translates to:
  /// **'Təsvir'**
  String get listingDescription;

  /// No description provided for @listingMediaTitle.
  ///
  /// In az, this message translates to:
  /// **'Şəkil və video'**
  String get listingMediaTitle;

  /// No description provided for @listingMediaDescription.
  ///
  /// In az, this message translates to:
  /// **'Ən az 3, ən çox 25 şəkil əlavə edin. Bir video əlavə etmək olar.'**
  String get listingMediaDescription;

  /// No description provided for @listingMediaRequiredAnglesTitle.
  ///
  /// In az, this message translates to:
  /// **'Mütləq bucaqlar: {count}/{total}'**
  String listingMediaRequiredAnglesTitle(int count, int total);

  /// No description provided for @listingMediaAngleFront.
  ///
  /// In az, this message translates to:
  /// **'Ön görünüşü'**
  String get listingMediaAngleFront;

  /// No description provided for @listingMediaAngleRear.
  ///
  /// In az, this message translates to:
  /// **'Arxa görünüşü'**
  String get listingMediaAngleRear;

  /// No description provided for @listingMediaAngleDashboard.
  ///
  /// In az, this message translates to:
  /// **'Ön panel'**
  String get listingMediaAngleDashboard;

  /// No description provided for @listingMediaCamera.
  ///
  /// In az, this message translates to:
  /// **'Şəkil çək'**
  String get listingMediaCamera;

  /// No description provided for @listingMediaGallery.
  ///
  /// In az, this message translates to:
  /// **'Qalereyadan seç'**
  String get listingMediaGallery;

  /// No description provided for @listingMediaVideo.
  ///
  /// In az, this message translates to:
  /// **'Video'**
  String get listingMediaVideo;

  /// No description provided for @listingMediaGalleryVideo.
  ///
  /// In az, this message translates to:
  /// **'Qalereya'**
  String get listingMediaGalleryVideo;

  /// No description provided for @listingMediaRecordVideo.
  ///
  /// In az, this message translates to:
  /// **'Video çək'**
  String get listingMediaRecordVideo;

  /// No description provided for @listingMediaPhotoWarning.
  ///
  /// In az, this message translates to:
  /// **'Qadağandır! Skrinşotlar, çərçivəli, bulanıq və avtomobilə aid olmayan şəkillər.'**
  String get listingMediaPhotoWarning;

  /// No description provided for @listingMediaPhotoLimits.
  ///
  /// In az, this message translates to:
  /// **'Minimum 3 şəkil, maksimum 25 şəkil.'**
  String get listingMediaPhotoLimits;

  /// No description provided for @listingMediaVideoOptionalBadge.
  ///
  /// In az, this message translates to:
  /// **'İstəyə bağlı'**
  String get listingMediaVideoOptionalBadge;

  /// No description provided for @listingMediaVideoGuidance.
  ///
  /// In az, this message translates to:
  /// **'Üfüqi formatda çəkin. 30-60 saniyə idealdır — ətrafı, salonu və detalları göstərin.'**
  String get listingMediaVideoGuidance;

  /// No description provided for @listingMediaVideoSpec.
  ///
  /// In az, this message translates to:
  /// **'MP4, MOV · 5-90 san. · Maks. 200MB · İstəyə bağlı 1 video'**
  String get listingMediaVideoSpec;

  /// No description provided for @listingMediaSummary.
  ///
  /// In az, this message translates to:
  /// **'Minimum 3, maksimum 25 şəkil. Video istəyə bağlıdır (1 ədəd, 5-90 san.).'**
  String get listingMediaSummary;

  /// No description provided for @listingMediaPrivacy.
  ///
  /// In az, this message translates to:
  /// **'Yalnız seçdiyiniz fayllar yüklənir. Şəkillər emal edilərkən metadata saxlanılmır.'**
  String get listingMediaPrivacy;

  /// No description provided for @listingMediaPermissionDenied.
  ///
  /// In az, this message translates to:
  /// **'Kamera, mikrofon və ya foto icazəsi verilməyib. Cihaz ayarlarından icazəni aktiv edin.'**
  String get listingMediaPermissionDenied;

  /// No description provided for @listingMediaPickerError.
  ///
  /// In az, this message translates to:
  /// **'Media seçmək mümkün olmadı.'**
  String get listingMediaPickerError;

  /// No description provided for @listingMediaDuplicate.
  ///
  /// In az, this message translates to:
  /// **'Bu fayl artıq əlavə edilib.'**
  String get listingMediaDuplicate;

  /// No description provided for @listingMediaTypeError.
  ///
  /// In az, this message translates to:
  /// **'Bu fayl formatı dəstəklənmir.'**
  String get listingMediaTypeError;

  /// No description provided for @listingMediaSizeError.
  ///
  /// In az, this message translates to:
  /// **'Fayl icazə verilən ölçüdən böyükdür.'**
  String get listingMediaSizeError;

  /// No description provided for @listingMediaImageLimit.
  ///
  /// In az, this message translates to:
  /// **'Maksimum 25 şəkil əlavə etmək olar.'**
  String get listingMediaImageLimit;

  /// No description provided for @listingMediaVideoLimit.
  ///
  /// In az, this message translates to:
  /// **'Yalnız bir video əlavə etmək olar.'**
  String get listingMediaVideoLimit;

  /// No description provided for @listingMediaQueued.
  ///
  /// In az, this message translates to:
  /// **'Yüklənməyə hazırdır'**
  String get listingMediaQueued;

  /// No description provided for @listingMediaUploaded.
  ///
  /// In az, this message translates to:
  /// **'Yükləndi'**
  String get listingMediaUploaded;

  /// No description provided for @listingMediaFailed.
  ///
  /// In az, this message translates to:
  /// **'Yükləmə alınmadı — yenidən cəhd edin'**
  String get listingMediaFailed;

  /// No description provided for @listingMediaErrorUnsupportedType.
  ///
  /// In az, this message translates to:
  /// **'Dəstəklənməyən fayl formatı'**
  String get listingMediaErrorUnsupportedType;

  /// No description provided for @listingMediaErrorImageTooLarge.
  ///
  /// In az, this message translates to:
  /// **'Şəkil çox böyükdür (maks. 10 MB)'**
  String get listingMediaErrorImageTooLarge;

  /// No description provided for @listingMediaErrorVideoTooLarge.
  ///
  /// In az, this message translates to:
  /// **'Video çox böyükdür (maks. 200 MB)'**
  String get listingMediaErrorVideoTooLarge;

  /// No description provided for @listingMediaErrorImageDimensions.
  ///
  /// In az, this message translates to:
  /// **'Şəklin ölçüsü {width}×{height}px — tələb olunan aralıq: {min}px - {max}px (ən qısa/uzun kənar)'**
  String listingMediaErrorImageDimensions(
    String width,
    String height,
    String min,
    String max,
  );

  /// No description provided for @listingMediaErrorImageBlurry.
  ///
  /// In az, this message translates to:
  /// **'Şəkil çox bulanıqdır — daha aydın şəkil yükləyin'**
  String get listingMediaErrorImageBlurry;

  /// No description provided for @listingMediaErrorImageFramed.
  ///
  /// In az, this message translates to:
  /// **'Çərçivəli və ya bəzəkli şəkillər qəbul edilmir'**
  String get listingMediaErrorImageFramed;

  /// No description provided for @listingMediaErrorImageScreenshot.
  ///
  /// In az, this message translates to:
  /// **'Skrinşot və ekran şəkilləri qəbul edilmir'**
  String get listingMediaErrorImageScreenshot;

  /// No description provided for @listingMediaErrorDecodeFailed.
  ///
  /// In az, this message translates to:
  /// **'Fayl oxuna bilmədi — zədəli ola bilər. Başqa fayl sınayın.'**
  String get listingMediaErrorDecodeFailed;

  /// No description provided for @listingMediaErrorStorageReadFailed.
  ///
  /// In az, this message translates to:
  /// **'Fayl yoxlanıla bilmədi. Bir az sonra yenidən cəhd edin.'**
  String get listingMediaErrorStorageReadFailed;

  /// No description provided for @listingMediaErrorProbeFailed.
  ///
  /// In az, this message translates to:
  /// **'Faylın keyfiyyəti yoxlanıla bilmədi. Başqa fayl sınayın.'**
  String get listingMediaErrorProbeFailed;

  /// No description provided for @listingMediaErrorNotFound.
  ///
  /// In az, this message translates to:
  /// **'Media tapılmadı'**
  String get listingMediaErrorNotFound;

  /// No description provided for @listingMediaErrorRateLimit.
  ///
  /// In az, this message translates to:
  /// **'Qısa müddətdə çox sayda fayl yükləmə sorğusu göndərdiniz. Bir qədər gözləyib yenidən cəhd edin.'**
  String get listingMediaErrorRateLimit;

  /// No description provided for @listingMediaErrorNetwork.
  ///
  /// In az, this message translates to:
  /// **'İnternet bağlantısı kəsildi. Bağlantınızı yoxlayıb yenidən cəhd edin.'**
  String get listingMediaErrorNetwork;

  /// No description provided for @listingMediaCancelled.
  ///
  /// In az, this message translates to:
  /// **'Yükləmə dayandırıldı'**
  String get listingMediaCancelled;

  /// No description provided for @listingMediaUploadAll.
  ///
  /// In az, this message translates to:
  /// **'Hamısını yüklə'**
  String get listingMediaUploadAll;

  /// No description provided for @listingMediaPrimaryPhoto.
  ///
  /// In az, this message translates to:
  /// **'Əsas şəkil'**
  String get listingMediaPrimaryPhoto;

  /// No description provided for @listingMediaRemove.
  ///
  /// In az, this message translates to:
  /// **'Sil'**
  String get listingMediaRemove;

  /// No description provided for @listingMediaCancel.
  ///
  /// In az, this message translates to:
  /// **'Dayandır'**
  String get listingMediaCancel;

  /// No description provided for @listingMediaDurationError.
  ///
  /// In az, this message translates to:
  /// **'Video 5-600 saniyə aralığında olmalıdır.'**
  String get listingMediaDurationError;

  /// No description provided for @listingMediaTrimTitle.
  ///
  /// In az, this message translates to:
  /// **'Videonu kəsin'**
  String get listingMediaTrimTitle;

  /// No description provided for @listingMediaTrimDescription.
  ///
  /// In az, this message translates to:
  /// **'Elanda istifadə olunacaq hissəni seçin (maksimum {max} san.). Heç nə dəyişməsəniz, tam video yüklənəcək.'**
  String listingMediaTrimDescription(String max);

  /// No description provided for @listingMediaTrimSelected.
  ///
  /// In az, this message translates to:
  /// **'Seçilib: {seconds}s / {max}s maks.'**
  String listingMediaTrimSelected(String seconds, String max);

  /// No description provided for @listingMediaTrimStart.
  ///
  /// In az, this message translates to:
  /// **'Başlanğıc'**
  String get listingMediaTrimStart;

  /// No description provided for @listingMediaTrimEnd.
  ///
  /// In az, this message translates to:
  /// **'Son'**
  String get listingMediaTrimEnd;

  /// No description provided for @listingMediaTrimPlay.
  ///
  /// In az, this message translates to:
  /// **'Seçilmiş hissəni oynat'**
  String get listingMediaTrimPlay;

  /// No description provided for @listingMediaTrimPause.
  ///
  /// In az, this message translates to:
  /// **'Dayandır'**
  String get listingMediaTrimPause;

  /// No description provided for @listingMediaTrimConfirm.
  ///
  /// In az, this message translates to:
  /// **'Təsdiqlə və yüklə'**
  String get listingMediaTrimConfirm;

  /// No description provided for @listingMediaTrimCancel.
  ///
  /// In az, this message translates to:
  /// **'Ləğv et'**
  String get listingMediaTrimCancel;

  /// No description provided for @listingMediaTrimProcessing.
  ///
  /// In az, this message translates to:
  /// **'Kəsilir...'**
  String get listingMediaTrimProcessing;

  /// No description provided for @listingMediaTrimProcessingHint.
  ///
  /// In az, this message translates to:
  /// **'Video kəsilir və yüklənir — bu bir neçə saniyə çəkə bilər, səhifəni tərk etməyin.'**
  String get listingMediaTrimProcessingHint;

  /// No description provided for @listingMediaTrimFailed.
  ///
  /// In az, this message translates to:
  /// **'Video kəsilərkən xəta baş verdi. Yenidən cəhd edin.'**
  String get listingMediaTrimFailed;

  /// No description provided for @listingReviewTitle.
  ///
  /// In az, this message translates to:
  /// **'Elanı yoxlayın'**
  String get listingReviewTitle;

  /// No description provided for @listingAgreementPrefix.
  ///
  /// In az, this message translates to:
  /// **'Elanı yerləşdirməklə siz'**
  String get listingAgreementPrefix;

  /// No description provided for @listingAgreementTerms.
  ///
  /// In az, this message translates to:
  /// **'İstifadəçi razılaşması'**
  String get listingAgreementTerms;

  /// No description provided for @listingAgreementMiddle.
  ///
  /// In az, this message translates to:
  /// **'və'**
  String get listingAgreementMiddle;

  /// No description provided for @listingAgreementRules.
  ///
  /// In az, this message translates to:
  /// **'Elan yerləşdirmə qaydaları'**
  String get listingAgreementRules;

  /// No description provided for @listingAgreementSuffix.
  ///
  /// In az, this message translates to:
  /// **'ilə razılaşmış olursunuz.'**
  String get listingAgreementSuffix;

  /// No description provided for @listingModerationNotice.
  ///
  /// In az, this message translates to:
  /// **'Elanınız moderasiyadan keçdikdən sonra aktiv olacaq.'**
  String get listingModerationNotice;

  /// No description provided for @listingSubmit.
  ///
  /// In az, this message translates to:
  /// **'Elanı göndər'**
  String get listingSubmit;

  /// No description provided for @listingSubmitError.
  ///
  /// In az, this message translates to:
  /// **'Elan göndərilmədi. Məlumatları və internet bağlantısını yoxlayıb yenidən cəhd edin.'**
  String get listingSubmitError;

  /// No description provided for @listingSubmitErrorRateLimit.
  ///
  /// In az, this message translates to:
  /// **'Elan yaratma limitinə çatdınız (saatlıq və ya gündəlik). Bir az sonra yenidən cəhd edin.'**
  String get listingSubmitErrorRateLimit;

  /// No description provided for @listingSubmitErrorPendingLimit.
  ///
  /// In az, this message translates to:
  /// **'Gözləmədə olan elan limitinə çatdınız. Mövcud elanlar yoxlanılana qədər gözləyin.'**
  String get listingSubmitErrorPendingLimit;

  /// No description provided for @listingSubmitErrorDuplicate.
  ///
  /// In az, this message translates to:
  /// **'Bu avtomobil üçün oxşar elan artıq mövcuddur.'**
  String get listingSubmitErrorDuplicate;

  /// No description provided for @listingSubmitErrorAccountDisabled.
  ///
  /// In az, this message translates to:
  /// **'Hesabınız deaktiv edilib — elan yerləşdirmək olmur.'**
  String get listingSubmitErrorAccountDisabled;

  /// No description provided for @listingSubmitErrorDealerDisabled.
  ///
  /// In az, this message translates to:
  /// **'Bu salonun hesabı admin tərəfindən bloklanıb — salon adından əməliyyat etmək olmur.'**
  String get listingSubmitErrorDealerDisabled;

  /// No description provided for @listingSubmitErrorDealerPermission.
  ///
  /// In az, this message translates to:
  /// **'Bu əməliyyat sizin rolunuz üçün deyil — salonun sahibi və ya menecerindən xahiş edin.'**
  String get listingSubmitErrorDealerPermission;

  /// No description provided for @listingSubmitErrorOrderNotAuthorized.
  ///
  /// In az, this message translates to:
  /// **'Bu marka üçün sifarişlə elan vermək səlahiyyətiniz yoxdur.'**
  String get listingSubmitErrorOrderNotAuthorized;

  /// No description provided for @listingSubmitErrorOrderDisabled.
  ///
  /// In az, this message translates to:
  /// **'Sifarişlə elanlar hazırda aktiv deyil.'**
  String get listingSubmitErrorOrderDisabled;

  /// No description provided for @listingSubmitErrorOrderMinPhotos.
  ///
  /// In az, this message translates to:
  /// **'Sifarişlə elan üçün ən azı 7 şəkil lazımdır.'**
  String get listingSubmitErrorOrderMinPhotos;

  /// No description provided for @listingSubmitErrorNewConditionConflict.
  ///
  /// In az, this message translates to:
  /// **'0 km olan yeni avtomobil qəzalı, rənglənmiş və ya hissə üçün ola bilməz.'**
  String get listingSubmitErrorNewConditionConflict;

  /// No description provided for @listingSubmitErrorNameProfane.
  ///
  /// In az, this message translates to:
  /// **'Adda təhqiredici və ya uyğunsuz söz ola bilməz.'**
  String get listingSubmitErrorNameProfane;

  /// No description provided for @listingSubmitErrorNotOwned.
  ///
  /// In az, this message translates to:
  /// **'Bu elan sizə aid deyil.'**
  String get listingSubmitErrorNotOwned;

  /// No description provided for @listingSubmitErrorMediaNotAuthorized.
  ///
  /// In az, this message translates to:
  /// **'Şəkillərdən biri bu elana əlavə edilə bilmir. Şəkilləri silib yenidən yükləyin.'**
  String get listingSubmitErrorMediaNotAuthorized;

  /// No description provided for @listingSubmitErrorInvalid.
  ///
  /// In az, this message translates to:
  /// **'Bəzi məlumatlar server tərəfindən qəbul edilmədi. Sahələri yoxlayıb yenidən cəhd edin.'**
  String get listingSubmitErrorInvalid;

  /// No description provided for @listingSubmitErrorNetwork.
  ///
  /// In az, this message translates to:
  /// **'İnternet bağlantısı yoxdur. Bağlantını yoxlayıb yenidən cəhd edin.'**
  String get listingSubmitErrorNetwork;

  /// No description provided for @listingSubmitErrorSessionExpired.
  ///
  /// In az, this message translates to:
  /// **'Sessiyanın vaxtı bitib. Yenidən daxil olub elanı göndərin.'**
  String get listingSubmitErrorSessionExpired;

  /// No description provided for @listingSubmitLoginPrompt.
  ///
  /// In az, this message translates to:
  /// **'Elanı dərc etmək üçün mobil nömrənizi təsdiqləyin'**
  String get listingSubmitLoginPrompt;

  /// No description provided for @listingSubmitMediaPending.
  ///
  /// In az, this message translates to:
  /// **'Şəkil/video yüklənməsi tamamlanmadı. Yenidən cəhd edin.'**
  String get listingSubmitMediaPending;

  /// No description provided for @listingOptionSearchHint.
  ///
  /// In az, this message translates to:
  /// **'Axtarın'**
  String get listingOptionSearchHint;

  /// No description provided for @listingOptionSearchEmpty.
  ///
  /// In az, this message translates to:
  /// **'Nəticə tapılmadı'**
  String get listingOptionSearchEmpty;

  /// No description provided for @listingOptionClearTooltip.
  ///
  /// In az, this message translates to:
  /// **'Seçimi sıfırla'**
  String get listingOptionClearTooltip;

  /// No description provided for @managedListingsTitle.
  ///
  /// In az, this message translates to:
  /// **'Elanlarım'**
  String get managedListingsTitle;

  /// No description provided for @managedListingsEmpty.
  ///
  /// In az, this message translates to:
  /// **'Hələ elanınız yoxdur.'**
  String get managedListingsEmpty;

  /// No description provided for @managedListingsCount.
  ///
  /// In az, this message translates to:
  /// **'{count} elan'**
  String managedListingsCount(int count);

  /// No description provided for @managedListingEdit.
  ///
  /// In az, this message translates to:
  /// **'Redaktə et'**
  String get managedListingEdit;

  /// No description provided for @managedListingStatusPending.
  ///
  /// In az, this message translates to:
  /// **'Yoxlanılır'**
  String get managedListingStatusPending;

  /// No description provided for @managedListingStatusActive.
  ///
  /// In az, this message translates to:
  /// **'Aktiv'**
  String get managedListingStatusActive;

  /// No description provided for @managedListingStatusSold.
  ///
  /// In az, this message translates to:
  /// **'Satılıb'**
  String get managedListingStatusSold;

  /// No description provided for @managedListingStatusRejected.
  ///
  /// In az, this message translates to:
  /// **'İmtina edilib'**
  String get managedListingStatusRejected;

  /// No description provided for @managedListingStatusArchived.
  ///
  /// In az, this message translates to:
  /// **'Arxivdə'**
  String get managedListingStatusArchived;

  /// No description provided for @managedListingStatusExpired.
  ///
  /// In az, this message translates to:
  /// **'Müddəti bitib'**
  String get managedListingStatusExpired;

  /// No description provided for @managedListingRejectedReason.
  ///
  /// In az, this message translates to:
  /// **'İmtina səbəbi: {reason}'**
  String managedListingRejectedReason(String reason);

  /// No description provided for @managedListingsLoadMore.
  ///
  /// In az, this message translates to:
  /// **'Daha çox göstər'**
  String get managedListingsLoadMore;

  /// No description provided for @managedListingsLoadError.
  ///
  /// In az, this message translates to:
  /// **'Elanlar yüklənmədi. Yenidən cəhd edin.'**
  String get managedListingsLoadError;

  /// No description provided for @listingEditTitle.
  ///
  /// In az, this message translates to:
  /// **'Elanı redaktə et'**
  String get listingEditTitle;

  /// No description provided for @listingUpdate.
  ///
  /// In az, this message translates to:
  /// **'Dəyişiklikləri göndər'**
  String get listingUpdate;

  /// No description provided for @managedListingMarkSold.
  ///
  /// In az, this message translates to:
  /// **'Satıldı kimi işarələ'**
  String get managedListingMarkSold;

  /// No description provided for @managedListingDelete.
  ///
  /// In az, this message translates to:
  /// **'Sil'**
  String get managedListingDelete;

  /// No description provided for @managedListingSoldConfirmTitle.
  ///
  /// In az, this message translates to:
  /// **'Elan satılıb?'**
  String get managedListingSoldConfirmTitle;

  /// No description provided for @managedListingSoldConfirmBody.
  ///
  /// In az, this message translates to:
  /// **'Elan satıldı kimi işarələnəcək və aktiv axtarış nəticələrindən çıxarılacaq.'**
  String get managedListingSoldConfirmBody;

  /// No description provided for @managedListingDeleteConfirmTitle.
  ///
  /// In az, this message translates to:
  /// **'Elanı silmək?'**
  String get managedListingDeleteConfirmTitle;

  /// No description provided for @managedListingDeleteConfirmBody.
  ///
  /// In az, this message translates to:
  /// **'Bu əməliyyat geri qaytarılmır.'**
  String get managedListingDeleteConfirmBody;

  /// No description provided for @managedListingCancel.
  ///
  /// In az, this message translates to:
  /// **'Ləğv et'**
  String get managedListingCancel;

  /// No description provided for @managedListingActionError.
  ///
  /// In az, this message translates to:
  /// **'Əməliyyat baş tutmadı. Yenidən cəhd edin.'**
  String get managedListingActionError;

  /// No description provided for @managedListingBumpAction.
  ///
  /// In az, this message translates to:
  /// **'İrəli çək'**
  String get managedListingBumpAction;

  /// No description provided for @managedListingBumpAvailableAt.
  ///
  /// In az, this message translates to:
  /// **'{time}-də yenidən'**
  String managedListingBumpAvailableAt(String time);

  /// No description provided for @managedListingBumpSuccess.
  ///
  /// In az, this message translates to:
  /// **'Elan irəli çəkildi'**
  String get managedListingBumpSuccess;

  /// No description provided for @managedListingReactivateAction.
  ///
  /// In az, this message translates to:
  /// **'Yenidən aktivləşdir'**
  String get managedListingReactivateAction;

  /// No description provided for @managedListingReactivateSuccess.
  ///
  /// In az, this message translates to:
  /// **'Elan yenidən aktivləşdirildi'**
  String get managedListingReactivateSuccess;

  /// No description provided for @listingAvailableByOrder.
  ///
  /// In az, this message translates to:
  /// **'Sifarişlə'**
  String get listingAvailableByOrder;

  /// No description provided for @listingAvailableByOrderDescription.
  ///
  /// In az, this message translates to:
  /// **'Bu marka üzrə sifarişlə satış icazəniz var.'**
  String get listingAvailableByOrderDescription;

  /// No description provided for @listingCustomsTitle.
  ///
  /// In az, this message translates to:
  /// **'Gömrük avtomatik hesablanır'**
  String get listingCustomsTitle;

  /// No description provided for @listingCustomsHint.
  ///
  /// In az, this message translates to:
  /// **'Qiymət sahəsinə avtomobilin Bakıya çatdırılmış qiymətini (Bakı təhvili, gömrüksüz) yazın. Gömrük rüsumunu sistem özü hesablayır — sizdən yalnız avtomobilin haradan gətirildiyini seçmək tələb olunur.'**
  String get listingCustomsHint;

  /// No description provided for @listingCustomsInfo.
  ///
  /// In az, this message translates to:
  /// **'Gömrük rüsumu Dövlət Gömrük Komitəsinin rəsmi kalkulyatoru ilə hesablanır: buraxılış ili, yanacaq növü, mühərrik həcmi, qiymət və avtomobilin haradan gətirildiyi nəzərə alınır. Elan yadda saxlananda məbləğ serverdə yenidən hesablanır. Alıcı elanda «Qiymət nədən ibarətdir» blokunda Bakı təhvilini və gömrüyü, böyük qiymət kimi isə ≈ Bakı təhvili + gömrük görür.'**
  String get listingCustomsInfo;

  /// No description provided for @listingCustomsOriginOtherDesc.
  ///
  /// In az, this message translates to:
  /// **'Avropa, ABŞ, Koreya, Çin, Yaponiya, BƏƏ və s. İdxal rüsumu tətbiq olunur — sifarişlə avtomobillərin əksəriyyəti bu qrupdadır.'**
  String get listingCustomsOriginOtherDesc;

  /// No description provided for @listingCustomsOriginFreeTradeDesc.
  ///
  /// In az, this message translates to:
  /// **'Avtomobil həm azad ticarət ölkəsində istehsal olunub, həm də oradan gətirilirsə idxal rüsumu tutulmur.'**
  String get listingCustomsOriginFreeTradeDesc;

  /// No description provided for @listingCustomsBuyerSees.
  ///
  /// In az, this message translates to:
  /// **'Alıcı elanda görəcək'**
  String get listingCustomsBuyerSees;

  /// No description provided for @listingCustomsHeadline.
  ///
  /// In az, this message translates to:
  /// **'Elanın qiyməti'**
  String get listingCustomsHeadline;

  /// No description provided for @listingCustomsFreeTradeCountries.
  ///
  /// In az, this message translates to:
  /// **'Azad ticarət sazişi olan ölkələr: Rusiya, Gürcüstan, Moldova, Ukrayna, Özbəkistan, Türkmənistan, Qazaxıstan, Qırğızıstan, Tacikistan. Avtomobil həm bu ölkədə istehsal olunubsa, həm də oradan gətirilirsə idxal rüsumu tutulmur.'**
  String get listingCustomsFreeTradeCountries;

  /// No description provided for @listingCustomsInfoTitle.
  ///
  /// In az, this message translates to:
  /// **'Necə hesablanır'**
  String get listingCustomsInfoTitle;

  /// No description provided for @listingCustomsOriginLabel.
  ///
  /// In az, this message translates to:
  /// **'Avtomobil haradan gətirilir?'**
  String get listingCustomsOriginLabel;

  /// No description provided for @listingCustomsOriginOther.
  ///
  /// In az, this message translates to:
  /// **'Digər ölkələr'**
  String get listingCustomsOriginOther;

  /// No description provided for @listingCustomsOriginFreeTrade.
  ///
  /// In az, this message translates to:
  /// **'Azad ticarət ölkəsi'**
  String get listingCustomsOriginFreeTrade;

  /// No description provided for @listingCustomsNeedsSpecs.
  ///
  /// In az, this message translates to:
  /// **'Gömrüyü görmək üçün il, yanacaq növü, mühərrik həcmi və qiyməti doldurun.'**
  String get listingCustomsNeedsSpecs;

  /// No description provided for @listingCustomsLoading.
  ///
  /// In az, this message translates to:
  /// **'Gömrük hesablanır…'**
  String get listingCustomsLoading;

  /// No description provided for @listingCustomsUnavailable.
  ///
  /// In az, this message translates to:
  /// **'Gömrük kalkulyatoru hazırda cavab vermir — məbləğ elan dərc olunduqdan sonra avtomatik hesablanacaq.'**
  String get listingCustomsUnavailable;

  /// No description provided for @orderPriceTitle.
  ///
  /// In az, this message translates to:
  /// **'Qiymət nədən ibarətdir'**
  String get orderPriceTitle;

  /// No description provided for @orderPriceDelivery.
  ///
  /// In az, this message translates to:
  /// **'Bakı təhvili'**
  String get orderPriceDelivery;

  /// No description provided for @orderPriceCustoms.
  ///
  /// In az, this message translates to:
  /// **'Gömrük xərcləri'**
  String get orderPriceCustoms;

  /// No description provided for @orderPriceCustomsPending.
  ///
  /// In az, this message translates to:
  /// **'Gömrük xərcləri hesablanır…'**
  String get orderPriceCustomsPending;

  /// No description provided for @orderPriceCityAbroad.
  ///
  /// In az, this message translates to:
  /// **'Xaricdən gətirilir'**
  String get orderPriceCityAbroad;

  /// No description provided for @listingOrderRequiredTitle.
  ///
  /// In az, this message translates to:
  /// **'Sifarişlə elan'**
  String get listingOrderRequiredTitle;

  /// No description provided for @listingOrderRequiredDescription.
  ///
  /// In az, this message translates to:
  /// **'Bu elan yalnız sifarişlə və təsdiqlənmiş markalar üzrə yerləşdirilir.'**
  String get listingOrderRequiredDescription;

  /// No description provided for @listingMediaMinimumDescription.
  ///
  /// In az, this message translates to:
  /// **'Minimum {count} şəkil əlavə edib bütün faylları yükləyin.'**
  String listingMediaMinimumDescription(int count);

  /// No description provided for @listingPolicyLoadError.
  ///
  /// In az, this message translates to:
  /// **'Elan yerləşdirmə qaydaları yüklənmədi. İnternet bağlantısını yoxlayıb yenidən cəhd edin.'**
  String get listingPolicyLoadError;

  /// No description provided for @listingPolicyCreationBlocked.
  ///
  /// In az, this message translates to:
  /// **'Elan yerləşdirmək hazırda mümkün deyil. Təsdiqlənmiş markalarınızı və Sifarişlə xidmətinin aktivliyini yoxlayın.'**
  String get listingPolicyCreationBlocked;
}

class _AppLocalizationsDelegate
    extends LocalizationsDelegate<AppLocalizations> {
  const _AppLocalizationsDelegate();

  @override
  Future<AppLocalizations> load(Locale locale) {
    return SynchronousFuture<AppLocalizations>(lookupAppLocalizations(locale));
  }

  @override
  bool isSupported(Locale locale) =>
      <String>['az', 'en', 'ru'].contains(locale.languageCode);

  @override
  bool shouldReload(_AppLocalizationsDelegate old) => false;
}

AppLocalizations lookupAppLocalizations(Locale locale) {
  // Lookup logic when only language code is specified.
  switch (locale.languageCode) {
    case 'az':
      return AppLocalizationsAz();
    case 'en':
      return AppLocalizationsEn();
    case 'ru':
      return AppLocalizationsRu();
  }

  throw FlutterError(
    'AppLocalizations.delegate failed to load unsupported locale "$locale". This is likely '
    'an issue with the localizations generation tool. Please file an issue '
    'on GitHub with a reproducible sample app and the gen-l10n configuration '
    'that was used.',
  );
}
