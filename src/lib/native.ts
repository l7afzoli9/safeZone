import { Capacitor } from '@capacitor/core';

export function isNativePlatform(): boolean {
  try {
    return Capacitor.isNativePlatform();
  } catch {
    return false;
  }
}

export function getNativePlatform(): 'android' | 'ios' | 'web' {
  try {
    const platform = Capacitor.getPlatform();
    if (platform === 'android' || platform === 'ios') return platform;
    return 'web';
  } catch {
    return 'web';
  }
}

export async function hideNativeSplashScreen(): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    const { SplashScreen } = await import('@capacitor/splash-screen');
    await SplashScreen.hide({ fadeOutDuration: 220 });
  } catch {
    // Ignore when splash screen plugin is unavailable
  }
}

export async function syncNativeStatusBar(resolvedTheme: 'light' | 'dark'): Promise<void> {
  if (!isNativePlatform()) return;
  try {
    const { StatusBar, Style } = await import('@capacitor/status-bar');
    await StatusBar.setStyle({
      style: resolvedTheme === 'dark' ? Style.Dark : Style.Light,
    });
    if (getNativePlatform() === 'android') {
      await StatusBar.setBackgroundColor({
        color: resolvedTheme === 'dark' ? '#0B0820' : '#F5F7FC',
      });
    }
  } catch {
    // StatusBar APIs can fail on older OS versions or non-native contexts
  }
}

export type HapticKind = 'hold-start' | 'yellow' | 'red' | 'success';

export async function triggerNativeHaptic(kind: HapticKind): Promise<void> {
  if (isNativePlatform()) {
    try {
      const { Haptics, ImpactStyle, NotificationType } = await import('@capacitor/haptics');
      if (kind === 'hold-start') {
        await Haptics.impact({ style: ImpactStyle.Light });
      } else if (kind === 'yellow') {
        await Haptics.notification({ type: NotificationType.Warning });
      } else if (kind === 'red') {
        await Haptics.impact({ style: ImpactStyle.Heavy });
      } else {
        await Haptics.notification({ type: NotificationType.Success });
      }
      return;
    } catch {
      // Fall through to web vibration fallback
    }
  }

  if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
    try {
      if (kind === 'red') {
        navigator.vibrate([80, 40, 120]);
      } else if (kind === 'yellow') {
        navigator.vibrate(60);
      } else if (kind === 'hold-start') {
        navigator.vibrate(15);
      }
    } catch {
      // Vibration blocked or unsupported
    }
  }
}

export async function copyNativeText(text: string): Promise<boolean> {
  if (isNativePlatform()) {
    try {
      const { Clipboard } = await import('@capacitor/clipboard');
      await Clipboard.write({ string: text });
      return true;
    } catch {
      // Fallback to browser clipboard below
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
    try {
      await navigator.clipboard.writeText(text);
      return true;
    } catch {
      return false;
    }
  }
  return false;
}

export interface NativeShareInput {
  title: string;
  text: string;
  dataUrls?: string[];
  filePrefix?: string;
}

export type NativeShareOutcome = 'shared' | 'cancelled' | 'unsupported';

function stripDataUrlPrefix(dataUrl: string): string {
  const commaIdx = dataUrl.indexOf(',');
  return commaIdx >= 0 ? dataUrl.slice(commaIdx + 1) : dataUrl;
}

function isAbortOrCancelError(err: unknown): boolean {
  if (err instanceof DOMException && err.name === 'AbortError') return true;
  if (err instanceof Error && /cancel|abort|dismiss/i.test(err.message)) return true;
  return false;
}

export async function shareNativeContent(input: NativeShareInput): Promise<NativeShareOutcome> {
  if (!isNativePlatform()) {
    return 'unsupported';
  }
  try {
    const { Share } = await import('@capacitor/share');
    const canShareResult = await Share.canShare();
    if (!canShareResult.value) {
      return 'unsupported';
    }

    const fileUris: string[] = [];
    if (input.dataUrls && input.dataUrls.length > 0) {
      const { Filesystem, Directory } = await import('@capacitor/filesystem');
      const prefix = input.filePrefix ?? 'amin-frame';
      for (let i = 0; i < input.dataUrls.length; i++) {
        const res = await Filesystem.writeFile({
          path: `${prefix}-${i + 1}.jpg`,
          data: stripDataUrlPrefix(input.dataUrls[i]),
          directory: Directory.Cache,
          recursive: true,
        });
        if (res.uri) {
          fileUris.push(res.uri);
        }
      }
    }

    await Share.share({
      title: input.title,
      text: input.text,
      files: fileUris.length > 0 ? fileUris : undefined,
      dialogTitle: input.title,
    });
    return 'shared';
  } catch (err) {
    if (isAbortOrCancelError(err)) {
      return 'cancelled';
    }
    return 'unsupported';
  }
}

/**
 * Writes a JSON payload to the app cache and opens the native share sheet.
 * Returns false on web or when sharing fails, so callers can fall back to a
 * browser download.
 */
export async function shareJsonFile(
  filename: string,
  json: string,
  title: string
): Promise<boolean> {
  if (!isNativePlatform()) return false;
  try {
    const { Filesystem, Directory, Encoding } = await import('@capacitor/filesystem');
    const { Share } = await import('@capacitor/share');
    const written = await Filesystem.writeFile({
      path: filename,
      data: json,
      directory: Directory.Cache,
      encoding: Encoding.UTF8,
      recursive: true,
    });
    if (!written.uri) return false;
    await Share.share({ title, url: written.uri, dialogTitle: title });
    return true;
  } catch {
    return false;
  }
}

export interface NativePositionResult {
  coords: {
    latitude: number;
    longitude: number;
    accuracy: number;
  } | null;
  status: 'ok' | 'denied' | 'timeout' | 'unavailable';
}

export async function getNativeCurrentPosition(
  options: PositionOptions
): Promise<NativePositionResult> {
  try {
    const { Geolocation } = await import('@capacitor/geolocation');
    let perm = await Geolocation.checkPermissions();
    if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
      perm = await Geolocation.requestPermissions({
        permissions: ['location', 'coarseLocation'],
      });
    }
    if (perm.location !== 'granted' && perm.coarseLocation !== 'granted') {
      return { coords: null, status: 'denied' };
    }

    const pos = await Geolocation.getCurrentPosition({
      enableHighAccuracy: Boolean(options.enableHighAccuracy),
      timeout: options.timeout ?? 6000,
      maximumAge: options.maximumAge ?? 0,
    });

    const { latitude, longitude, accuracy } = pos.coords;
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return { coords: null, status: 'unavailable' };
    }
    return {
      coords: {
        latitude,
        longitude,
        accuracy: Number.isFinite(accuracy) ? accuracy : 0,
      },
      status: 'ok',
    };
  } catch (err) {
    const msg = err instanceof Error ? err.message.toLowerCase() : '';
    if (msg.includes('denied') || msg.includes('permission')) {
      return { coords: null, status: 'denied' };
    }
    if (msg.includes('timeout')) {
      return { coords: null, status: 'timeout' };
    }
    return { coords: null, status: 'unavailable' };
  }
}

export async function setupNativeBackButton(canNavigateBack: () => boolean): Promise<() => void> {
  if (!isNativePlatform()) {
    return () => {};
  }
  try {
    const { App } = await import('@capacitor/app');
    const handle = await App.addListener('backButton', ({ canGoBack }) => {
      if (canGoBack || canNavigateBack()) {
        window.history.back();
      } else {
        void App.exitApp();
      }
    });
    return () => {
      void handle.remove();
    };
  } catch {
    return () => {};
  }
}
