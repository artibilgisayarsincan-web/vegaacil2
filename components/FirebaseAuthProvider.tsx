import React, { createContext, useContext, useEffect, useState } from 'react';
import { 
  User as FirebaseUser,
  signInWithEmailAndPassword,
  signOut,
  onAuthStateChanged,
  updatePassword,
  sendPasswordResetEmail
} from 'firebase/auth';
import { 
  doc, 
  getDoc, 
  setDoc, 
  updateDoc,
  serverTimestamp 
} from 'firebase/firestore';
import { 
  getFirebaseAuth, 
  getFirebaseDb, 
  checkFirebaseConnection 
} from '../lib/firebase-config';
import { AuthUser } from '../App';
import { toast } from 'sonner@2.0.3';

interface FirebaseAuthContextType {
  user: AuthUser | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  logout: () => Promise<void>;
  updateUserPassword: (newPassword: string) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  isConnected: boolean;
}

const FirebaseAuthContext = createContext<FirebaseAuthContextType | null>(null);

export function useFirebaseAuth() {
  const context = useContext(FirebaseAuthContext);
  if (!context) {
    throw new Error('useFirebaseAuth must be used within FirebaseAuthProvider');
  }
  return context;
}

interface FirebaseAuthProviderProps {
  children: React.ReactNode;
}

