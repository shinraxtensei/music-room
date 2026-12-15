import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:shared_preferences/shared_preferences.dart';

const apiBaseUrlKey = 'api_base_url';

Future<SharedPreferencesWithCache> openPreferences() =>
    SharedPreferencesWithCache.create(
      cacheOptions: const SharedPreferencesWithCacheOptions(
        allowList: {apiBaseUrlKey},
      ),
    );

// Opened in main() so reads stay synchronous everywhere else
final preferencesProvider = Provider<SharedPreferencesWithCache>(
  (ref) => throw UnimplementedError('override in main()'),
);
