import { afterEach, describe, expect, it, vi } from 'vitest';

const capacitorMock = vi.hoisted(() => ({
  isNativePlatform: vi.fn(() => false),
  getPlatform: vi.fn(() => 'web'),
}));

const geolocationMock = vi.hoisted(() => ({
  checkPermissions: vi.fn(),
  requestPermissions: vi.fn(),
  getCurrentPosition: vi.fn(),
}));

const filesystemMock = vi.hoisted(() => ({
  writeFile: vi.fn(),
}));

const shareMock = vi.hoisted(() => ({
  canShare: vi.fn(),
  share: vi.fn(),
}));

vi.mock('@capacitor/core', () => ({
  Capacitor: capacitorMock,
}));

vi.mock('@capacitor/geolocation', () => ({
  Geolocation: geolocationMock,
}));

vi.mock('@capacitor/filesystem', () => ({
  Directory: { Cache: 'CACHE' },
  Filesystem: filesystemMock,
}));

vi.mock('@capacitor/share', () => ({
  Share: shareMock,
}));

import { copyNativeText, isNativePlatform, shareNativeContent } from '../native';
import { getConsentedPositionDetailed } from '../../services/geo';

afterEach(() => {
  capacitorMock.isNativePlatform.mockReturnValue(false);
  capacitorMock.getPlatform.mockReturnValue('web');
  vi.clearAllMocks();
});

describe('native bridge', () => {
  it('detects web fallback and copies text via navigator.clipboard', async () => {
    expect(isNativePlatform()).toBe(false);
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: { writeText },
    });

    const ok = await copyNativeText('Alerte Amin');
    expect(ok).toBe(true);
    expect(writeText).toHaveBeenCalledWith('Alerte Amin');
  });

  it('never calls native Geolocation when consent is false', async () => {
    capacitorMock.isNativePlatform.mockReturnValue(true);
    capacitorMock.getPlatform.mockReturnValue('ios');

    const res = await getConsentedPositionDetailed(false);
    expect(res).toEqual({ coords: null, status: 'consent_required' });
    expect(geolocationMock.checkPermissions).not.toHaveBeenCalled();
    expect(geolocationMock.getCurrentPosition).not.toHaveBeenCalled();
  });

  it('requests native permissions and returns coords on Android/iOS when consented', async () => {
    capacitorMock.isNativePlatform.mockReturnValue(true);
    capacitorMock.getPlatform.mockReturnValue('android');
    geolocationMock.checkPermissions.mockResolvedValue({ location: 'prompt', coarseLocation: 'prompt' });
    geolocationMock.requestPermissions.mockResolvedValue({ location: 'granted', coarseLocation: 'granted' });
    geolocationMock.getCurrentPosition.mockResolvedValue({
      coords: { latitude: 33.589, longitude: -7.611, accuracy: 18 },
    });

    const res = await getConsentedPositionDetailed(true);
    expect(geolocationMock.requestPermissions).toHaveBeenCalled();
    expect(res).toEqual({
      coords: { latitude: 33.589, longitude: -7.611, accuracy: 18 },
      status: 'ok',
    });
  });

  it('returns denied when native location permission is refused', async () => {
    capacitorMock.isNativePlatform.mockReturnValue(true);
    geolocationMock.checkPermissions.mockResolvedValue({ location: 'denied', coarseLocation: 'denied' });
    geolocationMock.requestPermissions.mockResolvedValue({ location: 'denied', coarseLocation: 'denied' });

    const res = await getConsentedPositionDetailed(true);
    expect(res).toEqual({ coords: null, status: 'denied' });
    expect(geolocationMock.getCurrentPosition).not.toHaveBeenCalled();
  });

  it('writes captured frames to Cache and shares via Capacitor Share on native', async () => {
    capacitorMock.isNativePlatform.mockReturnValue(true);
    shareMock.canShare.mockResolvedValue({ value: true });
    filesystemMock.writeFile
      .mockResolvedValueOnce({ uri: 'file:///cache/amin-1.jpg' })
      .mockResolvedValueOnce({ uri: 'file:///cache/amin-2.jpg' });
    shareMock.share.mockResolvedValue({ activityType: 'net.whatsapp.WhatsApp' });

    const outcome = await shareNativeContent({
      title: 'Urgence Amin',
      text: 'Besoin aide',
      dataUrls: ['data:image/jpeg;base64,AAA', 'data:image/jpeg;base64,BBB'],
      filePrefix: 'amin',
    });

    expect(outcome).toBe('shared');
    expect(filesystemMock.writeFile).toHaveBeenCalledTimes(2);
    expect(shareMock.share).toHaveBeenCalledWith({
      title: 'Urgence Amin',
      text: 'Besoin aide',
      files: ['file:///cache/amin-1.jpg', 'file:///cache/amin-2.jpg'],
      dialogTitle: 'Urgence Amin',
    });
  });
});
