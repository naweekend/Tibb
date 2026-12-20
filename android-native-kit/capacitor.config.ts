import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'pk.tibb.clinical',
  appName: 'Tibb',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    cleartext: false,
  },
  android: {
    allowMixedContent: false,
    captureInput: true,
    webContentsDebuggingEnabled: false,
  },
  plugins: {
    // Edge-to-edge: Capacitor injects --safe-area-inset-* CSS variables; the app pads its header and
    // bottom navigation with them (see --sat / --sab in src/index.css).
    SystemBars: {
      insetsHandling: 'css',
    },
    LocalNotifications: {
      smallIcon: 'ic_launcher',
      iconColor: '#2C194D',
    },
  },
};

export default config;
