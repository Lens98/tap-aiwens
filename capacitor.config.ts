import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.tapaiwens.app',
  appName: 'Tap Aiwens',
  server: {
  url: 'https://tapaiwens.com/app-login',
  cleartext: false
}
};

export default config;