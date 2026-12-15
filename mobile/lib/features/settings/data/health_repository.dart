import 'package:api_client/api_client.dart';

import '../../../core/network/api_error.dart';

/// Result of GET /api/v1/health: whether the API answered, and each check's state.
class HealthReport {
  const HealthReport({required this.checks});

  /// Check name to up (true) or down (false).
  final Map<String, bool> checks;
}

class HealthRepository {
  const HealthRepository(this._client);

  final ApiClient _client;

  // The 503 body only names failed checks, so the rest are reported up
  static const knownChecks = ['database', 'redis'];

  /// Throws [ApiError] when the API is unreachable or answers unexpectedly.
  Future<HealthReport> check() async {
    try {
      final response = await _client.getPlatformApi().healthCheck();
      final details = response.data?.details.toMap() ?? const {};
      return HealthReport(
        checks: {
          for (final MapEntry(:key, :value) in details.entries)
            key: value.status.name == 'up',
        },
      );
    } catch (error) {
      final apiError = ApiError.from(error);
      if (apiError.statusCode != 503) throw apiError;
      final down = {for (final d in apiError.details) d.field};
      return HealthReport(
        checks: {for (final name in knownChecks) name: !down.contains(name)},
      );
    }
  }
}
