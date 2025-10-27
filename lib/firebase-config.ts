import { initializeApp, FirebaseApp } from "firebase/app";
import { getAuth, Auth } from "firebase/auth";
import { getFirestore, Firestore } from "firebase/firestore";
import { getStorage, FirebaseStorage } from "firebase/storage";
import { getFunctions, Functions } from "firebase/functions";
import { getMessaging, Messaging, isSupported as isMessagingSupported } from "firebase/messaging";

// Browser ortamında environment variables erişimi
const getEnvVar = (name: string): string => {
  // Vite/modern bundler environment
  if (typeof import.meta !== "undefined" && import.meta.env) {
    return import.meta.env[name] || "";
  }

  // Traditional process.env fallback (Node.js ortamı için)
  if (typeof process !== "undefined" && process.env) {
    return process.env[name] || "";
  }

  // Browser window object fallback
  if (typeof window !== "undefined" && (window as any).env) {
    return (window as any).env[name] || "";
  }

  return "";
};

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyB6NK04AbIhtXlRkYt-oWhsh7Vge0Ak6_E",
  authDomain: "avm-emergency-system.firebaseapp.com",
  projectId: "avm-emergency-system",
  storageBucket: "avm-emergency-system.firebasestorage.app",
  messagingSenderId: "1058559240175",
  appId: "1:1058559240175:web:e2e726d284c80924dc781a",
  measurementId: "G-72FQEDPR8S",
};

// Firebase config kontrol
const hasRequiredConfig = !!(
  firebaseConfig.apiKey &&
  firebaseConfig.authDomain &&
  firebaseConfig.projectId
);

// Debug mesajı sadece development modda göster
if (!hasRequiredConfig && typeof window !== 'undefined') {
  console.info(
    "📋 AVM Emergency System: Firebase yapılandırması bulunamadı, demo modunda çalışıyor.",
    "\n🔧 Firebase entegrasyonu için firebase-setup.md dosyasını inceleyin."
  );
} else if (hasRequiredConfig) {
  console.info("🔥 Firebase yapılandırması bulundu - gerçek veri kullanılacak");
}

// Initialize Firebase
let app: FirebaseApp | null = null;
let auth: Auth | null = null;
let db: Firestore | null = null;
let storage: FirebaseStorage | null = null;
let functions: Functions | null = null;
let messaging: Messaging | null = null;

// Sadece gerekli config varsa Firebase'i initialize et
if (hasRequiredConfig) {
  try {
    app = initializeApp(firebaseConfig);
    auth = getAuth(app);
    db = getFirestore(app);
    storage = getStorage(app);
    functions = getFunctions(app);
    
    // Initialize messaging only in browsers that support it
    if (typeof window !== 'undefined') {
      isMessagingSupported().then(supported => {
        if (supported && app) {
          try {
            messaging = getMessaging(app);
            console.info("✅ Firebase Cloud Messaging başarıyla başlatıldı");
          } catch (msgError) {
            console.warn("⚠️ Firebase Cloud Messaging başlatılamadı:", msgError);
            messaging = null;
          }
        } else {
          console.info("ℹ️ Firebase Cloud Messaging bu tarayıcıda desteklenmiyor");
        }
      }).catch(err => {
        console.warn("⚠️ Messaging support check failed:", err);
      });
    }
    
    console.info("✅ Firebase servisleri başarıyla başlatıldı");
  } catch (error) {
    console.error("❌ Firebase initialization error:", error);
    // Hata durumunda null değerleri koru
    app = null;
    auth = null;
    db = null;
    storage = null;
    functions = null;
    messaging = null;
  }
}

// Firebase hizmetlerini dışa aktar (null olabilir)
export { auth, db, storage, functions, messaging };
export default app;

// Firebase bağlantı durumu kontrolü
export const checkFirebaseConnection = (): boolean => {
  try {
    return hasRequiredConfig && app !== null;
  } catch {
    return false;
  }
};

// Güvenli Firebase servis erişimi
export const getFirebaseAuth = (): Auth | null => auth;
export const getFirebaseDb = (): Firestore | null => db;
export const getFirebaseStorage = (): FirebaseStorage | null => storage;
export const getFirebaseFunctions = (): Functions | null => functions;
export const getFirebaseMessaging = (): Messaging | null => messaging;