import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_test/flutter_test.dart';
import 'package:material_ui/material_ui.dart';
import 'package:music_room/core/config/api_base_url.dart';
import 'package:music_room/core/network/client_info.dart';
import 'package:music_room/core/storage/preferences.dart';
import 'package:music_room/features/settings/presentation/settings_screen.dart';
import 'package:shared_preferences_platform_interface/in_memory_shared_preferences_async.dart';
import 'package:shared_preferences_platform_interface/shared_preferences_async_platform_interface.dart';

void main() {
  testWidgets('rejects an invalid URL and saves a valid one', (tester) async {
    SharedPreferencesAsyncPlatform.instance =
        InMemorySharedPreferencesAsync.empty();
    final prefs = await openPreferences();
    final container = ProviderContainer(
      overrides: [
        preferencesProvider.overrideWithValue(prefs),
        clientInfoProvider.overrideWithValue(
          const ClientInfo(
            platform: 'android',
            deviceModel: 'test',
            appVersion: '0.0.0',
          ),
        ),
      ],
    );
    addTearDown(container.dispose);

    await tester.pumpWidget(
      UncontrolledProviderScope(
        container: container,
        child: const MaterialApp(home: SettingsScreen()),
      ),
    );
    expect(find.text(defaultApiBaseUrl), findsOneWidget);

    await tester.enterText(find.byType(TextField), 'ftp://10.0.2.2:3000');
    await tester.tap(find.text('Save'));
    await tester.pump();
    expect(find.text('Use http or https'), findsOneWidget);
    expect(prefs.getString(apiBaseUrlKey), isNull);

    await tester.enterText(find.byType(TextField), 'http://192.168.1.10:3000/');
    await tester.tap(find.text('Save'));
    await tester.pumpAndSettle();
    expect(find.text('Use http or https'), findsNothing);
    expect(prefs.getString(apiBaseUrlKey), 'http://192.168.1.10:3000');
    expect(container.read(apiBaseUrlProvider), 'http://192.168.1.10:3000');
  });
}
