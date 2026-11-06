import 'package:avtoline_mobile_api/src/model/account_profile_update_request.dart';
import 'package:avtoline_mobile_api/src/model/account_summary_response.dart';
import 'package:avtoline_mobile_api/src/model/auth_response.dart';
import 'package:avtoline_mobile_api/src/model/bulk_listing_item.dart';
import 'package:avtoline_mobile_api/src/model/bulk_listing_request.dart';
import 'package:avtoline_mobile_api/src/model/bulk_listing_response.dart';
import 'package:avtoline_mobile_api/src/model/bulk_price_change.dart';
import 'package:avtoline_mobile_api/src/model/business_application_request.dart';
import 'package:avtoline_mobile_api/src/model/business_application_response.dart';
import 'package:avtoline_mobile_api/src/model/car_response.dart';
import 'package:avtoline_mobile_api/src/model/city_response.dart';
import 'package:avtoline_mobile_api/src/model/confirm_upload_request.dart';
import 'package:avtoline_mobile_api/src/model/create_car_request.dart';
import 'package:avtoline_mobile_api/src/model/customs_duty_estimate.dart';
import 'package:avtoline_mobile_api/src/model/customs_duty_request.dart';
import 'package:avtoline_mobile_api/src/model/dashboard_inquiry_response.dart';
import 'package:avtoline_mobile_api/src/model/day_stats.dart';
import 'package:avtoline_mobile_api/src/model/dealer_make_count.dart';
import 'package:avtoline_mobile_api/src/model/dealer_salon_response.dart';
import 'package:avtoline_mobile_api/src/model/dealer_stats_response.dart';
import 'package:avtoline_mobile_api/src/model/dealer_team.dart';
import 'package:avtoline_mobile_api/src/model/device_registration_response.dart';
import 'package:avtoline_mobile_api/src/model/discard_upload_request.dart';
import 'package:avtoline_mobile_api/src/model/duty_line_item.dart';
import 'package:avtoline_mobile_api/src/model/favorite_status_response.dart';
import 'package:avtoline_mobile_api/src/model/has_reported_response.dart';
import 'package:avtoline_mobile_api/src/model/image_dimension.dart';
import 'package:avtoline_mobile_api/src/model/inquiry_message_response.dart';
import 'package:avtoline_mobile_api/src/model/inquiry_response.dart';
import 'package:avtoline_mobile_api/src/model/listing_daily_stats_response.dart';
import 'package:avtoline_mobile_api/src/model/market_price.dart';
import 'package:avtoline_mobile_api/src/model/media_draft_response.dart';
import 'package:avtoline_mobile_api/src/model/media_item.dart';
import 'package:avtoline_mobile_api/src/model/mobile_account_delete_request.dart';
import 'package:avtoline_mobile_api/src/model/mobile_app_config_response.dart';
import 'package:avtoline_mobile_api/src/model/mobile_catalog_config_response.dart';
import 'package:avtoline_mobile_api/src/model/mobile_catalog_detail_response.dart';
import 'package:avtoline_mobile_api/src/model/mobile_catalog_listing_response.dart';
import 'package:avtoline_mobile_api/src/model/mobile_catalog_media_response.dart';
import 'package:avtoline_mobile_api/src/model/mobile_catalog_page_response.dart';
import 'package:avtoline_mobile_api/src/model/mobile_contact_phone_response.dart';
import 'package:avtoline_mobile_api/src/model/mobile_dashboard_listing_response.dart';
import 'package:avtoline_mobile_api/src/model/mobile_dealer_profile_response.dart';
import 'package:avtoline_mobile_api/src/model/mobile_dealer_summary_page_response.dart';
import 'package:avtoline_mobile_api/src/model/mobile_dealer_summary_response.dart';
import 'package:avtoline_mobile_api/src/model/mobile_inquiry_page_response.dart';
import 'package:avtoline_mobile_api/src/model/mobile_listing_page_response.dart';
import 'package:avtoline_mobile_api/src/model/mobile_listing_policy_response.dart';
import 'package:avtoline_mobile_api/src/model/mobile_notification_page_response.dart';
import 'package:avtoline_mobile_api/src/model/mobile_notification_response.dart';
import 'package:avtoline_mobile_api/src/model/mobile_otp_verify_request.dart';
import 'package:avtoline_mobile_api/src/model/mobile_refresh_request.dart';
import 'package:avtoline_mobile_api/src/model/mobile_token_response.dart';
import 'package:avtoline_mobile_api/src/model/mobile_unread_count_response.dart';
import 'package:avtoline_mobile_api/src/model/mobile_web_socket_ticket_response.dart';
import 'package:avtoline_mobile_api/src/model/my_team_invitation.dart';
import 'package:avtoline_mobile_api/src/model/otp_request.dart';
import 'package:avtoline_mobile_api/src/model/otp_send_response.dart';
import 'package:avtoline_mobile_api/src/model/page_dashboard_inquiry_response.dart';
import 'package:avtoline_mobile_api/src/model/page_mobile_dashboard_listing_response.dart';
import 'package:avtoline_mobile_api/src/model/pageable.dart';
import 'package:avtoline_mobile_api/src/model/pageable_object.dart';
import 'package:avtoline_mobile_api/src/model/preference.dart';
import 'package:avtoline_mobile_api/src/model/presign_request.dart';
import 'package:avtoline_mobile_api/src/model/presign_response.dart';
import 'package:avtoline_mobile_api/src/model/price_assessment_request.dart';
import 'package:avtoline_mobile_api/src/model/price_outlier_assessment.dart';
import 'package:avtoline_mobile_api/src/model/register_device_request.dart';
import 'package:avtoline_mobile_api/src/model/reply_template_request.dart';
import 'package:avtoline_mobile_api/src/model/reply_template_response.dart';
import 'package:avtoline_mobile_api/src/model/report_listing_request.dart';
import 'package:avtoline_mobile_api/src/model/salon_profile_data.dart';
import 'package:avtoline_mobile_api/src/model/salon_profile_request.dart';
import 'package:avtoline_mobile_api/src/model/search_suggestion.dart';
import 'package:avtoline_mobile_api/src/model/send_inquiry_request.dart';
import 'package:avtoline_mobile_api/src/model/sort_object.dart';
import 'package:avtoline_mobile_api/src/model/stats_totals.dart';
import 'package:avtoline_mobile_api/src/model/team_invitation.dart';
import 'package:avtoline_mobile_api/src/model/team_invite_request.dart';
import 'package:avtoline_mobile_api/src/model/team_member.dart';
import 'package:avtoline_mobile_api/src/model/team_role_change_request.dart';
import 'package:avtoline_mobile_api/src/model/update_dealer_inquiry_request.dart';
import 'package:avtoline_mobile_api/src/model/update_notification_preference_request.dart';
import 'package:avtoline_mobile_api/src/model/vehicle_color_response.dart';
import 'package:avtoline_mobile_api/src/model/vehicle_fuel_type_response.dart';
import 'package:avtoline_mobile_api/src/model/vehicle_generation_response.dart';
import 'package:avtoline_mobile_api/src/model/vehicle_make_response.dart';
import 'package:avtoline_mobile_api/src/model/vehicle_makes_grouped_response.dart';
import 'package:avtoline_mobile_api/src/model/vehicle_meta_response.dart';
import 'package:avtoline_mobile_api/src/model/vehicle_model_profile_response.dart';
import 'package:avtoline_mobile_api/src/model/vehicle_model_response.dart';
import 'package:avtoline_mobile_api/src/model/vehicle_modification_response.dart';
import 'package:avtoline_mobile_api/src/model/vehicle_option_response.dart';
import 'package:avtoline_mobile_api/src/model/vehicle_picker_model_response.dart';
import 'package:avtoline_mobile_api/src/model/vehicle_variant_response.dart';

