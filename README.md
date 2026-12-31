# The System

<p>
  <a href="https://github.com/manti1206/The-System/actions/workflows/build-apk.yml">
    <img src="https://github.com/manti1206/The-System/actions/workflows/build-apk.yml/badge.svg" alt="Build APK" />
  </a>
  <img src="https://img.shields.io/badge/React_Native-0.88-61DAFB?style=flat-square&logo=react&logoColor=black" alt="React Native" />
  <img src="https://img.shields.io/badge/Expo-SDK_58-000020?style=flat-square&logo=expo&logoColor=white" alt="Expo" />
  <img src="https://img.shields.io/badge/TypeScript-6.0-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-f59e0b?style=flat-square" alt="License MIT" />
  </a>
</p>

Aplicación móvil offline-first gamificada de entrenamiento, hábitos y productividad personal construida con **React Native**, **Expo** y **TypeScript estricto**. Convierte rutinas reales, nutrición y sesiones de enfoque en misiones, XP, logros y progresión de rangos (`E → S`) con almacenamiento local (`AsyncStorage`), 5 temas dinámicos y cero servidores/IA.

---

## Pantallas y Módulos (v0.2.0)

| Módulo | Función principal |
| :--- | :--- |
| **Estado** | Perfil, insignia hexagonal de rango (`E → S`), 4 KPIs, radar SVG de 5 ejes, gráficos (`1M/3M/6M/Todo`), 12 logros desbloqueables y modales de celebración. |
| **Misiones** | HUD *Info de la Quest*, tira semanal `Lun–Dom`, cuenta regresiva a medianoche, **Regenerar Quest**, **Descansar hoy**, hábitos, *Deshacer* y penalización opcional. |
| **Entreno Pro** | 4 pestañas (*Sesión*, *Programas E→S*, *Biblioteca* y *Biometría*): mapa anatómico SVG, posturas vectoriales, alertas por lesiones, `e1RM`, *stall check*, **Macros (P/C/G)** y **Escala IMC**. |
| **Enfoque** | Temporizador Pomodoro (`15/25/45/60` min) con recompensas en `INT/PER`, monedas y progreso de *Boss Gate*. |
| **Tienda y Gates** | Buffs pasivos equipables, consumibles y *Boss Gates* obligatorios para ascender de rango `E → S`. |
| **Despertar (90 días)** | Evaluación guiada inicial (repetible desde Ajustes) con protección articular, calorías/macros y proyección de potencial y rango a 90 días. |
| **Calendario** | Historial mensual para consultar, editar, mover entre fechas o borrar registros anteriores. |
| **Manual** | Guía interactiva visual con avatares SVG, demos en vivo, preguntas frecuentes y glosario. |
| **Ajustes** | 5 temas dinámicos, agenda de días de entreno, lesiones, **recordatorio diario offline**, respaldos JSON y actualizador vía GitHub Releases. |

---

## Descargar el APK (Android)

El proyecto compila automáticamente el APK mediante **GitHub Actions** (`.github/workflows/build-apk.yml`):

1. Ve a [Releases](https://github.com/manti1206/The-System/releases) para descargar la última versión del `.apk`.
2. También puedes consultar el estado de las compilaciones en [Actions](https://github.com/manti1206/The-System/actions).
3. Instala el archivo en tu dispositivo Android (habilitando *"Instalar apps de orígenes desconocidos"* la primera vez).

---

## Desarrollo Local

```bash
git clone https://github.com/manti1206/The-System.git
cd The-System
npm install
npm start
```

Scripts disponibles:

| Comando | Descripción |
| :--- | :--- |
| `npm start` | Inicia Expo para probar en móvil o emulador |
| `npm run android` | Ejecuta la app en Android |
| `npm run ios` | Ejecuta la app en iOS |
| `npm run web` | Ejecuta la versión web |
| `npm run typecheck` | Verificación estricta de tipos con TypeScript |
| `npm test` | Ejecuta todas las suites de pruebas unitarias (`tests/*.test.ts`) |

---

## Firma fija del APK en GitHub Actions (Keystore)

Por defecto el workflow compila con la firma estándar de `expo prebuild`. Para asegurar actualizaciones `.apk` siempre firmadas con la **misma clave privada** (y poder instalar encima sin desinstalar ni perder datos), puedes añadir estos 4 secretos opcionales en **Settings → Secrets and variables → Actions**:

| Secret | Valor |
| :--- | :--- |
| `ANDROID_KEYSTORE_BASE64` | Contenido del `.keystore` codificado en Base64 |
| `ANDROID_KEYSTORE_PASSWORD` | Contraseña del keystore |
| `ANDROID_KEY_ALIAS` | Alias de la clave |
| `ANDROID_KEY_PASSWORD` | Contraseña de la clave |

Comando para generar el keystore localmente:

```bash
keytool -genkeypair -v -storetype PKCS12 -keystore release.keystore -alias thesystem -keyalg RSA -keysize 2048 -validity 10000
```

---

## Pruebas Unitarias

El repositorio incluye pruebas puras en `tests/` (`node --test`) cubriendo logros, analítica, biometría, calendario, celebraciones, manual, misiones, onboarding, tienda, almacenamiento, entrenamiento, actualizador y sistema de XP.

---

## Licencia

Distribuido bajo la licencia [MIT](./LICENSE).
