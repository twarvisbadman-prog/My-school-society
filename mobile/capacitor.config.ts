import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.twarvis.studenthub',
  appName: 'Student Hub',
  webDir: 'www',
  server: {
    allowNavigation: [
      'twarvis.cc.cd',
      'www.twarvis.cc.cd'
    ]
  },
  android: {
    allowMixedContent: false
  }
};

export default config;
