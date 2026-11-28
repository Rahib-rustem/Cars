// ignore: unused_import
import 'package:intl/intl.dart' as intl;
import 'app_localizations.dart';

// ignore_for_file: type=lint

/// The translations for English (`en`).
class AppLocalizationsEn extends AppLocalizations {
  AppLocalizationsEn([String locale = 'en']) : super(locale);

  @override
  String get appTitle => 'Avtoline';

  @override
  String get homeHeadline => 'The automotive world in one place';

  @override
  String get homeDescription => 'Discover vehicle listings with ease.';

  @override
  String get browseListings => 'Browse listings';

  @override
  String get homeBrowseHint => 'Thousands of car listings';

  @override
  String get searchTitle => 'Search';

  @override
  String get searchPlaceholderPrefix => 'e.g.';

  @override
  String get searchExample1 => 'Mercedes E200';

  @override
  String get searchExample2 => 'Toyota Prius 2015';

  @override
  String get searchExample3 => 'cheap Kia Sportage';

  @override
  String get searchExample4 => 'BMW X5 2020';

  @override
  String get searchLoading => 'Searching...';

  @override
  String get searchEmpty => 'No results found';

  @override
  String get searchClear => 'Reset';

  @override
  String searchResultCount(int count) {
    return '$count listings';
  }

  @override
  String get catalogTitle => 'Vehicles';

  @override
  String get catalogFilter => 'Filter';

  @override
  String get catalogFiltersTitle => 'Filters';

  @override
  String get catalogFilterReset => 'Reset';

  @override
  String get catalogFilterOptionsError =>
      'Makes and models could not be loaded.';

  @override
  String get catalogEmptyTitle => 'No matching listings';

  @override
  String get catalogEmptyDescription => 'Adjust the filters and try again.';

  @override
  String get catalogErrorTitle => 'Unable to load listings';

  @override
  String get catalogOfflineTitle => 'No internet connection';

  @override
  String get catalogRetry => 'Try again';

  @override
  String get catalogLoadMore => 'Show more';

  @override
  String get catalogPartialError =>
      'New listings could not be loaded. Showing current results.';

  @override
  String get catalogMake => 'Make';

  @override
  String get catalogModel => 'Model';

  @override
  String get catalogAllOtherMakes => 'All other makes';

  @override
  String get catalogAllModels => 'All models';

  @override
  String listingModelMatched(String model) {
    return '$model is in this group';
  }

  @override
  String get catalogFilterPriceRange => 'Price (₼)';

  @override
  String get catalogFilterYearRange => 'Year';

  @override
  String get catalogFilterPriceLabel => 'Price';

  @override
  String get catalogFilterYearLabel => 'Year';

  @override
  String get catalogApplyFilter => 'Search';

  @override
  String get catalogClearFilter => 'Clear';

  @override
  String get catalogFilterClearAll => 'Clear all filters';

  @override
  String get catalogFilterSectionMain => 'Main';

  @override
  String get catalogFilterSectionSpecs => 'Specifications';

  @override
  String get catalogFilterAnyCity => 'Any city';

  @override
  String get catalogFilterAdvancedMore => 'Advanced search';

  @override
  String get catalogFilterShowCompact => 'Show compact';

  @override
  String get catalogFilterAvailability => 'Availability';

  @override
  String get catalogAvailabilityInStock => 'In stock';

  @override
  String get catalogAvailabilityByOrder => 'By order';

  @override
  String get catalogFilterSectionTech => 'Technical specs';

  @override
  String get catalogFilterSectionHistory => 'Condition';

  @override
  String get catalogFilterSectionOther => 'Other';

  @override
  String get catalogConditionAll => 'All';

  @override
  String get catalogConditionNew => 'New';

  @override
  String get catalogConditionUsed => 'Used';

  @override
  String get catalogFuelGasoline => 'Gasoline';

  @override
  String get catalogFuelDiesel => 'Diesel';

  @override
  String get catalogFuelElectric => 'Electric';

  @override
  String get catalogFuelHybrid => 'Hybrid';

  @override
  String get catalogFuelPlugInHybrid => 'Plug-in hybrid';

  @override
  String get catalogFuelLpg => 'LPG';

  @override
  String get catalogFuelCng => 'CNG';

  @override
  String get catalogTransmissionManual => 'Manual';

  @override
  String get catalogTransmissionAutomatic => 'Automatic';

  @override
  String get catalogTransmissionCvt => 'CVT';

  @override
  String get catalogTransmissionSemiAutomatic => 'Semi-automatic';

  @override
  String get catalogBodySedan => 'Sedan';

  @override
  String get catalogBodyHatchback => 'Hatchback';

  @override
  String get catalogBodyWagon => 'Wagon';

  @override
  String get catalogBodyCoupe => 'Coupe';

  @override
  String get catalogBodyCabrio => 'Cabriolet';

  @override
  String get catalogBodySuv => 'Offroader / SUV';

  @override
  String get catalogBodyPickup => 'Pickup';

  @override
  String get catalogBodyMinivan => 'Minivan';

  @override
  String get catalogBodyMicrobus => 'Microbus';

  @override
  String get catalogBodyVan => 'Van';

  @override
  String get catalogFilterMileageRange => 'Mileage (km)';

  @override
  String get catalogFilterEngineRange => 'Engine size (cc)';

  @override
  String get catalogFilterPowerRange => 'Power (hp)';

  @override
  String get catalogFilterFrom => 'min';

  @override
  String get catalogFilterTo => 'max';

  @override
  String get catalogFilterFuelType => 'Fuel type';

  @override
  String get catalogFilterTransmission => 'Transmission';

  @override
  String get catalogFilterDrivetrain => 'Drivetrain';

  @override
  String get catalogFilterColor => 'Color';

  @override
  String get catalogFilterDoors => 'Doors';

  @override
  String get catalogFilterSeats => 'Seats';

  @override
  String get catalogFilterMarket => 'Market';

  @override
  String get catalogFilterBodyType => 'Body type';

  @override
  String get catalogFilterCondition => 'Condition';

  @override
  String get catalogFilterLocation => 'City';

  @override
  String get catalogFilterCredit => 'Credit';

  @override
  String get catalogFilterBarter => 'Barter';

  @override
  String get catalogFilterNoHit => 'No accidents';

  @override
  String get catalogFilterNoPainted => 'Not repainted';

  @override
  String get catalogFilterNoForParts => 'Not for parts';

  @override
  String get catalogFilterVinVerified => 'VIN verified';

  @override
  String get catalogFilterSellerType => 'Seller';

  @override
  String get catalogFilterSellerAll => 'All';

  @override
  String get catalogFilterSellerDealer => 'Dealer';

  @override
  String get catalogFilterSellerPrivate => 'Private';

  @override
  String get catalogFilterSort => 'Sort';

  @override
  String get catalogFilterExtras => 'Equipment';

  @override
  String get catalogFilterId => 'Listing ID';

  @override
  String get catalogFilterSuggestLoading => 'Searching…';

  @override
  String get catalogFilterSuggestEmpty => 'No results';

  @override
  String get catalogFilterPopularMakes => 'Popular makes';

  @override
  String get catalogBadgeAccidentDamaged => 'Accident-damaged';

  @override
  String get catalogBadgeAvailableByOrder => 'By order';

  @override
  String get catalogBadgeSalon => 'Showroom';

  @override
  String get catalogBadgeOfficial => 'Official';

  @override
  String get catalogBadgeBarter => 'Barter available';

  @override
  String get catalogBadgeCredit => 'Credit available';

  @override
  String get catalogBadgeVin => 'VIN';

  @override
  String catalogPriceApproxAzn(String price) {
    return '≈ $price';
  }

  @override
  String get catalogYearSuffix => 'yr';

