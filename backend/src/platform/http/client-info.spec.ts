import { clientInfoFrom } from './client-info.js';

describe('clientInfoFrom', () => {
  it('marks missing headers as unknown', () => {
    expect(clientInfoFrom({})).toEqual({
      platform: 'unknown',
      deviceModel: 'unknown',
      appVersion: 'unknown',
    });
  });

  it('keeps valid values', () => {
    expect(
      clientInfoFrom({
        'x-platform': 'android',
        'x-device-model': 'Pixel 8 Pro (GC3VE)',
        'x-app-version': '0.1.0+12',
      }),
    ).toEqual({
      platform: 'android',
      deviceModel: 'Pixel 8 Pro (GC3VE)',
      appVersion: '0.1.0+12',
    });
  });

  it('rejects values over 64 characters', () => {
    expect(
      clientInfoFrom({ 'x-device-model': 'a'.repeat(65) }).deviceModel,
    ).toBe('invalid');
    expect(
      clientInfoFrom({ 'x-device-model': 'a'.repeat(64) }).deviceModel,
    ).toBe('a'.repeat(64));
  });

  it.each(['Pixel\n8', '<script>', 'a"b', 'v1;rm', 'é'])(
    'rejects unsafe characters: %j',
    (value) => {
      expect(clientInfoFrom({ 'x-app-version': value }).appVersion).toBe(
        'invalid',
      );
    },
  );

  it('rejects platforms outside android, ios and web', () => {
    expect(clientInfoFrom({ 'x-platform': 'windows' }).platform).toBe(
      'invalid',
    );
    expect(clientInfoFrom({ 'x-platform': 'Android' }).platform).toBe(
      'invalid',
    );
    expect(clientInfoFrom({ 'x-platform': 'ios' }).platform).toBe('ios');
  });

  it('uses the first value of a repeated header', () => {
    expect(clientInfoFrom({ 'x-platform': ['web', 'ios'] }).platform).toBe(
      'web',
    );
    expect(clientInfoFrom({ 'x-device-model': [] }).deviceModel).toBe(
      'unknown',
    );
  });
});
