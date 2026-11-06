import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';
import 'package:dio/dio.dart';
import 'package:flutter_test/flutter_test.dart';

import 'package:avtoline_mobile/src/core/errors/failure_mapper.dart';
import 'package:avtoline_mobile/src/core/result/result.dart';
import 'package:avtoline_mobile/src/features/inquiries/data/dealer_inquiry_repository_impl.dart';
import 'package:avtoline_mobile/src/features/inquiries/domain/inquiry_models.dart';

void main() {
  late List<RequestOptions> requests;
  late Object? Function(RequestOptions) answer;

  DealerInquiryRepositoryImpl repository() {
    final dio = Dio(BaseOptions(baseUrl: 'https://api.test'))
      ..interceptors.add(InterceptorsWrapper(onRequest: (options, handler) {
        requests.add(options);
        handler.resolve(Response(requestOptions: options, statusCode: 200, data: answer(options)));
      }));
    return DealerInquiryRepositoryImpl(MobileInquiryControllerApi(dio), MobileDashboardApi(dio), const FailureMapper());
  }

  setUp(() => requests = []);

  test('byStage asks the inbox with dealerStatus and maps the salon fields', () async {
    answer = (_) => {
      'items': [
        {'id': 5, 'viewerRole': 'SELLER', 'dealerStatus': 'NEGOTIATING', 'dealerNote': 'zəng et', 'messages': []},
      ],
      'page': 0, 'hasNextPage': false, 'totalItems': 1,
    };

    final result = await repository().byStage(InquiryDealerStage.negotiating);

    final page = (result as Success<InquiryPage>).value;
    expect(requests.single.queryParameters['dealerStatus'], 'NEGOTIATING');
    expect(page.items.single.dealerStage, InquiryDealerStage.negotiating);
    expect(page.items.single.dealerNote, 'zəng et');
  });

  test('update sends the stage code and returns what the server saved', () async {
    answer = (_) => {'id': 5, 'dealerStatus': 'SOLD', 'dealerNote': 'bitdi'};

    final result = await repository().update(5, stage: InquiryDealerStage.sold, note: 'bitdi');

    final saved = (result as Success).value as ({InquiryDealerStage? stage, String? note});
    expect(requests.single.method, 'PATCH');
    expect(requests.single.path, endsWith('/dashboard/inquiries/5'));
    expect(requests.single.data.toString(), contains('SOLD'));
    expect(saved.stage, InquiryDealerStage.sold);
    expect(saved.note, 'bitdi');
  });

  test('stage counts fill every stage, zeros included', () async {
    answer = (_) => {'NEW': 2, 'SOLD': 1};

    final counts = ((await repository().stageCounts()) as Success<Map<InquiryDealerStage, int>>).value;

    expect(counts[InquiryDealerStage.newLead], 2);
    expect(counts[InquiryDealerStage.sold], 1);
    expect(counts[InquiryDealerStage.closed], 0);
  });
}
