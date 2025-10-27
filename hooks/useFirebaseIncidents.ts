import { useState, useEffect } from 'react';
import { 
  collection, 
  query, 
  orderBy, 
  onSnapshot, 
  addDoc, 
  updateDoc, 
  doc, 
  serverTimestamp,
  where,
  Timestamp
} from 'firebase/firestore';
import { getFirebaseDb, checkFirebaseConnection } from '../lib/firebase-config';
import { Incident } from '../App';
import { toast } from 'sonner@2.0.3';

// Demo verileri - Firebase bağlantısı olmadığında kullanılacak
const generateDemoIncidents = (): Incident[] => {
  const now = new Date();
  const yesterday = new Date(now.getTime() - 24 * 60 * 60 * 1000);
  const twoDaysAgo = new Date(now.getTime() - 2 * 24 * 60 * 60 * 1000);

  return [
    {
      id: '1',
      type: 'health',
      description: 'Müşteri merdivende düştü, ayak bileği incinmesi şüphesi',
      location: 'Zemin Kat - Ana Merdiven',
      reporter: 'Ahmet Yılmaz',
      status: 'responding',
      timestamp: new Date(now.getTime() - 30 * 60 * 1000),
      assignedTo: 'Dr. Fatma Kaya',
      priority: 'high',
      notes: 'Ambulans çağrıldı, bekleniyor.'
    },
    {
      id: '2',
      type: 'fire',
      description: 'Elektrik panosunda duman çıkışı tespit edildi',
      location: '2. Kat - Elektrik Odası',
      reporter: 'Mehmet Demir',
      status: 'acknowledged',
      timestamp: new Date(now.getTime() - 45 * 60 * 1000),
      assignedTo: 'Elektrik Ekibi',
      priority: 'critical',
      notes: 'Elektrik kesilerek alan güvenlik altına alındı.'
    },
    {
      id: '3',
      type: 'security',
      description: 'Şüpheli kişi mağaza içinde dolaşıyor',
      location: '1. Kat - Teknoloji Mağazaları',
      reporter: 'Güvenlik Kamerası',
      status: 'resolved',
      timestamp: yesterday,
      assignedTo: 'Güvenlik Ekibi',
      priority: 'medium',
      notes: 'Kişi normal müşteri çıktı, yanlış alarm.'
    },
    {
      id: '4',
      type: 'technical',
      description: 'Ana asansörde arıza, hareket etmiyor',
      location: 'Merkez Asansör - Tüm Katlar',
      reporter: 'Müşteri Şikayeti',
      status: 'reported',
      timestamp: new Date(now.getTime() - 15 * 60 * 1000),
      priority: 'high',
      notes: 'Asansör bakım ekibi aranıyor.'
    },
    {
      id: '5',
      type: 'cleaning',
      description: 'WC\'de su baskını, zemin kaygan',
      location: 'Zemin Kat - Erkek WC',
      reporter: 'Temizlik Personeli',
      status: 'responding',
      timestamp: new Date(now.getTime() - 20 * 60 * 1000),
      assignedTo: 'Temizlik Ekibi',
      priority: 'medium',
      notes: 'Alan çevrelemesi yapıldı, su tahliyesi devam ediyor.'
    }
  ];
};

