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
import { getFirebaseDb, checkFirebaseConnection } from '../lib/firebase-config';
import { Announcement } from '../App';
import { toast } from 'sonner@2.0.3';

// Demo duyuru verileri
const generateDemoAnnouncements = (): Announcement[] => {
  const now = new Date();
  
  return [
    {
      id: '1',
      title: '🔥 Yangın Tatbikatı Duyurusu',
      content: 'Yarın saat 14:00\'te yangın tatbikatı yapılacaktır. Tüm personel ve müşterilerimiz alarm çaldığında belirlenen acil çıkış yollarını kullanarak toplanma alanına gitmelidir. Tatbikat yaklaşık 15 dakika sürecektir.',
      author: 'Güvenlik Müdürü',
      createdAt: new Date(now.getTime() - 2 * 60 * 60 * 1000),
      isActive: true,
      priority: 'urgent',
      readBy: []
    },
    {
      id: '2',
      title: '⚡ Elektrik Kesintisi Uyarısı',
      content: 'Bu hafta cumartesi günü saat 02:00-06:00 arası elektrik bakımı yapılacaktır. Bu süre zarfında AVM kapalı olacak, acil durum sistemleri jeneratör ile çalışacaktır.',
      author: 'Teknik Müdür',
      createdAt: new Date(now.getTime() - 6 * 60 * 60 * 1000),
      isActive: true,
      priority: 'high',
      readBy: []
    },
    {
      id: '3',
      title: '🆕 Yeni Acil Durum Prosedürleri',
      content: 'Güncellenen acil durum prosedürleri tüm personel tarafından incelenmelidir. Dokümanlara personel portalından ulaşabilirsiniz. Herhangi bir sorunuz varsa güvenlik ekibi ile iletişime geçin.',
      author: 'İnsan Kaynakları',
      createdAt: new Date(now.getTime() - 24 * 60 * 60 * 1000),
      isActive: true,
      priority: 'normal',
      readBy: []
    },
    {
      id: '4',
      title: '🎯 Güvenlik Eğitimi Programı',
      content: 'Tüm yeni personel için güvenlik eğitimi programı başlıyor. Katılım zorunludur. Eğitim tarihleri ve detaylar için departman yöneticilerinize başvurun.',
      author: 'Eğitim Koordinatörü',
      createdAt: new Date(now.getTime() - 3 * 24 * 60 * 60 * 1000),
      isActive: true,
      priority: 'normal',
      readBy: []
    },
    {
      id: '5',
      title: '📱 Mobil Uygulama Güncellemesi',
      content: 'Acil durum bildirimi uygulaması güncellendi. Yeni özellikler ve hata düzeltmeleri için lütfen uygulamayı güncelleyin. Sorun yaşayanlar IT departmanına başvurabilir.',
      author: 'IT Müdürü',
      createdAt: new Date(now.getTime() - 5 * 24 * 60 * 60 * 1000),
      isActive: true,
      priority: 'normal',
      readBy: []
    }
  ];
};

