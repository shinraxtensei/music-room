export interface ClientInfo {
  platform: string;
  deviceModel: string;
  appVersion: string;
}

type Headers = Record<string, string | string[] | undefined>;

const PLATFORMS = new Set(['android', 'ios', 'web']);
const SAFE = /^[A-Za-z0-9 ._\-()+/]{1,64}$/;

// Works on Express request headers and Socket.io handshake headers alike
export function clientInfoFrom(headers: Headers): ClientInfo {
  const platform = clean(headers['x-platform']);
  return {
    platform:
      platform === 'unknown' || PLATFORMS.has(platform) ? platform : 'invalid',
    deviceModel: clean(headers['x-device-model']),
    appVersion: clean(headers['x-app-version']),
  };
}

function clean(raw: string | string[] | undefined): string {
  const value = Array.isArray(raw) ? raw[0] : raw;
  if (value === undefined || value === '') return 'unknown';
  return SAFE.test(value) ? value : 'invalid';
}
