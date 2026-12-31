import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

const CHANNEL_ID = 'system-reminders';

if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowBanner: true,
      shouldShowList: true,
      shouldPlaySound: true,
      shouldSetBadge: false,
    }),
  });
}

export interface ReminderSyncResult {
  ok: boolean;
  message: string;
}

export async function syncDailyReminder(params: {
  enabled: boolean;
  hour: number;
  minute: number;
}): Promise<ReminderSyncResult> {
  if (Platform.OS === 'web') {
    return {
      ok: false,
      message: 'Los recordatorios locales solo funcionan en Android/iOS.',
    };
  }

  const safeHour = Math.min(23, Math.max(0, Math.floor(params.hour)));
  const safeMinute = Math.min(59, Math.max(0, Math.floor(params.minute)));

  try {
    await Notifications.cancelAllScheduledNotificationsAsync();

    if (!params.enabled) {
      return { ok: true, message: 'Recordatorio diario desactivado.' };
    }

    const currentPerms = await Notifications.getPermissionsAsync();
    let granted = currentPerms.status === 'granted';
    if (!granted) {
      const requested = await Notifications.requestPermissionsAsync();
      granted = requested.status === 'granted';
    }

    if (!granted) {
      return {
        ok: false,
        message: 'Permiso de notificaciones denegado en el sistema.',
      };
    }

    if (Platform.OS === 'android') {
      await Notifications.setNotificationChannelAsync(CHANNEL_ID, {
        name: 'Recordatorios de The System',
        importance: Notifications.AndroidImportance.DEFAULT,
      });
    }

    await Notifications.scheduleNotificationAsync({
      content: {
        title: 'THE SYSTEM — Quest Diaria',
        body: 'Tu racha y tus misiones de hoy te esperan. ¡No rompas la cadena, Cazador!',
      },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour: safeHour,
        minute: safeMinute,
        channelId: CHANNEL_ID,
      },
    });

    const hh = String(safeHour).padStart(2, '0');
    const mm = String(safeMinute).padStart(2, '0');
    return { ok: true, message: `Recordatorio programado a las ${hh}:${mm}.` };
  } catch {
    return {
      ok: false,
      message: 'No se pudo programar el recordatorio en este dispositivo.',
    };
  }
}
