# mobile

Flutter app, Android first. Talks to the API only; holds no business truth.

## Layout

```
lib/
├── main.dart          opens storage, reads device info, starts the app
├── app.dart           MaterialApp with theme and router
├── core/
│   ├── config/        back-end URL: default, validation, saved value
│   ├── network/       Dio with client headers, generated API client, ApiError
│   ├── router/        go_router: four tabs and Settings
│   ├── storage/       shared_preferences
│   └── theme/         dark Material 3 theme
└── features/
    ├── settings/      back-end URL and connection test
    └── identity/  track_vote/  playlist/  delegation/
```

Each feature splits into `data/` (API calls), `application/` (Riverpod providers and notifiers) and `presentation/` (screens and widgets).

`packages/api_client/` is generated from `backend/openapi.json` and is not committed. Generate it before the first `flutter pub get`; the commands are in the root README.

## Back-end URL

Set it in the app under Settings (gear icon). The default, `http://10.0.2.2:3000`, is the host machine as seen from the Android emulator. On a real phone, use the computer's LAN IP, e.g. `http://192.168.1.10:3000`, with both on the same network. Plain HTTP is allowed in debug and profile builds only.
