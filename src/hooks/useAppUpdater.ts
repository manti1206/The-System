import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking } from 'react-native';
import appConfig from '../../app.json';
import { checkForAppUpdate, type UpdateCheckResult } from '../lib';

const CURRENT_VERSION = appConfig.expo.version;
const CURRENT_BUILD = appConfig.expo.android.versionCode;

export function useAppUpdater() {
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<UpdateCheckResult | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [openError, setOpenError] = useState<string | null>(null);
  const activeControllerRef = useRef<AbortController | null>(null);

  const checkNow = useCallback(async (manual: boolean = true) => {
    activeControllerRef.current?.abort();
    const controller = new AbortController();
    activeControllerRef.current = controller;

    setChecking(true);
    setOpenError(null);
    if (manual) {
      setDismissed(false);
    }

    const updateResult = await checkForAppUpdate({
      currentVersion: CURRENT_VERSION,
      currentBuild: CURRENT_BUILD,
      signal: controller.signal,
    });

    if (controller.signal.aborted && updateResult.status === 'error' && updateResult.reason === 'aborted') {
      return;
    }

    if (activeControllerRef.current === controller) {
      activeControllerRef.current = null;
      setResult(updateResult);
      setChecking(false);
    }
  }, []);

  // Silent non-blocking check on startup
  useEffect(() => {
    void checkNow(false);
    return () => {
      activeControllerRef.current?.abort();
    };
  }, [checkNow]);

  const dismissBanner = useCallback(() => {
    setDismissed(true);
  }, []);

  const openDownload = useCallback(async () => {
    if (!result || result.status !== 'update-available') return;
    const url = result.apkUrl ?? result.releaseUrl;

    try {
      await Linking.openURL(url);
      setOpenError(null);
    } catch {
      setOpenError('No se pudo abrir el enlace de descarga.');
    }
  }, [result]);

  return {
    currentVersion: CURRENT_VERSION,
    currentBuild: CURRENT_BUILD,
    checking,
    result,
    dismissed,
    openError,
    checkNow,
    dismissBanner,
    openDownload,
  };
}
