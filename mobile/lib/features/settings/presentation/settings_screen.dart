import 'package:material_ui/material_ui.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';

import '../../../core/config/api_base_url.dart';
import '../../../core/network/api_error.dart';
import '../application/connection_check.dart';
import '../data/health_repository.dart';

class SettingsScreen extends ConsumerStatefulWidget {
  const SettingsScreen({super.key});

  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen> {
  late final _controller = TextEditingController(
    text: ref.read(apiBaseUrlProvider),
  );
  String? _error;

  @override
  void dispose() {
    _controller.dispose();
    super.dispose();
  }

  Future<void> _save() async {
    final error = validateApiBaseUrl(_controller.text);
    setState(() => _error = error);
    if (error != null) return;
    await ref.read(apiBaseUrlProvider.notifier).save(_controller.text);
    _controller.text = ref.read(apiBaseUrlProvider);
    if (!mounted) return;
    ScaffoldMessenger.of(context)
        .showSnackBar(const SnackBar(content: Text('Server address saved')));
  }

  @override
  Widget build(BuildContext context) {
    final current = ref.watch(apiBaseUrlProvider);
    final check = ref.watch(connectionCheckProvider);

    return Scaffold(
      appBar: AppBar(title: const Text('Settings')),
      body: ListView(
        padding: const EdgeInsets.all(20),
        children: [
          Text('Server', style: Theme.of(context).textTheme.titleLarge),
          const SizedBox(height: 12),
          TextField(
            controller: _controller,
            keyboardType: TextInputType.url,
            autocorrect: false,
            decoration: InputDecoration(
              labelText: 'Back-end URL',
              errorText: _error,
              helperText:
                  'Emulator: $defaultApiBaseUrl. Phone: http://<computer LAN IP>:3000',
              helperMaxLines: 2,
            ),
            onSubmitted: (_) => _save(),
          ),
          const SizedBox(height: 16),
          Row(
            children: [
              Expanded(
                child: FilledButton(
                  onPressed: _save,
                  child: const Text('Save'),
                ),
              ),
              const SizedBox(width: 12),
              Expanded(
                child: OutlinedButton(
                  onPressed: check.isLoading
                      ? null
                      : ref.read(connectionCheckProvider.notifier).run,
                  child: const Text('Test connection'),
                ),
              ),
            ],
          ),
          const SizedBox(height: 24),
          Text('Using $current', style: Theme.of(context).textTheme.bodySmall),
          const SizedBox(height: 12),
          switch (check) {
            AsyncLoading() => const Center(child: CircularProgressIndicator()),
            AsyncError(:final error) => _ResultCard(
              title: ApiError.from(error).isUnreachable
                  ? 'Unreachable'
                  : 'Error',
              subtitle: ApiError.from(error).message,
              ok: false,
            ),
            AsyncData(value: final HealthReport report) => Column(
              children: [
                const _ResultCard(title: 'API reachable', ok: true),
                for (final MapEntry(:key, :value) in report.checks.entries)
                  _ResultCard(
                    title: '$key ${value ? 'up' : 'down'}',
                    ok: value,
                  ),
              ],
            ),
            _ => const SizedBox.shrink(),
          },
        ],
      ),
    );
  }
}

class _ResultCard extends StatelessWidget {
  const _ResultCard({required this.title, required this.ok, this.subtitle});

  final String title;
  final String? subtitle;
  final bool ok;

  @override
  Widget build(BuildContext context) {
    final colors = Theme.of(context).colorScheme;
    return Card(
      child: ListTile(
        leading: Icon(
          ok ? Icons.check_circle : Icons.error,
          color: ok ? colors.primary : colors.error,
        ),
        title: Text(title),
        subtitle: subtitle == null ? null : Text(subtitle!),
      ),
    );
  }
}
