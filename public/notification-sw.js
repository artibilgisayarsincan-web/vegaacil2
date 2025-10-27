// AVM Emergency System - Notification Service Worker
// Import Firebase scripts for messaging (FCM)
try {
  importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-app-compat.js');
  importScripts('https://www.gstatic.com/firebasejs/10.7.1/firebase-messaging-compat.js');
} catch (e) {
  console.warn('Firebase scripts could not be loaded, using fallback mode:', e);
}

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyB6NK04AbIhtXlRkYt-oWhsh7Vge0Ak6_E",
  authDomain: "avm-emergency-system.firebaseapp.com",
  projectId: "avm-emergency-system",
  storageBucket: "avm-emergency-system.firebasestorage.app",
  messagingSenderId: "1058559240175",
  appId: "1:1058559240175:web:e2e726d284c80924dc781a",
  measurementId: "G-72FQEDPR8S"
};

// Initialize Firebase in the service worker
let firebaseMessaging = null;
try {
  if (typeof firebase !== 'undefined') {
    firebase.initializeApp(firebaseConfig);
    firebaseMessaging = firebase.messaging();
    console.log('✅ Firebase Messaging initialized in service worker');
  }
} catch (error) {
  console.warn('⚠️ Could not initialize Firebase Messaging:', error);
}

self.addEventListener('install', (event) => {
  console.log('✅ Notification Service Worker installed');
  self.skipWaiting();
});

self.addEventListener('activate', (event) => {
  console.log('✅ Notification Service Worker activated');
  event.waitUntil(clients.claim());
});

// Handle Firebase Cloud Messaging background messages
if (firebaseMessaging) {
  firebaseMessaging.onBackgroundMessage((payload) => {
    console.log('📱 FCM background message received:', payload);
    
    const notificationTitle = payload.notification?.title || payload.data?.title || 'AVM Acil Durum';
    const notificationOptions = {
      body: payload.notification?.body || payload.data?.body || 'Yeni bildirim',
      icon: payload.notification?.icon || '/notification-icon.png',
      badge: '/notification-badge.png',
      data: payload.data || {},
      tag: payload.data?.tag || 'notification',
      requireInteraction: payload.data?.priority === 'critical',
      actions: [
        { action: 'explore', title: 'Detay' },
        { action: 'close', title: 'Kapat' }
      ],
      vibrate: [200, 100, 200]
    };
    
    return self.registration.showNotification(notificationTitle, notificationOptions);
  });
}

// Handle push notifications (fallback for non-FCM)
self.addEventListener('push', (event) => {
  console.log('📱 Push notification received:', event);
  
  // If Firebase messaging handled it, skip
  if (firebaseMessaging && event.data) {
    console.log('Handled by Firebase Messaging');
    return;
  }
  
  let notificationData = {
    title: 'AVM Acil Durum',
    body: 'Yeni bildirim',
    icon: '/notification-icon.png',
    badge: '/notification-badge.png',
    vibrate: [200, 100, 200],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: '1'
    },
    actions: [
      {
        action: 'explore',
        title: 'Detay'
      },
      {
        action: 'close',
        title: 'Kapat'
      }
    ]
  };

  // Parse push data if available
  if (event.data) {
    try {
      const data = event.data.json();
      notificationData.title = data.title || notificationData.title;
      notificationData.body = data.body || notificationData.body;
      notificationData.data = { ...notificationData.data, ...data.data };
    } catch (e) {
      console.error('Failed to parse push data:', e);
      // Use text if JSON parsing fails
      try {
        notificationData.body = event.data.text();
      } catch (textError) {
        console.error('Failed to get text from push data:', textError);
      }
    }
  }

  event.waitUntil(
    self.registration.showNotification(notificationData.title, {
      body: notificationData.body,
      icon: notificationData.icon,
      badge: notificationData.badge,
      vibrate: notificationData.vibrate,
      data: notificationData.data,
      actions: notificationData.actions,
      requireInteraction: notificationData.data.priority === 'critical'
    })
  );
});

// Handle notification clicks
self.addEventListener('notificationclick', (event) => {
  console.log('Notification clicked:', event);
  event.notification.close();

  if (event.action === 'explore') {
    event.waitUntil(
      clients.openWindow('/')
    );
  } else if (event.action === 'close') {
    // Just close the notification
  } else {
    // Default action - open the app
    event.waitUntil(
      clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clientList) => {
        // Check if there's already a window open
        for (const client of clientList) {
          if (client.url === '/' && 'focus' in client) {
            return client.focus();
          }
        }
        // Open new window if none exists
        if (clients.openWindow) {
          return clients.openWindow('/');
        }
      })
    );
  }
});

// Handle notification close
self.addEventListener('notificationclose', (event) => {
  console.log('Notification closed:', event);
});