import 'package:device_info_plus/device_info_plus.dart';
import 'package:flutter/foundation.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:package_info_plus/package_info_plus.dart';

/// Sent with every request so the API can log which client made it.
class ClientInfo {
  const ClientInfo({
    required this.platform,
    required this.deviceModel,
    required this.appVersion,
  });

  final String platform;
  final String deviceModel;
  final String appVersion;

  static Future<ClientInfo> load() async {
    final package = await PackageInfo.fromPlatform();
    final device = DeviceInfoPlugin();
    final (platform, model) = kIsWeb
        ? ('web', (await device.webBrowserInfo).browserName.name)
        : switch (defaultTargetPlatform) {
            TargetPlatform.android => (
              'android',
              (await device.androidInfo).model,
            ),
            TargetPlatform.iOS => (
              'ios',
              (await device.iosInfo).utsname.machine,
            ),
            final other => (other.name.toLowerCase(), 'unknown'),
          };
    return ClientInfo(
      platform: platform,
      deviceModel: model,
      appVersion: '${package.version}+${package.buildNumber}',
    );
  }

  Map<String, String> get headers => {
    'X-Platform': _safe(platform),
    'X-Device-Model': _safe(deviceModel),
    'X-App-Version': _safe(appVersion),
  };
}

// The API logs anything outside this set, or longer than 64, as "invalid"
String _safe(String value) {
  final cleaned = value.replaceAll(RegExp(r'[^A-Za-z0-9 ._\-()+/]'), '').trim();
  if (cleaned.isEmpty) return 'unknown';
  return cleaned.length > 64 ? cleaned.substring(0, 64) : cleaned;
}

final clientInfoProvider = Provider<ClientInfo>(
  (ref) => throw UnimplementedError('override in main()'),
);