  @override
  String catalogResultsCount(int count) {
    return '$count listings found';
  }

  @override
  String get catalogPriceOnRequest => 'Price on request';

  @override
  String catalogMileage(String value) {
    return '$value km';
  }

  @override
  String get detailTitle => 'Listing details';

  @override
  String detailListingIdShort(int id) {
    return 'No. $id';
  }

  @override
  String get detailListingIdCopy => 'Copy listing number';

  @override
  String get detailListingIdCopied => 'Listing number copied';

  @override
  String get detailYearSuffix => 'year';

  @override
  String get detailKmUnit => 'km';

  @override
  String get detailDescription => 'Description';

  @override
  String get detailSpecifications => 'Specifications';

  @override
  String get catalogSimilarListings => 'Similar listings';

  @override
  String get detailSeller => 'Seller';

  @override
  String get detailEstimatedPrice => 'Estimated price';

  @override
  String get detailOfficialOrderNotice =>
      'Not in stock. Delivered to order by the official representative.';

  @override
  String get detailOrderNotice => 'Not in stock. Delivered to order.';

  @override
  String get detailCustomsIncluded => 'Customs duty included';

  @override
  String get detailCustomsNotIncluded => 'Customs duty not included';

  @override
  String get detailSellerPrivateFallback => 'Private';

  @override
  String get detailVerifiedDealer => 'Verified dealer';

  @override
  String get detailOfficialDistributor => 'Official representative';

  @override
  String get dealerCardCta => 'Learn more';

  @override
  String get dealerProfileTitle => 'Dealer profile';

  @override
  String get dealerDirectoryTitle => 'Dealers';

  @override
  String get dealerDirectorySearchHint => 'Search dealers';

  @override
  String get autoServicesTitle => 'Showrooms';

  @override
  String get autoServicesBannerTitle => 'Open your showroom on Avtoline';

  @override
  String get autoServicesBannerDesc =>
      'A free showroom page: all your stock in one place, in front of thousands of buyers.';

  @override
  String get autoServicesCreatePage => 'Create showroom';

  @override
  String get dealerDirectoryEmptyTitle => 'No dealers found';

  @override
  String get dealerDirectoryErrorTitle => 'Unable to load dealers';

  @override
  String dealerListingsCount(int count) {
    return '$count listings';
  }

  @override
  String dealerActiveListingsCount(int count) {
    return '$count active listings';
  }

  @override
  String get dealerListingsSectionTitle => 'Listings';

  @override
  String get dealerMakesAll => 'All';

  @override
  String get dealerListingsLoadError => 'Unable to load listings';

  @override
  String get dealerNoListings => 'No active listings';

  @override
  String get detailYear => 'Model year';

  @override
  String get detailMileage => 'Mileage';

  @override
  String get detailFuel => 'Fuel';

  @override
  String get detailTransmission => 'Transmission';

  @override
  String get detailBodyType => 'Body type';

  @override
  String get detailEngine => 'Engine';

  @override
  String get detailHorsepower => 'Horsepower';

  @override
  String get detailColor => 'Color';

  @override
  String get detailLocation => 'Location';

  @override
  String get detailCondition => 'Condition';

  @override
  String get detailHasHit => 'In an accident';

  @override
  String get detailAccidentDamaged => 'Accident damaged';

  @override
  String get detailPainted => 'Repainted';

  @override
  String get detailForParts => 'For parts';

  @override
  String get detailDoors => 'Doors';

  @override
  String get detailSeats => 'Seats';

  @override
  String get detailDrivetrain => 'Drivetrain';

  @override
  String get detailMarket => 'Market';

  @override
  String get detailYes => 'Yes';

  @override
  String get detailNo => 'No';

  @override
  String get detailExtras => 'Features';

  @override
  String get detailCreditAvailable => 'Credit available';

  @override
  String get detailBarterPossible => 'Barter possible';

  @override
  String get detailVinVerified => 'VIN verified';

  @override
  String get detailForPartsWarning => 'Sold for parts';

  @override
  String get detailSafetyDepositWarning =>
      'Do not pay a deposit before inspecting the vehicle.';

  @override
  String get detailSoldBanner => 'This listing has been sold';

  @override
  String get detailSoldContactUnavailable =>
      'You can\'t contact the seller about a sold listing.';

  @override
  String detailViewCount(int count) {
    return '$count views';
  }

  @override
  String get detailPublishedAt => 'Published';

  @override
  String get dateToday => 'Today';

  @override
  String get dateYesterday => 'Yesterday';

  @override
  String listingCardTodayAt(String time) {
    return 'today $time';
  }

  @override
  String listingCardYesterdayAt(String time) {
    return 'yesterday $time';
  }

  @override
  String get detailNoDescription => 'No description provided';

  @override
  String get detailRevealPhone => 'Show phone';

  @override
  String get detailCall => 'Call';

  @override
  String detailCallPhone(String phone) {
    return 'Call $phone';
  }

  @override
  String get detailPhoneError => 'Unable to show the phone number.';

  @override
  String get detailPhoneCallError => 'Unable to open the phone dialer.';

  @override
  String get detailPhoneRateLimited =>
      'Too many requests. Please try again later.';

  @override
  String get detailSellerInfo => 'About the seller';

  @override
  String get detailSellerDetails => 'Seller details';

  @override
  String get detailSellerMemberSinceLabel => 'MEMBER SINCE';

  @override
  String detailSellerMemberSinceValue(String year) {
    return '$year';
  }

  @override
  String get detailActiveListingsLabel => 'ACTIVE LISTINGS';

  @override
  String detailActiveListingsValue(int count) {
    return '$count cars';
  }

  @override
  String get detailChooseContactMethod => 'Choose a contact method';

  @override
  String get detailWhatsappWrite => 'Write on WhatsApp';

  @override
  String get detailSendMessage => 'Send message';

  @override
  String get detailMessageAbout => 'Inquiry about:';

  @override
  String detailMessageTemplate(String title) {
    return 'Hi, is the $title listing still available? Can we agree on the price?';
  }

  @override
  String get detailShare => 'Share listing';

  @override
  String get detailShareError => 'Unable to open the share sheet.';

  @override
  String get detailReportAction => 'Report listing';

  @override
  String get detailReportAlreadyReported =>
      'You have already reported this listing';

  @override
  String get detailReportReasonLabel => 'Report reason';

  @override
  String get detailReportReasonRequired => 'Please choose a reason';

  @override
  String get detailReportReasonSpam => 'Spam / advertising';

  @override
  String get detailReportReasonMisleadingPrice => 'Misleading price';

  @override
  String get detailReportReasonAlreadySold => 'Already sold';

  @override
  String get detailReportReasonFraud => 'Suspected fraud';

  @override
  String get detailReportReasonInappropriateContent => 'Inappropriate content';

  @override
  String get detailReportReasonDuplicateListing => 'Duplicate listing';

  @override
  String get detailReportReasonWrongCategory => 'Wrong category';

  @override
  String get detailReportReasonOther => 'Other';

  @override
  String get detailReportPlaceholder => 'Briefly describe the issue...';

  @override
  String get detailReportPlaceholderOptional => 'Extra detail (optional)...';

  @override
  String get detailReportMessageRequired => 'Please write a short description';

  @override
  String get detailReportSubmit => 'Submit';

  @override
  String get detailReportSuccessTitle => 'Report submitted';

  @override
  String get detailReportSuccessHint =>
      'Thank you — we will review it shortly.';

  @override
  String get detailReportError =>
      'Couldn\'t send the report. Please try again.';

  @override
  String get detailReportAlreadyReportedError =>
      'You have already reported this listing';

  @override
  String get authSignIn => 'Sign in';

