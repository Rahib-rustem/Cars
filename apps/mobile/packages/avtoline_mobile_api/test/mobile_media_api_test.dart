import 'package:test/test.dart';
import 'package:avtoline_mobile_api/avtoline_mobile_api.dart';

/// tests for MobileMediaApi
void main() {
  final instance = AvtolineMobileApi().getMobileMediaApi();

  group(MobileMediaApi, () {
    //Future<PresignResponse> confirm(ConfirmUploadRequest confirmUploadRequest) async
    test('test confirm', () async {
      // TODO
    });

    //Future<MediaDraftResponse> createDraft() async
    test('test createDraft', () async {
      // TODO
    });

    //Future discard(DiscardUploadRequest discardUploadRequest) async
    test('test discard', () async {
      // TODO
    });

    //Future<PresignResponse> presign(PresignRequest presignRequest) async
    test('test presign', () async {
      // TODO
    });

    //Future<PresignResponse> uploadPhoto({ String draftId }) async
    test('test uploadPhoto', () async {
      // TODO
    });
  });
}
