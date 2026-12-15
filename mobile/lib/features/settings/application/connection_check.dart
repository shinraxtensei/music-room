import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/network/api_client.dart';
import '../data/health_repository.dart';

final healthRepositoryProvider = Provider<HealthRepository>(
  (ref) => HealthRepository(ref.watch(apiClientProvider)),
);

/// Null until "Test connection" is pressed; reset when the URL changes.
final connectionCheckProvider =
    AsyncNotifierProvider<ConnectionCheckNotifier, HealthReport?>(
      ConnectionCheckNotifier.new,
    );

class ConnectionCheckNotifier extends AsyncNotifier<HealthReport?> {
  @override
  HealthReport? build() {
    ref.watch(healthRepositoryProvider);
    return null;
  }

  Future<void> run() async {
    state = const AsyncLoading();
    state = await AsyncValue.guard(ref.read(healthRepositoryProvider).check);
  }
}
