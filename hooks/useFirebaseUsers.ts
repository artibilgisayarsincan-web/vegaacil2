import { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  deleteDoc,
  doc, 
  serverTimestamp,
  Timestamp,
  where
} from 'firebase/firestore';
import { createUserWithEmailAndPassword, deleteUser as deleteAuthUser } from 'firebase/auth';
import { 
  getFirebaseDb, 
  getFirebaseAuth, 
  checkFirebaseConnection 
} from '../lib/firebase-config';
import { UserData } from '../App';
import { toast } from 'sonner@2.0.3';

// Demo kullanıcı verileri
const generateDemoUsers = (): UserData[] => {
  const now = new Date();
  
  return [
    {
      id: '1',
      name: 'Admin Kullanıcı',
      email: 'admin@avm.com',
      role: 'admin',
      department: 'Yönetim',
      permissions: ['admin_access', 'user_management', 'incident_management', 'reports_access'],
      isActive: true,
      createdAt: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000),
      lastLogin: new Date(now.getTime() - 2 * 60 * 60 * 1000),
      phone: '+90 555 123 45 67',
      kvkkConsent: true,
      kvkkConsentDate: new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000)
    },
    {
      id: '2',
      name: 'Ahmet Yılmaz',
      email: 'ahmet.yilmaz@avm.com',
      role: 'security',
      department: 'Güvenlik',
      permissions: ['incident_report', 'incident_view', 'security_access'],
      isActive: true,
      createdAt: new Date(now.getTime() - 25 * 24 * 60 * 60 * 1000),
      lastLogin: new Date(now.getTime() - 1 * 60 * 60 * 1000),
      phone: '+90 555 234 56 78',
      kvkkConsent: true,
      kvkkConsentDate: new Date(now.getTime() - 25 * 24 * 60 * 60 * 1000)
    },
    {
      id: '3',
      name: 'Dr. Fatma Kaya',
      email: 'fatma.kaya@avm.com',
      role: 'health',
      department: 'Sağlık',
      permissions: ['incident_report', 'incident_view', 'health_access'],
      isActive: true,
      createdAt: new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000),
      lastLogin: new Date(now.getTime() - 3 * 60 * 60 * 1000),
      phone: '+90 555 345 67 89',
      kvkkConsent: true,
      kvkkConsentDate: new Date(now.getTime() - 20 * 24 * 60 * 60 * 1000)
    },
    {
      id: '4',
      name: 'Mehmet Demir',
      email: 'mehmet.demir@avm.com',
      role: 'technical',
      department: 'Teknik',
      permissions: ['incident_report', 'incident_view', 'technical_access'],
      isActive: true,
      createdAt: new Date(now.getTime() - 18 * 24 * 60 * 60 * 1000),
      lastLogin: new Date(now.getTime() - 4 * 60 * 60 * 1000),
      phone: '+90 555 456 78 90',
      kvkkConsent: true,
      kvkkConsentDate: new Date(now.getTime() - 18 * 24 * 60 * 60 * 1000)
    },
    {
      id: '5',
      name: 'Zeynep Özkan',
      email: 'zeynep.ozkan@avm.com',
      role: 'manager',
      department: 'İşletme',
      permissions: ['incident_report', 'incident_view', 'incident_management', 'reports_access'],
      isActive: true,
      createdAt: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000),
      lastLogin: new Date(now.getTime() - 5 * 60 * 60 * 1000),
      phone: '+90 555 567 89 01',
      kvkkConsent: true,
      kvkkConsentDate: new Date(now.getTime() - 15 * 24 * 60 * 60 * 1000)
    },
    {
      id: '6',
      name: 'Ali Şahin',
      email: 'ali.sahin@avm.com',
      role: 'staff',
      department: 'Temizlik',
      permissions: ['incident_report'],
      isActive: true,
      createdAt: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000),
      lastLogin: new Date(now.getTime() - 6 * 60 * 60 * 1000),
      phone: '+90 555 678 90 12',
      kvkkConsent: true,
      kvkkConsentDate: new Date(now.getTime() - 10 * 24 * 60 * 60 * 1000)
    }
  ];
};