  @override
  String get authSignInRequired => 'Sign in to your account to continue.';

  @override
  String get navHome => 'Home';

  @override
  String get navBottomCreate => 'Post ad';

  @override
  String get navMenu => 'Menu';

  @override
  String get authTitle => 'Sign in';

  @override
  String get authPhoneHeadline => 'Enter your mobile number';

  @override
  String get authCodeHeadline => 'Verify the SMS code';

  @override
  String get authDescription =>
      'We will send a one-time SMS code for secure access to your account.';

  @override
  String get authPhoneLabel => 'Mobile number';

  @override
  String get authPhoneInvalid => 'Enter a valid mobile number.';

  @override
  String get authSendCode => 'Send code';

  @override
  String authCodeSent(String phone) {
    return 'A code was sent to $phone.';
  }

  @override
  String get authChangePhone => 'Change number';

  @override
  String get authResendCode => 'Resend code';

  @override
  String get authCodeLabel => '6-digit code';

  @override
  String get authCodeInvalid => 'Enter the complete 6-digit code.';

  @override
  String get authVerify => 'Verify';

  @override
  String get authOtpInvalid => 'The code is incorrect. Check and try again.';

  @override
  String get authOtpExpired => 'The code has expired. Request a new one.';

  @override
  String get authOtpLimit =>
      'The attempt limit was reached. Request a new code.';

  @override
  String get authOtpRateLimit =>
      'Too many requests. Please wait before trying again.';

  @override
  String get authUnexpectedError => 'Sign-in failed. Please try again.';

  @override
  String get authAccountDisabled => 'Account is disabled';

  @override
  String get authSmsUnavailable => 'SMS could not be sent. Try again later.';

  @override
  String get authDismiss => 'Dismiss';

  @override
  String get authLogout => 'Sign out';

  @override
  String authSignedInAs(String phone) {
    return 'Signed in as $phone';
  }

  @override
  String get favoritesAdd => 'Save';

  @override
  String get favoritesRemove => 'Remove from saved';

  @override
  String get favoritesUpdateError =>
      'Saved items could not be updated. Try again.';

  @override
  String get favoritesTitle => 'Saved';

  @override
  String get favoritesErrorTitle => 'Unable to load saved items';

  @override
  String get favoritesEmptyTitle => 'Nothing saved yet';

  @override
  String get favoritesEmptyDescription =>
      'Tap the bookmark on a listing to save it here.';

  @override
  String get favoritesBrowseCatalog => 'Browse listings';

  @override
  String get inquiriesTitle => 'Messages';

  @override
  String get inquiriesErrorTitle => 'Unable to load messages';

  @override
  String get inquiriesEmpty => 'You do not have any messages yet';

  @override
  String get inquiriesMessageHint => 'Write a message';

  @override
  String get inquiriesSend => 'Send';

  @override
  String get inquiriesSendError => 'Message could not be sent. Try again.';

  @override
  String get inquiriesContactSeller => 'Message seller';

  @override
  String get inquiriesMessageAction => 'Message';

  @override
  String get inquiriesViewListing => 'View listing';

  @override
  String get profileTitle => 'Profile';

  @override
  String get profileBusinessSection => 'Business';

  @override
  String get profilePersonalSection => 'Personal profile';

  @override
  String get profilePhoneLocked =>
      'This is the number you signed in with and can\'t be changed.';

  @override
  String get profileFirstName => 'First name';

  @override
  String get profileLastName => 'Last name';

  @override
  String get profileEmail => 'Email';

  @override
  String get profilePhone => 'Mobile number';

  @override
  String get profileSave => 'Save changes';

  @override
  String get profileSaved => 'Profile details updated.';

  @override
  String get profileNameTooLong =>
      'First and last names cannot exceed 80 characters.';

  @override
  String get profileNameInvalid =>
      'The first or last name contains invalid characters.';

  @override
  String get businessEntryTitle => 'Become a showroom';

  @override
  String get businessEntryDescription =>
      'Switch to a business account to post more listings.';

  @override
  String get businessTitle => 'Business application';

  @override
  String get businessShowroomDesc =>
      'Leave the box unticked unless you are an official dealer.';

  @override
  String get businessActivityLabel => 'Type of activity';

  @override
  String get businessActivityHint =>
      'Activity type only affects the listing badge. After approval you fill in the profile, publish it, and appear in the dealers list.';

  @override
  String get businessActivityNoSalon => 'I do not have a physical showroom';

  @override
  String get businessTypeShowroom => 'Showroom';

  @override
  String get businessOfficialCheckbox =>
      'We are an official representative (Distributor)';

  @override
  String get businessOfficialHint =>
      'Tick this if you are the official representative of one or more makes. After approval, Official appears only on listings of the makes you select.';

  @override
  String get businessOfficialMakesLabel => 'Makes you officially represent';

  @override
  String get multiSelectPlaceholder => 'Select';

  @override
  String multiSelectCount(int count) {
    return '$count selected';
  }

  @override
  String get multiSelectConfirm => 'Confirm';

  @override
  String multiSelectConfirmCount(int count) {
    return 'Confirm ($count)';
  }

  @override
  String get businessApplicantName => 'Applicant name';

  @override
  String get businessTagline => 'Short description';

  @override
  String get businessCompanyName => 'Company name';

  @override
  String get businessAddress => 'Address';

  @override
  String get businessSectionApplicant => 'Applicant';

  @override
  String get businessSectionBusiness => 'Showroom details';

  @override
  String get businessPhone => 'Showroom contact number';

  @override
  String get businessSectionDetails => 'More details';

  @override
  String get businessSectionDetailsHint => 'Hours, description, photos';

  @override
  String get businessRegNo => 'Registration number';

  @override
  String get businessWebsite => 'Website';

  @override
  String get businessNotes => 'About the company';

  @override
  String get businessMakesLabel => 'Makes you officially represent';

  @override
  String get businessMakesRequired => 'Pick at least one make.';

  @override
  String get businessDocumentsLabel => 'Documents';

  @override
  String get businessDocumentsHint =>
      'Add your registration certificate or another supporting document as a PDF (maximum 3 MB).';

  @override
  String get businessAddDocument => 'Add document';

  @override
  String get businessWhatsapp => 'WhatsApp number';

  @override
  String get businessWhatsappHint =>
      'Buyers will be able to reach you on WhatsApp.';

  @override
  String get businessOtpPrompt =>
      'Confirm your mobile number to send the application';

  @override
  String get businessSubmit => 'Submit application';

  @override
  String get businessSubmitError => 'Could not submit the application.';

  @override
  String get businessAlreadyHasType =>
      'This account already has a business type. To switch, delete the account and reapply.';

  @override
  String get businessCompanyNameTaken =>
      'A page with this name already exists. Choose a different name.';

  @override
  String get mediaImageTooLargeError => 'The image is too large (max. 10 MB).';

  @override
  String get mediaUnsupportedTypeError =>
      'Only PNG, JPG and WEBP are accepted.';

  @override
  String get mediaDecodeFailedError => 'Empty or damaged image file.';

  @override
  String get mediaLogoDimensionsError =>
      'The logo must be at least 120 px, at most 10000 px per side and 40 megapixels total.';

  @override
  String get mediaCoverDimensionsError =>
      'Cover must be at least 1010×323 px, at most 10000 px per side and 40 megapixels total.';

  @override
  String get mediaCoverRatioError =>
      'The cover must be a wide banner: about 3.1 times wider than tall (e.g. 2020×646 px).';

  @override
  String get mediaDuplicateImageError =>
      'This image has already been added — it can\'t be used as both the logo and a cover, or added as a cover twice.';

  @override
  String get businessStatusPending => 'Under review';

  @override
  String get businessStatusApproved => 'Approved';

