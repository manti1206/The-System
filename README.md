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

Aplicación móvil gamificada de productividad personal construida con **React Native**, **Expo** y **TypeScript**. Convierte hábitos, entrenamiento y sesiones de enfoque en misiones, XP y progresión de rangos con almacenamiento local (`AsyncStorage`) y tema oscuro.

---

## Pantallas y Módulos

| Módulo | Función principal |
| :--- | :--- |
| **Estado** | Perfil, rango actual, experiencia (XP), emblema y resumen diario. |
| **Misiones** | Seguimiento de objetivos diarios y recompensas de progreso. |
| **Entreno** | Registro y seguimiento de sesiones de entrenamiento físico. |
| **Enfoque** | Temporizador para sesiones de concentración y trabajo profundo. |
| **Tienda** | Recompensas canjeables y gestión de elementos del sistema. |
| **Calendario** | Vista histórica y planificación en modal integrado. |
| **Manual** | Guía rápida integrada con navegación directa a cada pestaña. |
| **Ajustes** | Tema, respuesta háptica y comprobación de actualizaciones de la app. |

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
| `npm test` | Ejecuta las 9 suites de pruebas unitarias (`tests/*.test.ts`) |

---

## Pruebas Unitarias

El repositorio incluye pruebas en `tests/` cubriendo biometría, calendario, manual, misiones, tienda, almacenamiento, entrenamiento, actualizador y sistema de XP.

---

## Licencia

Distribuido bajo la licencia [MIT](./LICENSE).