final _regList = RegExp(r'^List<(.*)>$');
final _regSet = RegExp(r'^Set<(.*)>$');
final _regMap = RegExp(r'^Map<String,(.*)>$');

ReturnType deserialize<ReturnType, BaseType>(
  dynamic value,
  String targetType, {
  bool growable = true,
}) {
  switch (targetType) {
    case 'String':
      return '$value' as ReturnType;
    case 'int':
      return (value is int ? value : int.parse('$value')) as ReturnType;
    case 'bool':
      if (value is bool) {
        return value as ReturnType;
      }
      final valueString = '$value'.toLowerCase();
      return (valueString == 'true' || valueString == '1') as ReturnType;
    case 'double':
      return (value is double ? value : double.parse('$value')) as ReturnType;
    case 'AccountProfileUpdateRequest':
      return AccountProfileUpdateRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'AccountSummaryResponse':
      return AccountSummaryResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'AuthResponse':
      return AuthResponse.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'BulkListingItem':
      return BulkListingItem.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'BulkListingRequest':
      return BulkListingRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'BulkListingResponse':
      return BulkListingResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'BulkPriceChange':
      return BulkPriceChange.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'BusinessApplicationRequest':
      return BusinessApplicationRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'BusinessApplicationResponse':
      return BusinessApplicationResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'CarResponse':
      return CarResponse.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'CityResponse':
      return CityResponse.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'ConfirmUploadRequest':
      return ConfirmUploadRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'CreateCarRequest':
      return CreateCarRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'CustomsDutyEstimate':
      return CustomsDutyEstimate.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'CustomsDutyRequest':
      return CustomsDutyRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'DashboardInquiryResponse':
      return DashboardInquiryResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'DayStats':
      return DayStats.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'DealerMakeCount':
      return DealerMakeCount.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'DealerSalonResponse':
      return DealerSalonResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'DealerStatsResponse':
      return DealerStatsResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'DealerTeam':
      return DealerTeam.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'DeviceRegistrationResponse':
      return DeviceRegistrationResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'DiscardUploadRequest':
      return DiscardUploadRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'DutyLineItem':
      return DutyLineItem.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'FavoriteStatusResponse':
      return FavoriteStatusResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'HasReportedResponse':
      return HasReportedResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'ImageDimension':
      return ImageDimension.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'InquiryMessageResponse':
      return InquiryMessageResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'InquiryResponse':
      return InquiryResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'ListingDailyStatsResponse':
      return ListingDailyStatsResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MarketPrice':
      return MarketPrice.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'MediaDraftResponse':
      return MediaDraftResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MediaItem':
      return MediaItem.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'MobileAccountDeleteRequest':
      return MobileAccountDeleteRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MobileAppConfigResponse':
      return MobileAppConfigResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MobileCatalogConfigResponse':
      return MobileCatalogConfigResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MobileCatalogDetailResponse':
      return MobileCatalogDetailResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MobileCatalogListingResponse':
      return MobileCatalogListingResponse.fromJson(
            value as Map<String, dynamic>,
          )
          as ReturnType;
    case 'MobileCatalogMediaResponse':
      return MobileCatalogMediaResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MobileCatalogPageResponse':
      return MobileCatalogPageResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MobileContactPhoneResponse':
      return MobileContactPhoneResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MobileDashboardListingResponse':
      return MobileDashboardListingResponse.fromJson(
            value as Map<String, dynamic>,
          )
          as ReturnType;
    case 'MobileDealerProfileResponse':
      return MobileDealerProfileResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MobileDealerSummaryPageResponse':
      return MobileDealerSummaryPageResponse.fromJson(
            value as Map<String, dynamic>,
          )
          as ReturnType;
    case 'MobileDealerSummaryResponse':
      return MobileDealerSummaryResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MobileInquiryPageResponse':
      return MobileInquiryPageResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MobileListingPageResponse':
      return MobileListingPageResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MobileListingPolicyResponse':
      return MobileListingPolicyResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MobileNotificationPageResponse':
      return MobileNotificationPageResponse.fromJson(
            value as Map<String, dynamic>,
          )
          as ReturnType;
    case 'MobileNotificationResponse':
      return MobileNotificationResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MobileOtpVerifyRequest':
      return MobileOtpVerifyRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MobileRefreshRequest':
      return MobileRefreshRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MobileTokenResponse':
      return MobileTokenResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MobileUnreadCountResponse':
      return MobileUnreadCountResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'MobileWebSocketTicketResponse':
      return MobileWebSocketTicketResponse.fromJson(
            value as Map<String, dynamic>,
          )
          as ReturnType;
    case 'MyTeamInvitation':
      return MyTeamInvitation.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'OtpRequest':
      return OtpRequest.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'OtpSendResponse':
      return OtpSendResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'PageDashboardInquiryResponse':
      return PageDashboardInquiryResponse.fromJson(
            value as Map<String, dynamic>,
          )
          as ReturnType;
    case 'PageMobileDashboardListingResponse':
      return PageMobileDashboardListingResponse.fromJson(
            value as Map<String, dynamic>,
          )
          as ReturnType;
    case 'Pageable':
      return Pageable.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'PageableObject':
      return PageableObject.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'Preference':
      return Preference.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'PresignRequest':
      return PresignRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'PresignResponse':
      return PresignResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'PriceAssessmentRequest':
      return PriceAssessmentRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'PriceOutlierAssessment':
      return PriceOutlierAssessment.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'RegisterDeviceRequest':
      return RegisterDeviceRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'ReplyTemplateRequest':
      return ReplyTemplateRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'ReplyTemplateResponse':
      return ReplyTemplateResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'ReportListingRequest':
      return ReportListingRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'SalonProfileData':
      return SalonProfileData.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'SalonProfileRequest':
      return SalonProfileRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'SearchSuggestion':
      return SearchSuggestion.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'SendInquiryRequest':
      return SendInquiryRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'SortObject':
      return SortObject.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'StatsTotals':
      return StatsTotals.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'TeamInvitation':
      return TeamInvitation.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'TeamInviteRequest':
      return TeamInviteRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'TeamMember':
      return TeamMember.fromJson(value as Map<String, dynamic>) as ReturnType;
    case 'TeamRoleChangeRequest':
      return TeamRoleChangeRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'UpdateDealerInquiryRequest':
      return UpdateDealerInquiryRequest.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'UpdateNotificationPreferenceRequest':
      return UpdateNotificationPreferenceRequest.fromJson(
            value as Map<String, dynamic>,
          )
          as ReturnType;
    case 'VehicleColorResponse':
      return VehicleColorResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'VehicleFuelTypeResponse':
      return VehicleFuelTypeResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'VehicleGenerationResponse':
      return VehicleGenerationResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'VehicleMakeResponse':
      return VehicleMakeResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'VehicleMakesGroupedResponse':
      return VehicleMakesGroupedResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'VehicleMetaResponse':
      return VehicleMetaResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'VehicleModelProfileResponse':
      return VehicleModelProfileResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'VehicleModelResponse':
      return VehicleModelResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'VehicleModificationResponse':
      return VehicleModificationResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'VehicleOptionResponse':
      return VehicleOptionResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'VehiclePickerModelResponse':
      return VehiclePickerModelResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    case 'VehicleVariantResponse':
      return VehicleVariantResponse.fromJson(value as Map<String, dynamic>)
          as ReturnType;
    default:
      RegExpMatch? match;

      if (value is List && (match = _regList.firstMatch(targetType)) != null) {
        targetType = match![1]!; // ignore: parameter_assignments
        return value
                .map<BaseType>(
                  (dynamic v) => deserialize<BaseType, BaseType>(
                    v,
                    targetType,
                    growable: growable,
                  ),
                )
                .toList(growable: growable)
            as ReturnType;
      }
      if (value is Set && (match = _regSet.firstMatch(targetType)) != null) {
        targetType = match![1]!; // ignore: parameter_assignments
        return value
                .map<BaseType>(
                  (dynamic v) => deserialize<BaseType, BaseType>(
                    v,
                    targetType,
                    growable: growable,
                  ),
                )
                .toSet()
            as ReturnType;
      }
      if (value is Map && (match = _regMap.firstMatch(targetType)) != null) {
        targetType = match![1]!.trim(); // ignore: parameter_assignments
        return Map<String, BaseType>.fromIterables(
              value.keys as Iterable<String>,
              value.values.map(
                (dynamic v) => deserialize<BaseType, BaseType>(
                  v,
                  targetType,
                  growable: growable,
                ),
              ),
            )
            as ReturnType;
      }
      break;
  }
  throw Exception('Cannot deserialize');
}