  @override
  String get businessStatusRejected => 'Rejected';

  @override
  String get businessReapply => 'Apply again';

  @override
  String get businessReviewNote => 'Review note';

  @override
  String get businessSubmittedAt => 'Submitted';

  @override
  String get businessLoadError => 'Could not load your application.';

  @override
  String get salonTitle => 'Salon profile';

  @override
  String get salonLogo => 'Logo';

  @override
  String get salonChangeLogo => 'Add logo';

  @override
  String get salonRemove => 'Remove';

  @override
  String get salonAddCoverPhoto => 'Add a cover photo';

  @override
  String get salonCoverPhotos => 'Cover photos';

  @override
  String get salonSectionEmpty => 'Not filled in';

  @override
  String get salonSectionBasic => 'Basic info';

  @override
  String get salonSectionBasicHint =>
      'Your company’s official name and short description';

  @override
  String get salonSectionMedia => 'Logo & cover';

  @override
  String get salonSectionMediaHint =>
      'The first images customers see on your profile';

  @override
  String get salonSectionAbout => 'About';

  @override
  String get salonSectionAboutHint =>
      'Introduce your showroom in a few sentences';

  @override
  String get salonSectionContact => 'Contact & location';

  @override
  String get salonSectionContactHint =>
      'Where customers find you and how they reach you';

  @override
  String get salonSectionServicesHint => 'Pick what you offer customers';

  @override
  String salonContactFilledCount(int count, int total) {
    return '$count/$total filled in';
  }

  @override
  String salonServicesSelectedCount(int count) {
    return '$count service(s) selected';
  }

  @override
  String get salonHasLogo => 'Has a logo';

  @override
  String salonCoverCount(int count) {
    return '$count photo(s)';
  }

  @override
  String get salonLoginPhone => 'The number you log in with';

  @override
  String get salonLoginPhoneHint =>
      'This number can\'t be changed — it\'s used for login. The fields below are extra, optional contact numbers.';

  @override
  String get salonCompanyName => 'Company name';

  @override
  String get salonTagline => 'Line of business';

  @override
  String get salonTaglineHint =>
      'A short optional line. Official status is granted separately.';

  @override
  String get salonDescription => 'Description';

  @override
  String get salonCity => 'City';

  @override
  String get salonAddresses => 'Addresses';

  @override
  String get salonAddAddress => 'Add address';

  @override
  String get salonWebsite => 'Website';

  @override
  String get salonPhone => 'Phone';

  @override
  String get salonWhatsapp => 'WhatsApp';

  @override
  String get salonEmail => 'Email';

  @override
  String get salonWorkingHours => 'Working hours';

  @override
  String get salonWorkingHoursPlaceholder => 'Choose working hours';

  @override
  String get salonServices => 'Services';

  @override
  String get salonOffersFinancing => 'Financing';

  @override
  String get salonOffersTradeIn => 'Trade-in';

  @override
  String get salonOffersWarranty => 'Warranty';

  @override
  String get salonOffersTestDrive => 'Test drive';

  @override
  String get salonSaveDraft => 'Save draft';

  @override
  String get salonSubmit => 'Submit for review';

  @override
  String get salonIncomplete => 'Enter the company name before submitting.';

  @override
  String get salonSaveError =>
      'Could not update your salon profile. Please try again.';

  @override
  String get salonActivate => 'Activate';

  @override
  String get salonDeactivate => 'Deactivate';

  @override
  String get salonStatusDraft => 'Draft';

  @override
  String get salonStatusPendingReview => 'Under review';

  @override
  String get salonStatusReady => 'Ready to activate';

  @override
  String get salonStatusActive => 'Active';

  @override
  String get salonChangePending => 'Change under review';

  @override
  String get salonChangePendingDesc =>
      'Your changes are under review. Your public profile keeps showing the previously approved version until then.';

  @override
  String get salonPendingReviewDesc =>
      'Your application is under review. You\'ll be able to activate your profile once it\'s approved.';

  @override
  String get salonReadyDesc =>
      'Your profile is approved. Check the preview, then activate it to appear in the public catalog.';

  @override
  String get salonRejectReason => 'Rejection reason';

  @override
  String get salonPreview => 'Preview';

  @override
  String get salonPreviewTitle => 'Salon profile — preview';

  @override
  String get salonPreviewLive =>
      'This profile is currently visible in the public catalog.';

  @override
  String get dashboardTitle => 'Overview';

  @override
  String get dashboardActiveListings => 'Active';

  @override
  String get dashboardPendingListings => 'Pending';

  @override
  String get dashboardViews => 'Views';

  @override
  String get dashboardInquiriesThisMonth => 'Inquiries';

  @override
  String get dashboardRecentListings => 'My listings';

  @override
  String get dashboardRecentInquiries => 'Inquiries';

  @override
  String get dashboardViewAll => 'View all';

  @override
  String get dashboardNoResults => 'No results.';

  @override
  String get dashboardActivityTitle => 'Your listings\' activity';

  @override
  String get dashboardPeriod7d => 'Last 7 days';

  @override
  String get dashboardPeriod30d => 'Last 30 days';

  @override
  String get dashboardPeriod90d => 'Last 90 days';

  @override
  String get dashboardStatViews => 'Views';

  @override
  String get dashboardStatPhoneReveals => 'Phone reveals';

  @override
  String get dashboardStatFavorites => 'Saved';

  @override
  String get dashboardStatInquiries => 'Inquiries';

  @override
  String get dashboardStatNew => 'new';

  @override
  String get dashboardStatNoChange => 'no change';

  @override
  String get dashboardStatVsPrevious => 'vs previous period';

  @override
  String get dashboardStatsLast30 => 'Last 30 days';

  @override
  String get dashboardStatsOpen => 'Statistics';

  @override
  String get statsColViews => 'Views';

  @override
  String get statsColPhone => 'Calls';

  @override
  String get statsColFavorites => 'Saved';

  @override
  String get statsColInquiries => 'Inquiries';

  @override
  String get marketPriceBelow => 'Below market';

  @override
  String get marketPriceMarket => 'At market price';

  @override
  String get marketPriceAbove => 'Above market';

  @override
  String marketPriceMedian(int count, String price) {
    return 'Median of $count similar listings: $price';
  }

  @override
  String dashboardStatsLoadFailed(String reason) {
    return 'Statistics did not load: $reason';
  }

  @override
  String get managedListingStatusDraft => 'Draft';

  @override
  String get managedListingDraftHint => 'Draft — nobody sees it yet.';

  @override
  String get managedListingPublishDraft => 'Add photos and publish';

  @override
  String get managedListingsImportHint =>
      'Bulk upload (Excel/CSV) on a computer: avtoline.az → Dashboard → Bulk upload';

  @override
  String get listingEditDraftBanner =>
      'This listing is a draft: add photos and press \"Publish\" to send it to review.';

  @override
  String get listingEditPublishDraft => 'Publish';

  @override
  String bulkSelected(int count) {
    return '$count selected';
  }

  @override
  String get bulkSelect => 'Select';

  @override
  String get bulkMarkSold => 'Sold';

  @override
  String get bulkBump => 'Bump';

  @override
  String get bulkChangePrice => 'Change price';

  @override
  String get bulkDelete => 'Delete';

  @override
  String bulkDeleteConfirm(int count) {
    return 'Delete $count listings? This cannot be undone.';
  }

  @override
  String get bulkCancel => 'Cancel';

  @override
  String get bulkPriceTitle => 'Price of the selected listings';

  @override
  String get bulkPricePercent => 'By percent (%)';

  @override
  String get bulkPriceAmount => 'By amount';

  @override
  String get bulkPriceValue => 'Change';

  @override
  String get bulkPriceHint => 'A negative number lowers it: -5 (%) or -500';

