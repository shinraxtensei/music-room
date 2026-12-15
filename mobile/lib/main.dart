import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import 'app.dart';
import 'core/network/client_info.dart';
import 'core/storage/preferences.dart';

Future<void> main() async {
  WidgetsFlutterBinding.ensureInitialized();
  final (prefs, clientInfo) = (
    await openPreferences(),
    await ClientInfo.load(),
  );
  runApp(
    ProviderScope(
      overrides: [
        preferencesProvider.overrideWithValue(prefs),
        clientInfoProvider.overrideWithValue(clientInfo),
      ],
      child: const MusicRoomApp(),
    ),
  );
}
