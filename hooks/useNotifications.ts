import { useState, useEffect, useRef } from 'react';
import { toast } from 'sonner@2.0.3';
import { publicAnonKey } from '../utils/supabase/info';
import { getMessaging, getToken, onMessage } from 'firebase/messaging';
import { messaging as firebaseMessaging } from '../lib/firebase-config';

export interface NotificationConfig {
  title: string;
  body: string;
  icon?: string;
  badge?: string;
  tag?: string;
  requireInteraction?: boolean;
  silent?: boolean;
  data?: any;
}

export interface PushToken {
  userId: string;
  pushToken: string;
  platform: string;
  deviceInfo?: any;
  registeredAt: string;
  isActive: boolean;
}

export function useNotifications() {
  const [permission, setPermission] = useState<NotificationPermission>('default');
  const [isSupported, setIsSupported] = useState(false);
  const [pushToken, setPushToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [registrationId, setRegistrationId] = useState<string | null>(null);
  
  const registration = useRef<ServiceWorkerRegistration | null>(null);

  useEffect(() => {
    // Check if notifications are supported
    setIsSupported('Notification' in window && 'serviceWorker' in navigator);
    
    if ('Notification' in window) {
      setPermission(Notification.permission);
    }
    
    // Initialize service worker for push notifications
    initializeServiceWorker();
  }, []);

  const initializeServiceWorker = async () => {
    if (!('serviceWorker' in navigator)) {
      console.warn('⚠️ Service Worker not supported in this browser');
      return;
    }
    
    // Skip service worker registration in development/preview environments
    if (window.location.hostname.includes('figma') || window.location.hostname.includes('localhost')) {
      console.log('ℹ️ Service Worker registration skipped in development environment');
      return;
    }
    
    try {
      // Check if service worker is already registered
      const existingRegistration = await navigator.serviceWorker.getRegistration('/');
      
      if (existingRegistration) {
        registration.current = existingRegistration;
        console.log('✅ Service Worker already registered');
        
        // Setup Firebase messaging foreground listener if available
        setupFirebaseMessaging();
        return;
      }

      // Register the service worker from public directory
      const swRegistration = await navigator.serviceWorker.register('/notification-sw.js', {
        scope: '/',
        type: 'classic'
      });
      
      registration.current = swRegistration;
      
      // Wait for service worker to be ready
      await navigator.serviceWorker.ready;
      
      console.log('✅ Service Worker registered for notifications');
      
      // Setup Firebase messaging foreground listener
      setupFirebaseMessaging();
      
    } catch (error) {
      console.error('❌ Service Worker registration failed:', error);
      // Fallback to regular notifications without service worker
      console.log('📱 Using fallback notification mode');
    }
  };

  const setupFirebaseMessaging = () => {
    if (!firebaseMessaging) {
      console.log('ℹ️ Firebase Messaging not available, using fallback notifications');
      return;
    }

    try {
      // Handle foreground messages
      onMessage(firebaseMessaging, (payload) => {
        console.log('📱 FCM foreground message received:', payload);
        
        const title = payload.notification?.title || payload.data?.title || 'AVM Acil Durum';
        const body = payload.notification?.body || payload.data?.body || 'Yeni bildirim';
        
        // Show notification if permission granted
        if (Notification.permission === 'granted') {
          new Notification(title, {
            body,
            icon: payload.notification?.icon || '/notification-icon.png',
            badge: '/notification-badge.png',
            data: payload.data,
            tag: payload.data?.tag || 'notification',
            requireInteraction: payload.data?.priority === 'critical'
          });
        }
      });
      
      console.log('✅ Firebase Messaging foreground listener setup complete');
    } catch (error) {
      console.warn('⚠️ Failed to setup Firebase Messaging listener:', error);
    }
  };

  const requestPermission = async (): Promise<boolean> => {
    if (!isSupported) {
      toast.error('Tarayıcınız bildirim desteği sunmuyor');
      return false;
    }

    try {
      setIsLoading(true);
      const result = await Notification.requestPermission();
      setPermission(result);
      
      if (result === 'granted') {
        toast.success('Bildirim izni verildi');
        
        // Generate a simple push token (in real app this would be from FCM/VAPID)
        const token = await generatePushToken();
        await registerPushToken(token);
        
        return true;
      } else if (result === 'denied') {
        toast.error('Bildirim izni reddedildi. Tarayıcı ayarlarından değiştirebilirsiniz.');
        return false;
      } else {
        toast.warning('Bildirim izni bekleniyor');
        return false;
      }
    } catch (error) {
      console.error('❌ Notification permission error:', error);
      toast.error('Bildirim izni alınırken hata oluştu');
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  const generatePushToken = async (): Promise<string> => {
    // Try to get Firebase Cloud Messaging token first
    if (firebaseMessaging && registration.current) {
      try {
        console.log('🔑 Attempting to get FCM token...');
        
        // VAPID key from Firebase Console
        const fcmToken = await getToken(firebaseMessaging, {
          serviceWorkerRegistration: registration.current,
          vapidKey: 'BD0SEluu4vxBjj3NErL_VAafHc4tHcogZLr0X28wceuMV9JSu75OZRiwAlsAQGVH2LZrnBpeV2JqTAThE7otVmo'
        });
        
        if (fcmToken) {
          console.log('✅ FCM token obtained successfully');
          setPushToken(fcmToken);
          return fcmToken;
        } else {
          console.warn('⚠️ No FCM registration token available');
        }
      } catch (error: any) {
        console.warn('⚠️ Failed to get FCM token:', error.message);
        
        // Provide helpful error messages
        if (error.code === 'messaging/permission-blocked') {
          toast.error('Bildirim izni engellendi. Lütfen tarayıcı ayarlarından izin verin.');
        } else if (error.code === 'messaging/unsupported-browser') {
          toast.warning('Tarayıcınız Firebase Cloud Messaging desteklemiyor');
        } else if (error.message.includes('VAPID')) {
          toast.error('VAPID key hatası. Firebase Console yapılandırmasını kontrol edin.');
          console.error('❌ VAPID key error:', error);
        } else {
          console.error('❌ FCM token error:', error);
        }
      }
    }
    
    // Fallback: Generate a demo token
    console.log('📱 Using fallback token generation');
    const tokenData = {
      timestamp: Date.now(),
      random: Math.random().toString(36).substring(2),
      userAgent: navigator.userAgent.substring(0, 50),
      type: 'fallback'
    };
    
    const token = btoa(JSON.stringify(tokenData));
    setPushToken(token);
    return token;
  };

  const registerPushToken = async (token: string): Promise<boolean> => {
    try {
      const deviceInfo = {
        userAgent: navigator.userAgent,
        platform: navigator.platform,
        language: navigator.language,
        screen: {
          width: screen.width,
          height: screen.height
        }
      };

      // Try to register with backend (may fail in demo mode)
      try {
        const response = await fetch(`/functions/v1/make-server-a25d9934/notifications/register-token`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${publicAnonKey}`
          },
          body: JSON.stringify({
            pushToken: token,
            platform: 'web',
            deviceInfo
          })
        });

        if (response.ok) {
          console.log('✅ Push token registered with backend');
        } else {
          console.warn('⚠️ Backend token registration failed:', await response.text());
        }
      } catch (fetchError) {
        console.warn('⚠️ Could not reach backend for token registration:', fetchError);
      }

      // Store token locally regardless of backend response
      const regId = `reg_${Date.now()}_${Math.random().toString(36).substring(2)}`;
      setRegistrationId(regId);
      
      localStorage.setItem('push_token', token);
      localStorage.setItem('push_registration_id', regId);
      
      console.log('✅ Push token stored locally');
      return true;
      
    } catch (error) {
      console.error('❌ Push token registration error:', error);
      return false;
    }
  };

  const showNotification = async (config: NotificationConfig): Promise<boolean> => {
    if (permission !== 'granted') {
      const granted = await requestPermission();
      if (!granted) {
        // Show as toast if permission not granted
        toast(config.title, {
          description: config.body,
          duration: 5000
        });
        return false;
      }
    }

    try {
      // Show browser notification
      const notification = new Notification(config.title, {
        body: config.body,
        icon: config.icon || '/notification-icon.png',
        badge: config.badge || '/notification-badge.png',
        tag: config.tag || 'default',
        requireInteraction: config.requireInteraction || false,
        silent: config.silent || false,
        data: config.data || {},
        vibrate: config.data?.priority === 'critical' ? [300, 100, 300, 100, 300] : [200, 100, 200]
      });

      // Auto-close after 10 seconds unless requireInteraction is true
      if (!config.requireInteraction) {
        setTimeout(() => {
          try {
            notification.close();
          } catch (e) {
            // Notification may already be closed
          }
        }, 10000);
      }

      // Handle notification click
      notification.onclick = () => {
        window.focus();
        notification.close();
        
        // Navigate to relevant page if data contains navigation info
        if (config.data?.incidentId) {
          console.log('📍 Navigate to incident:', config.data.incidentId);
        }
      };

      notification.onerror = (error) => {
        console.error('❌ Notification error:', error);
      };

      console.log('✅ Notification shown:', config.title);
      return true;
      
    } catch (error: any) {
      console.error('❌ Show notification error:', error);
      
      // Fallback to toast notification
      toast(config.title, {
        description: config.body,
        duration: 5000
      });
      
      return false;
    }
  };

  const sendNotification = async (
    title: string, 
    body: string, 
    targetUsers?: string[], 
    type: string = 'general',
    priority: 'low' | 'normal' | 'high' | 'critical' = 'normal',
    data?: any
  ): Promise<boolean> => {
    try {
      const response = await fetch(`/functions/v1/make-server-a25d9934/notifications/send`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${publicAnonKey}`
        },
        body: JSON.stringify({
          title,
          body,
          targetUsers,
          type,
          priority,
          data
        })
      });

      if (response.ok) {
        const result = await response.json();
        const count = result.recipientCount || 0;
        console.log('✅ Notification sent to', count, 'users');
        
        toast.success(`Bildirim ${count} kişiye gönderildi`);
        return true;
      } else {
        const errorText = await response.text();
        console.error('❌ Failed to send notification:', errorText);
        
        // Show local notification as fallback
        await showNotification({
          title,
          body,
          requireInteraction: priority === 'critical',
          data: { type, priority, ...data }
        });
        
        toast.warning('Bildirim sadece bu cihazda gösterildi (backend bağlantısı yok)');
        return false;
      }
    } catch (error: any) {
      console.error('❌ Send notification error:', error);
      
      // Show local notification as fallback
      try {
        await showNotification({
          title,
          body,
          requireInteraction: priority === 'critical',
          data: { type, priority, ...data }
        });
        
        toast.warning('Bildirim sadece bu cihazda gösterildi (backend bağlantısı yok)');
      } catch (notifError) {
        toast.error('Bildirim gönderilirken hata oluştu');
      }
      
      return false;
    }
  };

  // Simulate receiving a push notification (for demo purposes)
  const simulateIncomingNotification = (config: NotificationConfig) => {
    if (permission === 'granted') {
      showNotification(config);
    } else {
      // Show as toast if permission not granted
      toast(config.title, {
        description: config.body,
        duration: 5000
      });
    }
  };

  const unregisterPushToken = async (): Promise<boolean> => {
    try {
      if (pushToken) {
        // In a real app, you would unregister from the server
        localStorage.removeItem('push_token');
        localStorage.removeItem('push_registration_id');
        setPushToken(null);
        setRegistrationId(null);
      }
      
      return true;
    } catch (error) {
      console.error('❌ Unregister push token error:', error);
      return false;
    }
  };

  return {
    // State
    permission,
    isSupported,
    pushToken,
    isLoading,
    registrationId,
    
    // Actions
    requestPermission,
    showNotification,
    sendNotification,
    simulateIncomingNotification,
    unregisterPushToken,
    
    // Computed
    isEnabled: permission === 'granted',
    canRequest: permission === 'default'
  };
}

export default useNotifications;