  @override
  String get bulkPriceReview =>
      'Live listings whose price changes go back to review (drafts do not).';

  @override
  String get bulkPriceBelowZero => 'The new price must be above zero.';

  @override
  String get bulkApply => 'Apply';

  @override
  String bulkDone(int count) {
    return '$count listings updated';
  }

  @override
  String get bulkFailedTitle => 'These listings failed';

  @override
  String bulkFailedItem(String title, String reason) {
    return '$title: $reason';
  }

  @override
  String get bulkReasonNotApplicable =>
      'the action does not fit the listing\'s current status';

  @override
  String get bulkReasonPriceInvalid => 'the new price must be above zero';

  @override
  String get bulkReasonBumpCooldown =>
      '24 hours have not passed — it cannot be bumped yet';

  @override
  String get bulkReasonNotOwned => 'the listing is not yours';

  @override
  String get inquiryStageNew => 'New';

  @override
  String get inquiryStageContacted => 'Contacted';

  @override
  String get inquiryStageNegotiating => 'Negotiating';

  @override
  String get inquiryStageSold => 'Sold';

  @override
  String get inquiryStageClosed => 'Closed';

  @override
  String get inquiryStageAll => 'All';

  @override
  String inquiryStageWithCount(String stage, int count) {
    return '$stage · $count';
  }

  @override
  String get inquiryDealerSheetTitle => 'Stage and note';

  @override
  String get inquiryDealerNoNote => 'No note';

  @override
  String get inquiryDealerEdit => 'Edit';

  @override
  String get replyTemplatesShort => 'Templates';

  @override
  String get inquiryDealerNote => 'Note';

  @override
  String get inquiryDealerNoteHint =>
      'Only you see this — the buyer never does.';

  @override
  String get inquiryDealerSave => 'Save';

  @override
  String get inquiryDealerSaved => 'Saved';

  @override
  String inquiryDealerSaveFailed(String reason) {
    return 'Not saved: $reason';
  }

  @override
  String get inquiryMarkCarSoldTitle => 'Mark the listing sold too?';

  @override
  String get inquiryMarkCarSoldBody =>
      'This inquiry ended in a sale. Mark the listing as sold as well?';

  @override
  String get inquiryMarkCarSoldYes => 'Yes, mark the listing sold';

  @override
  String get inquiryInsertTemplate => 'Template';

  @override
  String get inquiryNoTemplates => 'No templates yet.';

  @override
  String get replyTemplatesTitle => 'Quick-reply templates';

  @override
  String get replyTemplatesIntro =>
      'Answers you write often. Insert one with \"Template\" while writing — you can change it before sending.';

  @override
  String get replyTemplatesAdd => 'Add template';

  @override
  String get replyTemplatesName => 'Name';

  @override
  String get replyTemplatesText => 'Text';

  @override
  String get replyTemplatesDelete => 'Delete';

  @override
  String replyTemplatesDeleteConfirm(String title) {
    return 'Delete the \"$title\" template?';
  }

  @override
  String replyTemplatesCount(int count) {
    return '$count / 20';
  }

  @override
  String get replyTemplatesEmpty => 'No templates yet. Start from an example:';

  @override
  String get replyTemplatesSampleAvailableTitle => 'Still for sale';

  @override
  String get replyTemplatesSampleAvailableBody =>
      'Hello! The car is still for sale. You are welcome to come and see it.';

  @override
  String get replyTemplatesSampleAddressTitle => 'Address';

  @override
  String get replyTemplatesSampleAddressBody =>
      'Our showroom address: … Open 10:00–19:00.';

  @override
  String get replyTemplatesSampleCreditTitle => 'Credit';

  @override
  String get replyTemplatesSampleCreditBody =>
      'You can also buy this car on credit. Call us for the terms.';

  @override
  String get replyTemplatesManage => 'Manage templates';

  @override
  String get teamTitle => 'Team';

  @override
  String get teamIntro =>
      'People working in your salon. Everyone signs in with their own phone.';

  @override
  String get teamRoleOwner => 'Owner';

  @override
  String get teamRoleManager => 'Manager';

  @override
  String get teamRoleStaff => 'Sales';

  @override
  String get teamRoleManagerHint =>
      'Can delete listings, use bulk tools, invite sales staff';

  @override
  String get teamRoleStaffHint =>
      'Creates and edits listings, answers inquiries';

  @override
  String teamCount(int count, int max) {
    return '$count / $max';
  }

  @override
  String get teamInvitations => 'Pending invitations';

  @override
  String get teamInvite => 'Invite';

  @override
  String get teamPhone => 'Phone number';

  @override
  String get teamSend => 'Send invitation';

  @override
  String get teamSmsFailed => 'SMS not sent';

  @override
  String get teamResend => 'Resend';

  @override
  String get teamCancel => 'Cancel';

  @override
  String get teamRemove => 'Remove from team';

  @override
  String teamRemoveConfirm(String name) {
    return 'Remove $name from the team? Their salon access ends at once.';
  }

  @override
  String get teamLeave => 'Leave the team';

  @override
  String get teamLeaveConfirm =>
      'Leave the salon\'s team? Your access ends at once.';

  @override
  String get teamInvited => 'Invitation sent';

  @override
  String teamActionFailed(String reason) {
    return 'Failed: $reason';
  }

  @override
  String get teamYou => 'you';

  @override
  String teamCreatedBy(String name) {
    return 'Created by: $name';
  }

  @override
  String get teamMyInvitationsTitle => 'Team invitations';

  @override
  String get teamMyInvitationsNone => 'You have no open invitations.';

  @override
  String teamMyInvitationAs(String salon, String role) {
    return '$salon — $role';
  }

  @override
  String get teamAccept => 'Accept';

  @override
  String get teamDecline => 'Decline';

  @override
  String get teamAccepted => 'You joined the team.';

  @override
  String get listingStatsTitle => 'Listing statistics';

  @override
  String get listingStatsEmpty =>
      'No activity in this period yet. Views and calls show up here while the listing is live.';

  @override
  String get listingStatsChartLabel => 'Views and phone reveals per day';

  @override
  String get listingStatsDay => 'Day';

  @override
  String get notificationPrefWeeklyReport => 'Weekly report';

  @override
  String get notificationPrefWeeklyReportHint =>
      'Every Monday: last week\'s views, calls and inquiries';

  @override
  String notificationPrefSaveFailed(String reason) {
    return 'Setting not saved: $reason';
  }

  @override
  String get profileEmailInvalid => 'Enter a valid email address.';

  @override
  String get profileEmailInUse =>
      'This email is already used by another account.';

  @override
  String get profileNetworkError => 'Check your connection and try again.';

  @override
  String get profileSaveError => 'Profile could not be updated. Try again.';

  @override
  String get profileListingsTotal => 'All listings';

  @override
  String get profileListingsActive => 'Active';

  @override
  String get profileListingsPending => 'In review';

  @override
  String get accountDeleteTitle => 'Delete account';

  @override
  String get accountDeleteDescription =>
      'Your account and personal data will be permanently deleted.';

  @override
  String get accountDeleteBlocked =>
      'Your account cannot be deleted while listings or business processes are still active.';

  @override
  String get accountDeleteAction => 'Delete account';

  @override
  String get accountDeleteConfirmTitle => 'Delete your account?';

  @override
  String get accountDeleteConfirmDescription =>
      'For security, we will send a one-time code to your mobile number.';

  @override
  String get accountDeleteSendCode => 'Send code';

  @override
  String get accountDeleteCodeTitle => 'Confirm deletion';

  @override
  String get accountDeleteFinalAction => 'Delete permanently';

  @override
  String get legalTitle => 'Privacy and legal information';

  @override
  String get legalTerms => 'Terms of use';

