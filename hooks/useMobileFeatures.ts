import { useState, useEffect } from 'react';
import { Capacitor } from '@capacitor/core';
import { PushNotifications } from '@capacitor/push-notifications';
import { Geolocation } from '@capacitor/geolocation';
import { Camera, CameraResultType, CameraSource } from '@capacitor/camera';
import { Device } from '@capacitor/device';

export const useMobileFeatures = () => {
  const [isNative, setIsNative] = useState(false);
  const [deviceInfo, setDeviceInfo] = useState<any>(null);
  const [location, setLocation] = useState<{ lat: number; lng: number } | null>(null);

  useEffect(() => {
    setIsNative(Capacitor.isNativePlatform());
    
    if (Capacitor.isNativePlatform()) {
      initializeNativeFeatures();
    }
  }, []);

  const initializeNativeFeatures = async () => {
    try {
      // Device info al
      const info = await Device.getInfo();
      setDeviceInfo(info);

      // Push notifications izni iste
      await requestPushPermissions();

      // Location izni iste
      await requestLocationPermissions();
    } catch (error) {
      console.error('Native features initialization error:', error);
    }
  };

  const requestPushPermissions = async () => {
    try {
      const permission = await PushNotifications.requestPermissions();
      
      if (permission.receive === 'granted') {
        await PushNotifications.register();
        
        PushNotifications.addListener('registration', (token) => {
          console.log('Push registration success:', token.value);
          // Token'ı Supabase'e kaydet
        });

        PushNotifications.addListener('registrationError', (error) => {
          console.error('Push registration error:', error);
        });

        PushNotifications.addListener('pushNotificationReceived', (notification) => {
          console.log('Push notification received:', notification);
        });

        PushNotifications.addListener('pushNotificationActionPerformed', (notification) => {
          console.log('Push notification action performed:', notification);
        });
      }
    } catch (error) {
      console.error('Push permissions error:', error);
    }
  };

  const requestLocationPermissions = async () => {
    try {
      const permissions = await Geolocation.requestPermissions();
      
      if (permissions.location === 'granted') {
        const position = await Geolocation.getCurrentPosition();
        setLocation({
          lat: position.coords.latitude,
          lng: position.coords.longitude
        });
      }
    } catch (error) {
      console.error('Location permissions error:', error);
    }
  };

  const getCurrentLocation = async () => {
    try {
      const position = await Geolocation.getCurrentPosition({
        enableHighAccuracy: true,
        timeout: 10000
      });
      
      const newLocation = {
        lat: position.coords.latitude,
        lng: position.coords.longitude
      };
      
      setLocation(newLocation);
      return newLocation;
    } catch (error) {
      console.error('Get location error:', error);
      throw error;
    }
  };

  const takePhoto = async () => {
    try {
      const photo = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Camera
      });

      return photo.dataUrl;
    } catch (error) {
      console.error('Camera error:', error);
      throw error;
    }
  };

  const pickFromGallery = async () => {
    try {
      const photo = await Camera.getPhoto({
        quality: 90,
        allowEditing: false,
        resultType: CameraResultType.DataUrl,
        source: CameraSource.Photos
      });

      return photo.dataUrl;
    } catch (error) {
      console.error('Gallery error:', error);
      throw error;
    }
  };

  const sendLocalNotification = async (title: string, body: string) => {
    if (!isNative) return;

    try {
      // Yerel bildirim gönderme
      console.log('Sending local notification:', { title, body });
    } catch (error) {
      console.error('Local notification error:', error);
    }
  };

  return {
    isNative,
    deviceInfo,
    location,
    getCurrentLocation,
    takePhoto,
    pickFromGallery,
    sendLocalNotification,
    refreshLocation: getCurrentLocation
  };
};