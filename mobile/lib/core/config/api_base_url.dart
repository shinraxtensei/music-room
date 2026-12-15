import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../storage/preferences.dart';

// 10.0.2.2 is the host machine as seen from the Android emulator
const defaultApiBaseUrl = 'http://10.0.2.2:3000';

/// Returns an error message, or null when [input] is an http(s) origin.
String? validateApiBaseUrl(String input) {
  final uri = Uri.tryParse(input.trim());
  if (uri == null || !uri.hasScheme || uri.host.isEmpty) {
    return 'Enter a URL like http://192.168.1.10:3000';
  }
  if (uri.scheme != 'http' && uri.scheme != 'https') {
    return 'Use http or https';
  }
  if ((uri.path.isNotEmpty && uri.path != '/') ||
      uri.hasQuery ||
      uri.hasFragment ||
      uri.userInfo.isNotEmpty) {
    return 'Only scheme, host and port, no path';
  }
  return null;
}

final apiBaseUrlProvider = NotifierProvider<ApiBaseUrlNotifier, String>(
  ApiBaseUrlNotifier.new,
);

class ApiBaseUrlNotifier extends Notifier<String> {
  @override
  String build() =>
      ref.watch(preferencesProvider).getString(apiBaseUrlKey) ??
      defaultApiBaseUrl;

  Future<void> save(String input) async {
    final uri = Uri.parse(input.trim());
    final url = uri.replace(path: '').toString();
    await ref.read(preferencesProvider).setString(apiBaseUrlKey, url);
    state = url;
  }
}