  @override
  String get legalPrivacy => 'Privacy policy';

  @override
  String get legalCookies => 'Cookie policy';

  @override
  String get legalLaw => 'Useful legislation';

  @override
  String get helpTitle => 'Help';

  @override
  String get helpGroupHelp => 'Help';

  @override
  String get helpGroupCompany => 'Company';

  @override
  String get helpGroupShowroom => 'Showroom';

  @override
  String get helpAbout => 'About';

  @override
  String get helpContact => 'Contact';

  @override
  String get helpBlog => 'Blog';

  @override
  String get helpResources => 'External resources';

  @override
  String get helpFaq => 'FAQ';

  @override
  String get helpSafety => 'Buyer safety';

  @override
  String get helpPostingRules => 'Rules';

  @override
  String get helpCustomsCalculator => 'Customs calculator';

  @override
  String get helpDealersHelp => 'For showrooms';

  @override
  String get helpCanonicalNotice =>
      'These pages are published on the Avtoline website and always open in their latest version in the browser.';

  @override
  String get legalOpenError =>
      'The document could not be opened in your browser.';

  @override
  String get legalDataTitle => 'Data use in the mobile app';

  @override
  String get legalDataDescription =>
      'Avtoline processes only the data needed to provide core app features and protect your account.';

  @override
  String get legalDataAccount =>
      'Your phone number is used for authentication; the name and email you provide support profile and contact features.';

  @override
  String get legalDataActivity =>
      'Favorites, messages, and listing activity are synchronized with your account.';

  @override
  String get legalDataPush =>
      'When notifications are enabled, Firebase may process a device identifier and push token to deliver account and listing notifications.';

  @override
  String get notificationsEnable => 'Enable notifications';

  @override
  String get notificationsListTitle => 'Notifications';

  @override
  String get notificationsErrorTitle => 'Unable to load notifications';

  @override
  String get notificationsMarkAllRead => 'Mark all as read';

  @override
  String get notificationsEmptyTitle => 'No notifications';

  @override
  String get notificationsEnabled => 'Notifications are enabled';

  @override
  String get notificationsDenied =>
      'Notifications are blocked in system settings.';

  @override
  String get notificationsOpenSettings => 'Open settings';

  @override
  String get settingsTitle => 'Settings';

  @override
  String get settingsLanguageSection => 'Language';

  @override
  String get settingsThemeSection => 'Appearance';

  @override
  String get settingsThemeSystem => 'System';

  @override
  String get settingsThemeLight => 'Light';

  @override
  String get settingsThemeDark => 'Dark';

  @override
  String get settingsAppVersion => 'Version';

  @override
  String get settingsSecuritySection => 'Security';

  @override
  String get settingsLogoutAll => 'Sign out of all devices';

  @override
  String get settingsLogoutAllDescription =>
      'Sign out of every device signed in to your account, this one included. Use it if your phone or computer was lost or someone else has it.';

  @override
  String get settingsLogoutAllConfirmTitle => 'Sign out of all devices?';

  @override
  String get settingsLogoutAllConfirmMessage =>
      'Phone, tablet, computer — you will be signed out everywhere your account is open. Signing in again needs an SMS code.';

  @override
  String get settingsLogoutAllDone => 'Signed out of all devices';

  @override
  String get settingsLogoutAllNetworkError =>
      'No connection — no device was signed out. Check the connection and try again.';

  @override
  String settingsLogoutAllError(String code) {
    return 'Signing out failed; you are still signed in. Try again. (error: $code)';
  }

  @override
  String get telemetryConsentTitle => 'Share diagnostics';

  @override
  String get telemetryConsentDescription =>
      'When you consent, anonymous crash, performance, and usage events are sent to Firebase to improve app reliability. Phone numbers, email addresses, and sign-in tokens are not sent.';

  @override
  String get maintenanceTitle => 'Maintenance in progress';

  @override
  String get maintenanceDescription =>
      'Avtoline is temporarily unavailable. Please try again shortly.';

  @override
  String get updateRequiredTitle => 'Update required';

  @override
  String updateRequiredDescription(String version) {
    return 'Update Avtoline to at least version $version to continue.';
  }

  @override
  String get updateRequiredAction => 'Update app';

  @override
  String get legalDataStorage =>
      'Sign-in tokens are stored in secure device storage; catalog images and public data may be cached temporarily for performance.';

  @override
  String get legalCanonicalNotice =>
      'The complete and current legal documents are published on the Avtoline website. The links below always open that canonical source.';

  @override
  String get authLegalConsent =>
      'By continuing, you accept the Terms of use and acknowledge the Privacy policy.';

  @override
  String get listingFreeNote => 'Listing is free';

  @override
  String get listingInfoTitle => 'About posting an ad';

  @override
  String get listingLimitsNote =>
      'Limits: 5 per hour, 10 per day; at most 5 pending review at once.';

  @override
  String get listingLimitsNoteDealer =>
      'Active showroom: 50 per hour, 200 per day; at most 50 pending review at once. Showroom not active yet: 5 per hour, 10 per day, at most 5 pending.';

  @override
  String get listingInfoDescription =>
      'Fill in the details, upload photos and review your ad. There are no fees.';

  @override
  String get listingCreateTitle => 'Create listing';

  @override
  String get listingVehicleStepTitle => 'Select the vehicle';

  @override
  String get listingVehicleStepDescription =>
      'Choose the make and model from the Avtoline catalog for accurate listing data.';

  @override
  String get listingYear => 'Model year';

  @override
  String get listingContinue => 'Continue';

  @override
  String get listingSignInRequired => 'Sign in to create a listing.';

  @override
  String get listingGeneration => 'Generation';

  @override
  String get listingBodyType => 'Body type';

  @override
  String get listingFuelType => 'Fuel type';

  @override
  String get listingEngineSize => 'Engine (L)';

  @override
  String get listingEngineSizeHint => '2.0';

  @override
  String get listingEngineSizeCc => 'Engine (cc)';

  @override
  String get listingEngineSizeSelectHint => 'Select engine volume';

  @override
  String get listingHorsepower => 'Horsepower';

  @override
  String get listingHorsepowerHint => '150';

  @override
  String get listingBatteryCapacity => 'Battery capacity (kWh)';

  @override
  String get listingBatteryCapacityHint => '56';

  @override
  String get listingGear => 'Drivetrain';

  @override
  String get listingTransmission => 'Gearbox';

  @override
  String get listingModification => 'Modification';

  @override
  String get listingSeats => 'Seats';

  @override
  String get listingVehicleGroupCore => 'Vehicle';

  @override
  String get listingVehicleGroupBody => 'Body type and generation';

  @override
  String get listingVehicleGroupSpecs => 'Specifications';

  @override
  String get listingAppearanceTitle => 'Appearance';

  @override
  String get listingMarketTitle => 'Market';

  @override
  String get listingExtrasTitle => 'Equipment';

  @override
  String get listingConditionTitle => 'Vehicle condition';

  @override
  String get listingConditionHasHit => 'Has been in a collision';

  @override
  String get listingConditionHasHitHint =>
      'Parts have been replaced or repaired';

  @override
  String get listingConditionPainted => 'Repainted';

  @override
  String get listingConditionPaintedHint => 'Some parts have been repainted';

  @override
  String get listingConditionForParts => 'For parts';

  @override
  String get listingConditionForPartsHint =>
      'Needs repair or is sold for parts';

  @override
  String get listingVin => 'VIN code (optional)';

  @override
  String get listingVinInvalid =>
      'VIN code must be 17 characters (letters I, O, Q are not used)';

  @override
  String get listingVinWhereToFind => 'Where to find the VIN code?';

