import { CapacitorConfig } from '@capacitor/cli';

const config: CapacitorConfig = {
  appId: 'com.avm.acildurum',
  appName: 'AVM Acil Durum',
  webDir: 'dist',
  server: {
    androidScheme: 'https',
    // Development için localhost
    // url: 'http://192.168.1.100:5173',
    // cleartext: true
  },
  plugins: {
    SplashScreen: {
      launchShowDuration: 2000,
      backgroundColor: '#ef4444',
      showSpinner: true,
      spinnerColor: '#ffffff'
    },
    PushNotifications: {
      presentationOptions: ['badge', 'sound', 'alert']
    },
    Geolocation: {
      permissions: {
        location: 'always'
      }
    },
    Camera: {
      permissions: {
        camera: 'required',
        photos: 'required'
      }
    },
    Device: {
      permissions: {
        device: 'required'
      }
    }
  }
};

export default config;