export function FirebaseAuthProvider({ children }: FirebaseAuthProviderProps) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Firebase bağlantı durumunu kontrol et
    const connected = checkFirebaseConnection();
    const auth = getFirebaseAuth();
    const db = getFirebaseDb();
    
    setIsConnected(connected);
    
    if (!connected || !auth || !db) {
      console.info('🔐 Kimlik Doğrulama: Demo modunda çalışıyor (Firebase entegrasyonu inaktif)');
      setLoading(false);
      return;
    }

    // Firebase Auth state listener
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser: FirebaseUser | null) => {
      if (firebaseUser) {
        try {
          console.log('🔐 Kullanıcı kimlik doğrulaması başarılı:', firebaseUser.email);
          
          // Kullanıcı verilerini Firestore'dan al
          const userDoc = await getDoc(doc(db, 'users', firebaseUser.uid));
          
          if (userDoc.exists()) {
            const userData = userDoc.data();
            console.log('📄 Kullanıcı verisi Firestore\'dan alındı:', userData.email);
            
            setUser({
              id: firebaseUser.uid,
              email: firebaseUser.email || '',
              name: userData.name || '',
              role: userData.role || 'staff',
              permissions: userData.permissions || [],
              department: userData.department || '',
              storeName: userData.storeName,
              isActive: userData.isActive !== false,
              kvkkConsent: userData.kvkkConsent || false,
              requiresPasswordChange: userData.requiresPasswordChange || false
            });

            // Son giriş zamanını güncelle
            try {
              await updateDoc(doc(db, 'users', firebaseUser.uid), {
                lastLogin: serverTimestamp()
              });
              console.log('✅ Son giriş zamanı güncellendi');
            } catch (updateError: any) {
              console.warn('⚠️ Son giriş zamanı güncellenemedi:', updateError.message);
              // Bu hata kritik değil, kullanıcı girişine devam edebilir
            }
          } else {
            console.log('⚠️ Kullanıcı belgesi bulunamadı, yeni belge oluşturuluyor...');
            
            // Kullanıcı belgesi yoksa oluştur
            const newUserData = {
              name: firebaseUser.displayName || firebaseUser.email?.split('@')[0] || 'Kullanıcı',
              email: firebaseUser.email || '',
              role: 'staff',
              department: 'Genel',
              permissions: ['incident_report'],
              isActive: true,
              kvkkConsent: false,
              requiresPasswordChange: true,
              createdAt: serverTimestamp(),
              lastLogin: serverTimestamp()
            };

            try {
              await setDoc(doc(db, 'users', firebaseUser.uid), newUserData);
              console.log('✅ Yeni kullanıcı belgesi oluşturuldu');
            } catch (createError: any) {
              console.error('❌ Kullanıcı belgesi oluşturulamadı:', createError);
              toast.error('Kullanıcı profili oluşturulamadı. Yöneticinizle iletişime geçin.');
              throw createError;
            }
            
            setUser({
              id: firebaseUser.uid,
              email: firebaseUser.email || '',
              name: newUserData.name,
              role: newUserData.role as AuthUser['role'],
              permissions: newUserData.permissions,
              department: newUserData.department,
              isActive: newUserData.isActive,
              kvkkConsent: newUserData.kvkkConsent,
              requiresPasswordChange: newUserData.requiresPasswordChange
            });
          }
        } catch (error: any) {
          console.error('❌ Firebase kullanıcı verisi alınırken kritik hata:', error);
          console.error('Hata kodu:', error?.code);
          console.error('Hata mesajı:', error?.message);
          
          // Kullanıcıyı çıkış yaptır
          if (auth) {
            await signOut(auth);
          }
          
          // Specific error handling
          if (error?.code === 'permission-denied') {
            toast.error('Kullanıcı verilerine erişim izni yok. Firestore güvenlik kurallarını kontrol edin.');
          } else {
            toast.error('Kullanıcı bilgileri alınamadı. Lütfen tekrar giriş yapmayı deneyin.');
          }
        }
      } else {
        setUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, password: string) => {
    const auth = getFirebaseAuth();
    
    if (!isConnected || !auth) {
      throw new Error('Firebase bağlantısı mevcut değil');
    }

    try {
      await signInWithEmailAndPassword(auth, email, password);
      toast.success('Başarıyla giriş yaptınız');
    } catch (error: any) {
      console.error('Firebase giriş hatası:', error);
      console.error('Hata kodu:', error.code);
      console.error('Hata mesajı:', error.message);
      
      // Firebase hata kodlarını Türkçe mesajlara çevir
      let errorMessage = 'Giriş yapılırken bir hata oluştu';
      
      switch (error.code) {
        case 'auth/invalid-credential':
        case 'auth/invalid-login-credentials':
          errorMessage = 'E-posta veya şifre hatalı. Lütfen kontrol edip tekrar deneyin.';
          break;
        case 'auth/user-not-found':
          errorMessage = 'Bu e-posta adresi ile kayıtlı kullanıcı bulunamadı';
          break;
        case 'auth/wrong-password':
          errorMessage = 'Yanlış şifre girdiniz';
          break;
        case 'auth/invalid-email':
          errorMessage = 'Geçersiz e-posta adresi formatı';
          break;
        case 'auth/user-disabled':
          errorMessage = 'Bu hesap devre dışı bırakılmış. Yöneticiniz ile iletişime geçin.';
          break;
        case 'auth/too-many-requests':
          errorMessage = 'Çok fazla başarısız deneme. Hesap geçici olarak kilitlendi. Lütfen daha sonra tekrar deneyin.';
          break;
        case 'auth/network-request-failed':
          errorMessage = 'Ağ bağlantısı hatası. İnternet bağlantınızı kontrol edin.';
          break;
        case 'auth/operation-not-allowed':
          errorMessage = 'E-posta/şifre girişi devre dışı. Yöneticiniz ile iletişime geçin.';
          break;
        case 'auth/weak-password':
          errorMessage = 'Şifre çok zayıf. En az 6 karakter olmalıdır.';
          break;
        case 'auth/missing-password':
          errorMessage = 'Lütfen şifrenizi girin';
          break;
        case 'auth/missing-email':
          errorMessage = 'Lütfen e-posta adresinizi girin';
          break;
        default:
          errorMessage = `Giriş hatası: ${error.message || 'Bilinmeyen hata'}`;
          break;
      }
      
      toast.error(errorMessage);
      throw new Error(errorMessage);
    }
  };

  const logout = async () => {
    const auth = getFirebaseAuth();
    
    if (!isConnected || !auth) {
      setUser(null);
      return;
    }

    try {
      await signOut(auth);
      setUser(null);
      toast.success('Başarıyla çıkış yaptınız');
    } catch (error) {
      console.error('Firebase çıkış hatası:', error);
      throw new Error('Çıkış yapılırken bir hata oluştu');
    }
  };

  const updateUserPassword = async (newPassword: string) => {
    const auth = getFirebaseAuth();
    const db = getFirebaseDb();
    
    if (!isConnected || !auth || !auth.currentUser || !db) {
      throw new Error('Firebase bağlantısı mevcut değil veya kullanıcı oturum açmamış');
    }

    try {
      await updatePassword(auth.currentUser, newPassword);
      
      // Şifre değiştirme gerekliliğini kaldır
      if (user) {
        await updateDoc(doc(db, 'users', user.id), {
          requiresPasswordChange: false,
          lastPasswordChange: serverTimestamp()
        });
        
        setUser(prev => prev ? { ...prev, requiresPasswordChange: false } : null);
      }
      
      toast.success('Şifreniz başarıyla güncellendi');
    } catch (error: any) {
      console.error('Firebase şifre güncelleme hatası:', error);
      
      let errorMessage = 'Şifre güncellenirken bir hata oluştu';
      
      switch (error.code) {
        case 'auth/weak-password':
          errorMessage = 'Şifre çok zayıf. En az 6 karakter olmalıdır';
          break;
        case 'auth/requires-recent-login':
          errorMessage = 'Şifre değiştirmek için tekrar giriş yapmanız gerekiyor';
          break;
      }
      
      throw new Error(errorMessage);
    }
  };

  const resetPassword = async (email: string) => {
    const auth = getFirebaseAuth();
    
    if (!isConnected || !auth) {
      throw new Error('Firebase bağlantısı mevcut değil');
    }

    try {
      await sendPasswordResetEmail(auth, email);
      toast.success('Şifre sıfırlama e-postası gönderildi');
    } catch (error: any) {
      console.error('Firebase şifre sıfırlama hatası:', error);
      
      let errorMessage = 'Şifre sıfırlama e-postası gönderilirken hata oluştu';
      
      switch (error.code) {
        case 'auth/user-not-found':
          errorMessage = 'Bu e-posta adresi ile kayıtlı kullanıcı bulunamadı';
          break;
        case 'auth/invalid-email':
          errorMessage = 'Geçersiz e-posta adresi';
          break;
      }
      
      throw new Error(errorMessage);
    }
  };

  const value: FirebaseAuthContextType = {
    user,
    loading,
    login,
    logout,
    updateUserPassword,
    resetPassword,
    isConnected
  };

  return (
    <FirebaseAuthContext.Provider value={value}>
      {children}
    </FirebaseAuthContext.Provider>
  );
}