  @override
  String get listingVinHelpOld =>
      'On older vehicles the VIN code is in the engine bay, under the windshield, or on a plate in the door frame.';

  @override
  String get listingVinHelpNew =>
      'On newer vehicles the VIN code is usually printed on the registration and insurance documents.';

  @override
  String get listingBadgesTitle => 'Listing tags';

  @override
  String get listingBarterPossible => 'Trade-in possible';

  @override
  String get listingCreditAvailable => 'Available on credit';

  @override
  String get listingCommercialTitle => 'Price and location';

  @override
  String get listingPrice => 'Price';

  @override
  String listingPriceOutlierWarning(String min, String max) {
    return 'The price is outside the $min–$max range for similar listings. The listing will be sent for moderation.';
  }

  @override
  String get listingCurrency => 'Currency';

  @override
  String get listingMileage => 'Mileage';

  @override
  String get listingMileageUnit => 'Mileage unit';

  @override
  String get listingCondition => 'Vehicle condition';

  @override
  String get listingConditionNew => 'New';

  @override
  String get listingConditionUsed => 'Used';

  @override
  String get listingConditionCertified => 'Certified pre-owned';

  @override
  String get listingBack => 'Back';

  @override
  String get listingContactTitle => 'Contact details';

  @override
  String get listingColor => 'Color';

  @override
  String get listingContactName => 'Your name';

  @override
  String get listingContactPhone => 'Phone (+994XXXXXXXXX)';

  @override
  String get listingContactPhoneInvalid =>
      'Enter a valid mobile or city number (e.g. 050 123 45 67, 012 345 67 89).';

  @override
  String get listingContactDealerLocked =>
      'The showroom\'s name and number can\'t be changed per listing.';

  @override
  String get listingContactEmail => 'Email (optional)';

  @override
  String get listingLocation => 'City';

  @override
  String get listingLocationPlaceholder => 'Choose a city';

  @override
  String get listingDescriptionTitle => 'Description';

  @override
  String get listingDescription => 'Description';

  @override
  String get listingMediaTitle => 'Photos and video';

  @override
  String get listingMediaDescription =>
      'Add at least 3 and up to 25 photos. You may add one video.';

  @override
  String listingMediaRequiredAnglesTitle(int count, int total) {
    return 'Required angles: $count/$total';
  }

  @override
  String get listingMediaAngleFront => 'Front view';

  @override
  String get listingMediaAngleRear => 'Rear view';

  @override
  String get listingMediaAngleDashboard => 'Dashboard';

  @override
  String get listingMediaCamera => 'Take photo';

  @override
  String get listingMediaGallery => 'Choose from gallery';

  @override
  String get listingMediaVideo => 'Video';

  @override
  String get listingMediaGalleryVideo => 'Gallery';

  @override
  String get listingMediaRecordVideo => 'Record video';

  @override
  String get listingMediaPhotoWarning =>
      'Not allowed! Screenshots, framed, blurry, or non-vehicle photos.';

  @override
  String get listingMediaPhotoLimits => 'Minimum 3 photos, maximum 25 photos.';

  @override
  String get listingMediaVideoOptionalBadge => 'Optional';

  @override
  String get listingMediaVideoGuidance =>
      'Film in landscape. 30-60 seconds is ideal — show the exterior, interior and details.';

  @override
  String get listingMediaVideoSpec =>
      'MP4, MOV · 5-90 sec · Max 200MB · Optional, 1 video';

  @override
  String get listingMediaSummary =>
      'Minimum 3, maximum 25 photos. Video is optional (1 item, 5-90 sec).';

  @override
  String get listingMediaPrivacy =>
      'Only files you select are uploaded. Image metadata is not retained during processing.';

  @override
  String get listingMediaPermissionDenied =>
      'Camera, microphone, or photo access was denied. Enable access in device settings.';

  @override
  String get listingMediaPickerError => 'Media could not be selected.';

  @override
  String get listingMediaDuplicate => 'This file has already been added.';

  @override
  String get listingMediaTypeError => 'This file format is not supported.';

  @override
  String get listingMediaSizeError => 'The file exceeds the allowed size.';

  @override
  String get listingMediaImageLimit => 'You can add up to 25 photos.';

  @override
  String get listingMediaVideoLimit => 'You can add only one video.';

  @override
  String get listingMediaQueued => 'Ready to upload';

  @override
  String get listingMediaUploaded => 'Uploaded';

  @override
  String get listingMediaFailed => 'Upload failed — try again';

  @override
  String get listingMediaErrorUnsupportedType => 'Unsupported file type';

  @override
  String get listingMediaErrorImageTooLarge => 'Image is too large (max 10 MB)';

  @override
  String get listingMediaErrorVideoTooLarge =>
      'Video is too large (max 200 MB)';

  @override
  String listingMediaErrorImageDimensions(
    String width,
    String height,
    String min,
    String max,
  ) {
    return 'Image is $width×${height}px — required range: ${min}px - ${max}px (shortest/longest edge)';
  }

  @override
  String get listingMediaErrorImageBlurry =>
      'Photo is too blurry — upload a clearer image';

  @override
  String get listingMediaErrorImageFramed =>
      'Framed or decorated photos are not allowed';

  @override
  String get listingMediaErrorImageScreenshot =>
      'Screenshots and screen captures are not allowed';

  @override
  String get listingMediaErrorDecodeFailed =>
      'The file could not be read — it may be corrupted. Try a different file.';

  @override
  String get listingMediaErrorStorageReadFailed =>
      'The file could not be checked. Please try again shortly.';

  @override
  String get listingMediaErrorProbeFailed =>
      'The file\'s quality could not be checked. Try a different file.';

  @override
  String get listingMediaErrorNotFound => 'Media not found';

  @override
  String get listingMediaErrorRateLimit =>
      'You\'ve requested too many uploads in a short time. Please wait a bit and try again.';

  @override
  String get listingMediaErrorNetwork =>
      'Connection lost. Check your internet and try again.';

  @override
  String get listingMediaCancelled => 'Upload cancelled';

  @override
  String get listingMediaUploadAll => 'Upload all';

  @override
  String get listingMediaPrimaryPhoto => 'Main photo';

  @override
  String get listingMediaRemove => 'Remove';

  @override
  String get listingMediaCancel => 'Cancel';

  @override
  String get listingMediaDurationError =>
      'Video must be between 5 and 600 seconds.';

  @override
  String get listingMediaTrimTitle => 'Trim your video';

  @override
  String listingMediaTrimDescription(String max) {
    return 'Choose the part to use in the listing (up to ${max}s). If you leave it as is, the full video uploads.';
  }

  @override
  String listingMediaTrimSelected(String seconds, String max) {
    return 'Selected: ${seconds}s / ${max}s max';
  }

  @override
  String get listingMediaTrimStart => 'Start';

  @override
  String get listingMediaTrimEnd => 'End';

  @override
  String get listingMediaTrimPlay => 'Play selected part';

  @override
  String get listingMediaTrimPause => 'Pause';

  @override
  String get listingMediaTrimConfirm => 'Confirm & upload';

  @override
  String get listingMediaTrimCancel => 'Cancel';

  @override
  String get listingMediaTrimProcessing => 'Trimming...';

  @override
  String get listingMediaTrimProcessingHint =>
      'Trimming and uploading your video — this can take a few seconds, stay on this screen.';

  @override
  String get listingMediaTrimFailed =>
      'Something went wrong while trimming the video. Please try again.';

  @override
  String get listingReviewTitle => 'Review listing';

  @override
  String get listingAgreementPrefix =>
      'By publishing your listing, you agree to the';

  @override
  String get listingAgreementTerms => 'Terms of Service';

  @override
  String get listingAgreementMiddle => 'and';

  @override
  String get listingAgreementRules => 'Listing Rules';