export function useFirebaseIncidents() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    const connected = checkFirebaseConnection();
    const db = getFirebaseDb();
    
    setIsConnected(connected);

    if (!connected || !db) {
      // Firebase bağlantısı yoksa demo verilerini kullan
      console.info('📊 Olaylar: Demo verileri kullanılıyor (Firebase entegrasyonu inaktif)');
      
      // localStorage'dan verileri yükle veya demo verileri kullan
      const storedIncidents = localStorage.getItem('incidents');
      if (storedIncidents) {
        try {
          const parsed = JSON.parse(storedIncidents).map((incident: any) => ({
            ...incident,
            timestamp: new Date(incident.timestamp)
          }));
          setIncidents(parsed);
        } catch (error) {
          console.error('localStorage incident verisi parse edilemedi:', error);
          setIncidents(generateDemoIncidents());
        }
      } else {
        setIncidents(generateDemoIncidents());
      }
      setLoading(false);
      return;
    }

    // Firebase Firestore real-time listener
    const incidentsQuery = query(
      collection(db, 'incidents'),
      orderBy('timestamp', 'desc')
    );

    const unsubscribe = onSnapshot(
      incidentsQuery,
      (snapshot) => {
        const incidentsData: Incident[] = [];
        
        snapshot.forEach((doc) => {
          const data = doc.data();
          incidentsData.push({
            id: doc.id,
            type: data.type,
            description: data.description,
            location: data.location,
            reporter: data.reporter,
            status: data.status,
            timestamp: data.timestamp instanceof Timestamp ? data.timestamp.toDate() : new Date(data.timestamp),
            assignedTo: data.assignedTo,
            notes: data.notes,
            images: data.images || [],
            priority: data.priority || 'medium'
          });
        });
        
        setIncidents(incidentsData);
        setLoading(false);
      },
      (error) => {
        console.warn('Firebase incidents real-time hatası:', error.message);
        // Don't show error toast for permission denied - it's expected without Firebase setup
        if (error.code !== 'permission-denied') {
          toast.error('Olaylar yüklenirken hata oluştu');
        }
        
        // Hata durumunda demo verilerini kullan
        setIncidents(generateDemoIncidents());
        setLoading(false);
        setIsConnected(false);
      }
    );

    return () => unsubscribe();
  }, []);

  // localStorage'ı güncel tut (demo mode için)
  useEffect(() => {
    if (!isConnected && incidents.length > 0) {
      localStorage.setItem('incidents', JSON.stringify(incidents));
    }
  }, [incidents, isConnected]);

  const addIncident = async (incidentData: Omit<Incident, 'id' | 'timestamp' | 'status'>) => {
    const newIncident: Incident = {
      ...incidentData,
      id: Date.now().toString(),
      timestamp: new Date(),
      status: 'reported'
    };

    if (!isConnected) {
      // Demo mode - localStorage kullan
      setIncidents(prev => [newIncident, ...prev]);
      toast.success('Olay başarıyla rapor edildi (Demo Mode)');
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
          ...incidentData,
          timestamp: serverTimestamp(),
          status: 'reported',
          createdAt: serverTimestamp()
        }).filter(([_, value]) => value !== undefined)
      );

      await addDoc(collection(db, 'incidents'), cleanedData);
      
      toast.success('Olay başarıyla rapor edildi');
    } catch (error) {
      console.error('Firebase incident ekleme hatası:', error);
      
      // Fallback - localStorage kullan
      setIncidents(prev => [newIncident, ...prev]);
      toast.error('Sunucu hatası - olay yerel olarak kaydedildi');
    }
  };

  const updateIncident = async (
    id: string, 
    updates: Partial<Omit<Incident, 'id' | 'timestamp'>>
  ) => {
    if (!isConnected) {
      // Demo mode - localStorage kullan
      setIncidents(prev => 
        prev.map(incident => 
          incident.id === id 
            ? { ...incident, ...updates }
            : incident
        )
      );
      toast.success('Olay durumu güncellendi (Demo Mode)');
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

      await updateDoc(doc(db, 'incidents', id), cleanedUpdates);
      
      toast.success('Olay durumu güncellendi');
    } catch (error) {
      console.error('Firebase incident güncelleme hatası:', error);
      
      // Fallback - localStorage kullan
      setIncidents(prev => 
        prev.map(incident => 
          incident.id === id 
            ? { ...incident, ...updates }
            : incident
        )
      );
      toast.error('Sunucu hatası - değişiklik yerel olarak kaydedildi');
    }
  };

  const getIncidentsByStatus = (status: Incident['status']) => {
    return incidents.filter(incident => incident.status === status);
  };

  const getIncidentsByType = (type: Incident['type']) => {
    return incidents.filter(incident => incident.type === type);
  };

  const getIncidentsByDateRange = (startDate: Date, endDate: Date) => {
    return incidents.filter(incident => 
      incident.timestamp >= startDate && incident.timestamp <= endDate
    );
  };

  return {
    incidents,
    loading,
    isConnected,
    addIncident,
    updateIncident,
    getIncidentsByStatus,
    getIncidentsByType,
    getIncidentsByDateRange
  };
}