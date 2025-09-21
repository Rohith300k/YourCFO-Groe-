import type { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.yourcfo.app',
  appName: 'yourCFO',
  webDir: 'dist/public',
  server: {
    androidScheme: 'https',
    cleartext: false,
    // Only allow navigation to trusted domains for security
    allowNavigation: [
      'https://*.replit.dev',
      'https://*.replit.com', 
      'https://your-production-domain.com' // Replace with actual production domain
    ]
  },
  plugins: {
    CapacitorHttp: {
      enabled: true
    }
  }
};

export default config;
