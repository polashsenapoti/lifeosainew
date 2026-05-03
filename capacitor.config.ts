import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.lifeosai.app',
  appName: 'LifeOS AI',
  webDir: 'dist',
  server: {
    androidScheme: 'https'
  },
  plugins: {
    AdMob: {
      androidAppId: 'ca-app-pub-4450534993020415~1052462480'
    }
  }
};

export default config;