export function useFirebaseAnnouncements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const connected = checkFirebaseConnection();
    const db = getFirebaseDb();
    
    setIsConnected(connected);

    if (!connected || !db) {
      // Firebase bağlantısı yoksa demo verilerini kullan
      console.info('📢 Duyurular: Demo verileri kullanılıyor (Firebase entegrasyonu inaktif)');
      
      const storedAnnouncements = localStorage.getItem('announcements');
      if (storedAnnouncements) {
        try {
          const parsed = JSON.parse(storedAnnouncements).map((announcement: any) => ({
            ...announcement,
            createdAt: new Date(announcement.createdAt),
            readBy: announcement.readBy || []
          }));
          setAnnouncements(parsed);
        } catch (error) {
          console.error('localStorage duyuru verisi parse edilemedi:', error);
          setAnnouncements(generateDemoAnnouncements());
        }
      } else {
        setAnnouncements(generateDemoAnnouncements());
      }
      setLoading(false);
      return;
    }

    // Firebase Firestore real-time listener
    const announcementsQuery = query(
      collection(db, 'announcements'),
      orderBy('createdAt', 'desc')
    );

    const unsubscribe = onSnapshot(
      announcementsQuery,
      (snapshot) => {
        const announcementsData: Announcement[] = [];
        
        snapshot.forEach((doc) => {
          const data = doc.data();
          announcementsData.push({
            id: doc.id,
            title: data.title,
            content: data.content,
            author: data.author,
            createdAt: data.createdAt instanceof Timestamp ? data.createdAt.toDate() : new Date(data.createdAt),
            isActive: data.isActive !== false,
            priority: data.priority || 'normal',
            readBy: data.readBy || []
          });
        });
        
        setAnnouncements(announcementsData);
        setLoading(false);
      },
      (error) => {
        console.warn('Firebase duyurular real-time hatası:', error.message);
        // Don't show error toast for permission denied - it's expected without Firebase setup
        if (error.code !== 'permission-denied') {
          toast.error('Duyurular yüklenirken hata oluştu');
        }
        
        // Hata durumunda demo verilerini kullan
        setAnnouncements(generateDemoAnnouncements());
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // localStorage'ı güncel tut (demo mode için)
  useEffect(() => {
    if (!isConnected && announcements.length > 0) {
      localStorage.setItem('announcements', JSON.stringify(announcements));
    }
  }, [announcements, isConnected]);

  const addAnnouncement = async (announcementData: Omit<Announcement, 'id' | 'createdAt'>) => {
    const newAnnouncement: Announcement = {
      ...announcementData,
      id: Date.now().toString(),
      createdAt: new Date()
    };

    if (!isConnected) {
      // Demo mode - localStorage kullan
      setAnnouncements(prev => [newAnnouncement, ...prev]);
      toast.success('Duyuru başarıyla eklendi (Demo Mode)');
      return;
    }

    const db = getFirebaseDb();
    if (!db) {
      throw new Error('Firebase Firestore bağlantısı mevcut değil');
    }

    try {
      // Firestore için undefined değerleri temizle
      const cleanedData = Object.fromEntries(
        Object.entries({
          ...announcementData,
          createdAt: serverTimestamp()
        }).filter(([_, value]) => value !== undefined)
      );

      await addDoc(collection(db, 'announcements'), cleanedData);
      
      toast.success('Duyuru başarıyla eklendi');
    } catch (error) {
      console.error('Firebase duyuru ekleme hatası:', error);
      
      // Fallback - localStorage kullan
      setAnnouncements(prev => [newAnnouncement, ...prev]);
      toast.error('Sunucu hatası - duyuru yerel olarak kaydedildi');
    }
  };

  const updateAnnouncement = async (
    id: string, 
    updates: Partial<Omit<Announcement, 'id' | 'createdAt'>>
  ) => {
    if (!isConnected) {
      // Demo mode - localStorage kullan
      setAnnouncements(prev => 
        prev.map(announcement => 
          announcement.id === id 
            ? { ...announcement, ...updates }
            : announcement
        )
      );
      toast.success('Duyuru güncellendi (Demo Mode)');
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

      await updateDoc(doc(db, 'announcements', id), cleanedUpdates);
      
      toast.success('Duyuru güncellendi');
    } catch (error) {
      console.error('Firebase duyuru güncelleme hatası:', error);
      
      // Fallback - localStorage kullan
      setAnnouncements(prev => 
        prev.map(announcement => 
          announcement.id === id 
            ? { ...announcement, ...updates }
            : announcement
        )
      );
      toast.error('Sunucu hatası - değişiklik yerel olarak kaydedildi');
    }
  };

  const deleteAnnouncement = async (id: string) => {
    if (!isConnected) {
      // Demo mode - localStorage kullan
      setAnnouncements(prev => prev.filter(announcement => announcement.id !== id));
      toast.success('Duyuru silindi (Demo Mode)');
      return;
    }

    const db = getFirebaseDb();
    if (!db) {
      throw new Error('Firebase Firestore bağlantısı mevcut değil');
    }

    try {
      await deleteDoc(doc(db, 'announcements', id));
      toast.success('Duyuru silindi');
    } catch (error) {
      console.error('Firebase duyuru silme hatası:', error);
      
      // Fallback - localStorage kullan
      setAnnouncements(prev => prev.filter(announcement => announcement.id !== id));
      toast.error('Sunucu hatası - duyuru yerel olarak silindi');
    }
  };

  const getActiveAnnouncements = () => {
    return announcements.filter(announcement => announcement.isActive);
  };

  const getAnnouncementsByPriority = (priority: Announcement['priority']) => {
    return announcements.filter(announcement => announcement.priority === priority);
  };

  const getUrgentAnnouncements = () => {
    return announcements.filter(announcement => 
      announcement.isActive && announcement.priority === 'urgent'
    );
  };

  const markAsRead = async (announcementId: string, userId: string) => {
    const announcement = announcements.find(a => a.id === announcementId);
    if (!announcement || announcement.readBy.includes(userId)) {
      return; // Already read by this user
    }

    const updatedReadBy = [...announcement.readBy, userId];
    
    if (!isConnected) {
      // Demo mode - localStorage kullan
      setAnnouncements(prev => 
        prev.map(ann => 
          ann.id === announcementId 
            ? { ...ann, readBy: updatedReadBy }
            : ann
        )
      );
      return;
    }

    const db = getFirebaseDb();
    if (!db) {
      throw new Error('Firebase Firestore bağlantısı mevcut değil');
    }

    try {
      await updateDoc(doc(db, 'announcements', announcementId), {
        readBy: updatedReadBy
      });
    } catch (error) {
      console.error('Firebase duyuru okundu işaretleme hatası:', error);
      
      // Fallback - localStorage kullan
      setAnnouncements(prev => 
        prev.map(ann => 
          ann.id === announcementId 
            ? { ...ann, readBy: updatedReadBy }
            : ann
        )
      );
    }
  };

  const getUnreadAnnouncements = (userId: string) => {
    return announcements.filter(announcement => 
      announcement.isActive && !announcement.readBy.includes(userId)
    );
  };

  return {
    announcements,
    loading,
    isConnected,
    addAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    markAsRead,
    getActiveAnnouncements,
    getAnnouncementsByPriority,
    getUrgentAnnouncements,
    getUnreadAnnouncements
  };
}