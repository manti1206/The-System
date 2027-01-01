import AsyncStorage from '@react-native-async-storage/async-storage';
import {
  cacheDirectory,
  createDownloadResumable,
  deleteAsync,
  getContentUriAsync,
  type DownloadResumable,
} from 'expo-file-system/legacy';
import * as IntentLauncher from 'expo-intent-launcher';
import { useCallback, useEffect, useRef, useState } from 'react';
import { Linking, Platform } from 'react-native';
import appConfig from '../../app.json';
import {
  PRE_UPDATE_BACKUP_KEY,
  checkForAppUpdate,
  computeDownloadProgress,
  type UpdateCheckResult,
} from '../lib';

export type UpdateDownloadState =
  | 'idle'
  | 'backing-up'
  | 'downloading'
  | 'installing'
  | 'error';

const CURRENT_VERSION = appConfig.expo.version;
const CURRENT_BUILD = appConfig.expo.android.versionCode;
const UPDATE_APK_FILENAME = 'the-system-update.apk';

export function useAppUpdater() {
  const [checking, setChecking] = useState(false);
  const [result, setResult] = useState<UpdateCheckResult | null>(null);
  const [dismissed, setDismissed] = useState(false);
  const [openError, setOpenError] = useState<string | null>(null);

  const [downloadState, setDownloadState] =
    useState<UpdateDownloadState>('idle');
  const [downloadProgress, setDownloadProgress] = useState(0);
  const [downloadedBytes, setDownloadedBytes] = useState(0);
  const [totalBytes, setTotalBytes] = useState(0);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const activeControllerRef = useRef<AbortController | null>(null);
  const downloadRef = useRef<DownloadResumable | null>(null);
  const cancelledRef = useRef(false);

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

    if (
      controller.signal.aborted &&
      updateResult.status === 'error' &&
      updateResult.reason === 'aborted'
    ) {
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

  const cancelDownload = useCallback(async () => {
    cancelledRef.current = true;
    const task = downloadRef.current;
    downloadRef.current = null;
    if (task) {
      try {
        await task.pauseAsync();
      } catch {
        // Ignore pause error if task already ended
      }
    }
    setDownloadState('idle');
    setDownloadProgress(0);
    setDownloadedBytes(0);
    setTotalBytes(0);
    setStatusMessage('Descarga cancelada.');
  }, []);

  const installUpdateInApp = useCallback(
    async (backupJson?: string) => {
      if (!result || result.status !== 'update-available') return;

      if (Platform.OS !== 'android') {
        setStatusMessage(
          'La instalación directa dentro de la app solo funciona en Android.',
        );
        await openDownload();
        return;
      }

      if (!result.apkUrl) {
        setOpenError(
          'Esta versión todavía no tiene un APK adjunto. Usa el enlace externo si ya terminó de compilar.',
        );
        setDownloadState('error');
        return;
      }

      if (!cacheDirectory) {
        setOpenError('No hay espacio temporal disponible en el dispositivo.');
        setDownloadState('error');
        return;
      }

      cancelledRef.current = false;
      setOpenError(null);
      setDownloadProgress(0);
      setDownloadedBytes(0);
      setTotalBytes(0);

      try {
        if (backupJson && backupJson.length > 0) {
          setDownloadState('backing-up');
          setStatusMessage('Guardando respaldo de seguridad local...');
          await AsyncStorage.setItem(PRE_UPDATE_BACKUP_KEY, backupJson);
        }

        if (cancelledRef.current) return;

        const targetUri = `${cacheDirectory}${UPDATE_APK_FILENAME}`;
        await deleteAsync(targetUri, { idempotent: true });

        setDownloadState('downloading');
        setStatusMessage('Descargando actualización dentro de la app...');

        const resumable = createDownloadResumable(
          result.apkUrl,
          targetUri,
          {},
          (progressData) => {
            if (cancelledRef.current) return;
            const written = progressData.totalBytesWritten;
            const expected = progressData.totalBytesExpectedToWrite;
            setDownloadedBytes(written);
            setTotalBytes(expected > 0 ? expected : 0);
            setDownloadProgress(computeDownloadProgress(written, expected));
          },
        );

        downloadRef.current = resumable;
        const downloaded = await resumable.downloadAsync();
        downloadRef.current = null;

        if (cancelledRef.current) return;

        if (!downloaded || downloaded.status !== 200 || !downloaded.uri) {
          throw new Error(
            `Error de descarga (HTTP ${downloaded?.status ?? 0}).`,
          );
        }

        setDownloadProgress(1);
        setDownloadState('installing');
        setStatusMessage('Abriendo instalador nativo de Android...');

        const contentUri = await getContentUriAsync(downloaded.uri);
        await IntentLauncher.startActivityAsync('android.intent.action.VIEW', {
          data: contentUri,
          type: 'application/vnd.android.package-archive',
          flags: 1, // FLAG_GRANT_READ_URI_PERMISSION
        });

        setDownloadState('idle');
        setStatusMessage(
          'Instalador abierto. Confirma «Actualizar» para acoplar los cambios sin perder tus datos.',
        );
      } catch (err) {
        downloadRef.current = null;
        if (cancelledRef.current) return;
        const msg =
          err instanceof Error && err.message.trim().length > 0
            ? err.message
            : 'No se pudo completar la actualización interna.';
        setDownloadState('error');
        setOpenError(
          `${msg} Verifica el permiso «Instalar apps desconocidas» o usa el enlace externo.`,
        );
      }
    },
    [result, openDownload],
  );

  return {
    currentVersion: CURRENT_VERSION,
    currentBuild: CURRENT_BUILD,
    checking,
    result,
    dismissed,
    openError,
    downloadState,
    downloadProgress,
    downloadedBytes,
    totalBytes,
    statusMessage,
    canInstallInApp: Platform.OS === 'android',
    checkNow,
    dismissBanner,
    openDownload,
    installUpdateInApp,
    cancelDownload,
  };
}
