import 'package:material_ui/material_ui.dart';
import 'package:google_fonts/google_fonts.dart';

const _background = Color(0xFF0B0C10);
const _surface = Color(0xFF17191E);
const _accent = Color(0xFFE8FF59);
const _onAccent = Color(0xFF0B0C10);

ThemeData appTheme() {
  final scheme =
      ColorScheme.fromSeed(
        seedColor: _accent,
        brightness: Brightness.dark,
      ).copyWith(
        primary: _accent,
        onPrimary: _onAccent,
        secondary: _accent,
        onSecondary: _onAccent,
        secondaryContainer: _accent,
        onSecondaryContainer: _onAccent,
        surface: _background,
        surfaceContainer: _surface,
        surfaceContainerLow: _surface,
        surfaceContainerHigh: _surface,
      );
  final base = ThemeData(colorScheme: scheme, useMaterial3: true);
  final body = GoogleFonts.interTextTheme(base.textTheme);
  final titles = GoogleFonts.spaceGroteskTextTheme(base.textTheme);

  return base.copyWith(
    scaffoldBackgroundColor: _background,
    textTheme: body.copyWith(
      displayLarge: titles.displayLarge,
      displayMedium: titles.displayMedium,
      displaySmall: titles.displaySmall,
      headlineLarge: titles.headlineLarge,
      headlineMedium: titles.headlineMedium,
      headlineSmall: titles.headlineSmall,
      titleLarge: titles.titleLarge,
      titleMedium: titles.titleMedium,
    ),
    appBarTheme: const AppBarTheme(backgroundColor: _background),
    cardTheme: const CardThemeData(color: _surface),
    navigationBarTheme: const NavigationBarThemeData(backgroundColor: _surface),
  );
}