export function useFirebaseUsers() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const connected = checkFirebaseConnection();
    const db = getFirebaseDb();
    
    setIsConnected(connected);

    if (!connected || !db) {
      // Firebase bağlantısı yoksa demo verilerini kullan
      console.info('👥 Kullanıcılar: Demo verileri kullanılıyor (Firebase entegrasyonu inaktif)');
      
      const storedUsers = localStorage.getItem('users');
      if (storedUsers) {
        try {
          const parsed = JSON.parse(storedUsers).map((user: any) => ({
            ...user,
            createdAt: new Date(user.createdAt),
            lastLogin: user.lastLogin ? new Date(user.lastLogin) : undefined,
            kvkkConsentDate: user.kvkkConsentDate ? new Date(user.kvkkConsentDate) : undefined
          }));
          setUsers(parsed);
        } catch (error) {
          console.error('localStorage kullanıcı verisi parse edilemedi:', error);
          setUsers(generateDemoUsers());
        }
      } else {
        setUsers(generateDemoUsers());
      }
      setLoading(false);
      return;
    }

    // Firebase Firestore real-time listener
    const usersQuery = query(
      collection(db, 'users'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      usersQuery,
      (snapshot) => {
        const usersData: UserData[] = [];
        
        snapshot.forEach((doc) => {
          const data = doc.data();
          usersData.push({
            id: doc.id,
            name: data.name,
            email: data.email,
            role: data.role,
            department: data.department,
            permissions: data.permissions || [],
            isActive: data.isActive !== false,
            createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(data.createdAt),
            lastLogin: data.lastLogin instanceof Timestamp ? data.lastLogin.toDate() : (data.lastLogin ? new Date(data.lastLogin) : undefined),
            phone: data.phone,
            avatar: data.avatar,
            kvkkConsent: data.kvkkConsent || false,
            kvkkConsentDate: data.kvkkConsentDate instanceof Timestamp ? data.kvkkConsentDate.toDate() : (data.kvkkConsentDate ? new Date(data.kvkkConsentDate) : undefined),
            temporaryPassword: data.temporaryPassword,
            requiresPasswordChange: data.requiresPasswordChange || false
          });
        });
        
        setUsers(usersData);
        setLoading(false);
      },
      (error) => {
        console.warn('Firebase kullanıcılar real-time hatası:', error.message);
        // Don't show error toast for permission denied - it's expected without Firebase setup
        if (error.code !== 'permission-denied') {
          toast.error('Kullanıcılar yüklenirken hata oluştu');
        }
        
        // Hata durumunda demo verilerini kullan
        setUsers(generateDemoUsers());
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // localStorage'ı güncel tut (demo mode için)
  useEffect(() => {
    if (!isConnected && users.length > 0) {
      localStorage.setItem('users', JSON.stringify(users));
    }
  }, [users, isConnected]);

  const addUser = async (userData: Omit<UserData, 'id' | 'createdAt' | 'lastLogin'>) => {
    const newUser: UserData = {
      ...userData,
      id: Date.now().toString(),
      createdAt: new Date(),
      temporaryPassword: userData.temporaryPassword || 'temp123456',
      requiresPasswordChange: true
    };

    if (!isConnected) {
      // Demo mode - localStorage kullan
      setUsers(prev => [newUser, ...prev]);
      toast.success('Kullanıcı başarıyla eklendi (Demo Mode)');
      return;
    }

    const auth = getFirebaseAuth();
    const db = getFirebaseDb();
    
    if (!auth || !db) {
      // Firebase servisleri mevcut değil - demo mode'a geç
      console.warn('Firebase servisleri mevcut değil, demo mode kullanılıyor');
      setUsers(prev => [newUser, ...prev]);
      toast.success('Kullanıcı başarıyla eklendi (Demo Mode - Firebase bağlantısı yok)');
      return;
    }

    try {
      // Network bağlantısını test et
      if (!navigator.onLine) {
        throw new Error('İnternet bağlantısı yok');
      }

      // Firebase Authentication'da kullanıcı oluştur
      const userCredential = await createUserWithEmailAndPassword(
        auth, 
        userData.email, 
        userData.temporaryPassword || 'temp123456'
      );

      // Firestore'da kullanıcı belgesini oluştur - undefined değerleri temizle
      const cleanedUserData = Object.fromEntries(
        Object.entries({
          ...userData,
          createdAt: serverTimestamp(),
          temporaryPassword: userData.temporaryPassword || 'temp123456',
          requiresPasswordChange: true
        }).filter(([_, value]) => value !== undefined)
      );

      await addDoc(collection(db, 'users'), cleanedUserData);
      
      toast.success('Kullanıcı başarıyla eklendi');
    } catch (error: any) {
      console.error('Firebase kullanıcı ekleme hatası:', error);
      
      let errorMessage = 'Kullanıcı eklenirken hata oluştu';
      let shouldFallback = true;
      
      switch (error.code) {
        case 'auth/email-already-in-use':
          errorMessage = 'Bu e-posta adresi zaten kullanımda';
          shouldFallback = false; // Bu durumda fallback yapma
          break;
        case 'auth/invalid-email':
          errorMessage = 'Geçersiz e-posta adresi';
          shouldFallback = false;
          break;
        case 'auth/weak-password':
          errorMessage = 'Şifre çok zayıf (en az 6 karakter gerekli)';
          shouldFallback = false;
          break;
        case 'auth/network-request-failed':
          errorMessage = 'Ağ bağlantısı hatası - Firebase sunucularına erişilemiyor';
          break;
        case 'auth/too-many-requests':
          errorMessage = 'Çok fazla istek gönderildi, lütfen daha sonra tekrar deneyin';
          break;
        default:
          if (error.message && error.message.includes('network')) {
            errorMessage = 'Ağ bağlantısı sorunu';
          }
          break;
      }
      
      if (shouldFallback) {
        // Fallback - localStorage kullan
        setUsers(prev => [newUser, ...prev]);
        toast.success(`${errorMessage} - Kullanıcı yerel olarak kaydedildi (Demo Mode)`);
      } else {
        toast.error(errorMessage);
        throw new Error(errorMessage);
      }
    }
  };

  const updateUser = async (id: string, updates: Partial<UserData>) => {
    if (!isConnected) {
      // Demo mode - localStorage kullan
      setUsers(prev => 
        prev.map(user => 
          user.id === id 
            ? { ...user, ...updates }
            : user
        )
      );
      toast.success('Kullanıcı güncellendi (Demo Mode)');
      return;
    }

    const db = getFirebaseDb();
    if (!db) {
      throw new Error('Firebase Firestore bağlantısı mevcut değil');
    }

    try {
      // Firestore için undefined değerleri temizle
      const cleanedUpdates = Object.fromEntries(
        Object.entries({
          ...updates,
          updatedAt: serverTimestamp()
        }).filter(([_, value]) => value !== undefined)
      );

      await updateDoc(doc(db, 'users', id), cleanedUpdates);
      
      toast.success('Kullanıcı bilgileri güncellendi');
    } catch (error) {
      console.error('Firebase kullanıcı güncelleme hatası:', error);
      
      // Fallback - localStorage kullan
      setUsers(prev => 
        prev.map(user => 
          user.id === id 
            ? { ...user, ...updates }
            : user
        )
      );
      toast.error('Sunucu hatası - değişiklik yerel olarak kaydedildi');
    }
  };

  const deleteUser = async (id: string) => {
    if (!isConnected) {
      // Demo mode - localStorage kullan
      setUsers(prev => prev.filter(user => user.id !== id));
      toast.success('Kullanıcı silindi (Demo Mode)');
      return;
    }

    const db = getFirebaseDb();
    if (!db) {
      throw new Error('Firebase Firestore bağlantısı mevcut değil');
    }

    try {
      // Firestore'dan kullanıcı belgesini sil
      await deleteDoc(doc(db, 'users', id));
      
      // Not: Firebase Auth kullanıcısını silmek için admin SDK gerekli
      // Bu işlem frontend'de yapılamaz, backend/cloud function gerekli
      
      toast.success('Kullanıcı silindi');
    } catch (error) {
      console.error('Firebase kullanıcı silme hatası:', error);
      
      // Fallback - localStorage kullan
      setUsers(prev => prev.filter(user => user.id !== id));
      toast.error('Sunucu hatası - kullanıcı yerel olarak silindi');
    }
  };

  const getUsersByRole = (role: UserData['role']) => {
    return users.filter(user => user.role === role);
  };

  const getUsersByDepartment = (department: string) => {
    return users.filter(user => user.department === department);
  };

  const getActiveUsers = () => {
    return users.filter(user => user.isActive);
  };

  return {
    users,
    loading,
    isConnected,
    addUser,
    updateUser,
    deleteUser,
    getUsersByRole,
    getUsersByDepartment,
    getActiveUsers
  };
}