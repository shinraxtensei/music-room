import 'package:dio/dio.dart';

/// One error type for every failed API call, shaped like the API's error body.
class ApiError implements Exception {
  const ApiError({
    required this.code,
    required this.message,
    this.statusCode,
    this.details = const [],
    this.requestId,
  });

  /// Null when the request never got an HTTP response.
  final int? statusCode;
  final String code;
  final String message;
  final List<ApiErrorDetail> details;
  final String? requestId;

  bool get isUnreachable => code == unreachable;

  static const unreachable = 'UNREACHABLE';

  factory ApiError.from(Object error) {
    if (error is ApiError) return error;
    if (error is! DioException) {
      return ApiError(code: 'UNKNOWN', message: error.toString());
    }
    final response = error.response;
    if (response == null) {
      return ApiError(
        code: unreachable,
        message: error.type == DioExceptionType.connectionTimeout
            ? 'Timed out connecting to the server'
            : 'Could not connect to the server',
      );
    }
    final body = response.data;
    if (body is Map<String, dynamic> && body['code'] is String) {
      return ApiError(
        statusCode: response.statusCode,
        code: body['code'] as String,
        message: body['message'] as String? ?? '',
        details: [
          for (final d in body['details'] as List<dynamic>? ?? const [])
            if (d is Map<String, dynamic>)
              ApiErrorDetail(
                field: d['field'] as String?,
                message: d['message'] as String? ?? '',
              ),
        ],
        requestId: body['requestId'] as String?,
      );
    }
    return ApiError(
      statusCode: response.statusCode,
      code: 'HTTP_${response.statusCode}',
      message: response.statusMessage ?? 'Unexpected response',
    );
  }

  @override
  String toString() => 'ApiError($statusCode $code: $message)';
}

class ApiErrorDetail {
  const ApiErrorDetail({this.field, required this.message});

  final String? field;
  final String message;
}