  @override
  String get listingAgreementSuffix => '.';

  @override
  String get listingModerationNotice =>
      'Your listing will become active after moderation.';

  @override
  String get listingSubmit => 'Submit listing';

  @override
  String get listingSubmitError =>
      'The listing was not submitted. Check the details and your connection, then try again.';

  @override
  String get listingSubmitErrorRateLimit =>
      'You have reached the listing create limit (hourly or daily). Please try again later.';

  @override
  String get listingSubmitErrorPendingLimit =>
      'You have reached the pending listings limit. Wait until current listings are reviewed.';

  @override
  String get listingSubmitErrorDuplicate =>
      'A similar listing for this vehicle already exists.';

  @override
  String get listingSubmitErrorAccountDisabled =>
      'Your account is disabled — you cannot post listings.';

  @override
  String get listingSubmitErrorDealerDisabled =>
      'This salon\'s account has been blocked by an admin — no one can act for the salon.';

  @override
  String get listingSubmitErrorDealerPermission =>
      'Your role cannot do this — ask the salon\'s owner or a manager.';

  @override
  String get listingSubmitErrorOrderNotAuthorized =>
      'You are not authorized to post by-order listings for this make.';

  @override
  String get listingSubmitErrorOrderDisabled =>
      'By-order listings are currently unavailable.';

  @override
  String get listingSubmitErrorOrderMinPhotos =>
      'By-order listings require at least 7 photos.';

  @override
  String get listingSubmitErrorNewConditionConflict =>
      'A new vehicle with 0 km cannot be damaged, repainted, or for parts.';

  @override
  String get listingSubmitErrorNameProfane =>
      'Names cannot contain insults or inappropriate words.';

  @override
  String get listingSubmitErrorNotOwned => 'You do not own this listing.';

  @override
  String get listingSubmitErrorMediaNotAuthorized =>
      'One of the photos cannot be attached to this listing. Remove the photos and upload them again.';

  @override
  String get listingSubmitErrorInvalid =>
      'Some details were not accepted by the server. Check the fields and try again.';

  @override
  String get listingSubmitErrorNetwork =>
      'No internet connection. Check your connection and try again.';

  @override
  String get listingSubmitErrorSessionExpired =>
      'Your session has expired. Sign in again and send the listing.';

  @override
  String get listingSubmitLoginPrompt =>
      'Verify your mobile number to publish the listing';

  @override
  String get listingSubmitMediaPending =>
      'Photo/video upload did not finish. Please try again.';

  @override
  String get listingOptionSearchHint => 'Search';

  @override
  String get listingOptionSearchEmpty => 'No results found';

  @override
  String get listingOptionClearTooltip => 'Clear selection';

  @override
  String get managedListingsTitle => 'My listings';

  @override
  String get managedListingsEmpty => 'You do not have any listings yet.';

  @override
  String managedListingsCount(int count) {
    return '$count listings';
  }

  @override
  String get managedListingEdit => 'Edit';

  @override
  String get managedListingStatusPending => 'Under review';

  @override
  String get managedListingStatusActive => 'Active';

  @override
  String get managedListingStatusSold => 'Sold';

  @override
  String get managedListingStatusRejected => 'Rejected';

  @override
  String get managedListingStatusArchived => 'Archived';

  @override
  String get managedListingStatusExpired => 'Expired';

  @override
  String managedListingRejectedReason(String reason) {
    return 'Rejection reason: $reason';
  }

  @override
  String get managedListingsLoadMore => 'Show more';

  @override
  String get managedListingsLoadError =>
      'Listings could not be loaded. Try again.';

  @override
  String get listingEditTitle => 'Edit listing';

  @override
  String get listingUpdate => 'Submit changes';

  @override
  String get managedListingMarkSold => 'Mark as sold';

  @override
  String get managedListingDelete => 'Delete';

  @override
  String get managedListingSoldConfirmTitle => 'Has the vehicle been sold?';

  @override
  String get managedListingSoldConfirmBody =>
      'The listing will be marked as sold and removed from active search results.';

  @override
  String get managedListingDeleteConfirmTitle => 'Delete listing?';

  @override
  String get managedListingDeleteConfirmBody => 'This action cannot be undone.';

  @override
  String get managedListingCancel => 'Cancel';

  @override
  String get managedListingActionError =>
      'The action could not be completed. Try again.';

  @override
  String get managedListingBumpAction => 'Bump now';

  @override
  String managedListingBumpAvailableAt(String time) {
    return 'Again at $time';
  }

  @override
  String get managedListingBumpSuccess => 'Listing bumped';

  @override
  String get managedListingReactivateAction => 'Reactivate';

  @override
  String get managedListingReactivateSuccess => 'Listing reactivated';

  @override
  String get listingAvailableByOrder => 'Available by order';

  @override
  String get listingAvailableByOrderDescription =>
      'You are authorized to offer this make by order.';

  @override
  String get listingCustomsTitle => 'Customs is calculated automatically';

  @override
  String get listingCustomsHint =>
      'Enter the delivered-to-Baku price (before customs) as the listing price. The system calculates the customs duty itself — you only choose where the car is shipped from.';

  @override
  String get listingCustomsInfo =>
      'Customs duty is calculated with the official calculator of the State Customs Committee from the year, fuel type, engine size, price and where the car comes from. It is recalculated on the server when the listing is saved. Buyers see the delivered price and customs in “What the price is made of”, and ≈ delivered price + customs as the main price.';

  @override
  String get listingCustomsOriginOtherDesc =>
      'Europe, USA, Korea, China, Japan, UAE, etc. Import duty applies — most by-order cars fall here.';

  @override
  String get listingCustomsOriginFreeTradeDesc =>
      'No import duty if the car was both made in and shipped from a free-trade country.';

  @override
  String get listingCustomsBuyerSees => 'Buyers will see';

  @override
  String get listingCustomsHeadline => 'Listing price';

  @override
  String get listingCustomsFreeTradeCountries =>
      'Free-trade countries: Russia, Georgia, Moldova, Ukraine, Uzbekistan, Turkmenistan, Kazakhstan, Kyrgyzstan, Tajikistan. No import duty is charged only if the car was both made in and shipped from one of them.';

  @override
  String get listingCustomsInfoTitle => 'How it is calculated';

  @override
  String get listingCustomsOriginLabel => 'Where is the car shipped from?';

  @override
  String get listingCustomsOriginOther => 'Other countries';

  @override
  String get listingCustomsOriginFreeTrade => 'Free-trade country';

  @override
  String get listingCustomsNeedsSpecs =>
      'Fill in year, fuel type, engine size and price to see the customs duty.';

  @override
  String get listingCustomsLoading => 'Calculating customs duty…';

  @override
  String get listingCustomsUnavailable =>
      'The customs calculator is not responding right now — the amount will be calculated automatically after the listing is published.';

  @override
  String get orderPriceTitle => 'What the price is made of';

  @override
  String get orderPriceDelivery => 'Delivered to Baku';

  @override
  String get orderPriceCustoms => 'Customs costs';

  @override
  String get orderPriceCustomsPending => 'Customs costs are being calculated…';

  @override
  String get orderPriceCityAbroad => 'Imported from abroad';

  @override
  String get listingOrderRequiredTitle => 'By-order listing';

  @override
  String get listingOrderRequiredDescription =>
      'This listing is published by order and only for approved makes.';

  @override
  String listingMediaMinimumDescription(int count) {
    return 'Add at least $count images and upload every file.';
  }

  @override
  String get listingPolicyLoadError =>
      'Listing rules could not be loaded. Check your connection and try again.';

  @override
  String get listingPolicyCreationBlocked =>
      'Listing creation is currently unavailable. Check your approved makes and whether the By order service is active.';
}
