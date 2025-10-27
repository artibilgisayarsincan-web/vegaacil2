import { useState, useEffect } from 'react';
import { apiRequest, supabase, checkServerHealth } from '../lib/supabase-client';
import { projectId, publicAnonKey } from '../utils/supabase/info';
import type { Incident } from '../App';
import { toast } from 'sonner@2.0.3';

export function useIncidents() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchIncidents = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Load comprehensive demo data for full system functionality
      console.log('Loading demo incident data...');
      const demoIncidents = [
        {
          id: 'demo-1',
          type: 'health' as const,
          description: 'Yaşlı müşteri bayıldı',
          location: '2. Kat - Güney Kanadı - Café A önü',
          reporter: 'Temizlik Görevlisi - Ayşe K.',
          status: 'responding' as const,
          timestamp: new Date(Date.now() - 15 * 60 * 1000),
          priority: 'high' as const,
          assignedTo: 'Sağlık Ekibi',
          notes: 'İlk yardım uygulandı, ambulans bekleniyor.'
        },
        {
          id: 'demo-2',
          type: 'security' as const,
          description: 'Şüpheli paket terk edildi',
          location: 'Zemin Kat - Ana Giriş',
          reporter: 'Güvenlik - Mehmet A.',
          status: 'acknowledged' as const,
          timestamp: new Date(Date.now() - 45 * 60 * 1000),
          priority: 'critical' as const,
          assignedTo: 'Güvenlik Ekibi',
          notes: 'Alan boşaltılıyor, polis ekipleri bilgilendirildi.'
        },
        {
          id: 'demo-3',
          type: 'cleaning' as const,
          description: 'Tuvalet kağıdı bitti, temizlik malzemesi eksik',
          location: '1. Kat - Erkek Tuvaleti',
          reporter: 'Müşteri Hizmetleri - Zeynep T.',
          status: 'reported' as const,
          timestamp: new Date(Date.now() - 20 * 60 * 1000),
          priority: 'medium' as const
        },
        {
          id: 'demo-4',
          type: 'technical' as const,
          description: 'Klima arızası - soğutma yok',
          location: '3. Kat - Elektronik Mağazaları Bölümü',
          reporter: 'Mağaza Müdürü - Hasan Y.',
          status: 'resolved' as const,
          timestamp: new Date(Date.now() - 2 * 60 * 60 * 1000),
          priority: 'high' as const,
          assignedTo: 'Teknik Ekip',
          notes: 'Arıza giderildi, sistem normale döndü.'
        },
        {
          id: 'demo-5',
          type: 'fire' as const,
          description: 'Duman alarmı çaldı - mutfak alanında',
          location: 'B1 Kat - Food Court Mutfağı',
          reporter: 'Aşçı - Ali D.',
          status: 'resolved' as const,
          timestamp: new Date(Date.now() - 4 * 60 * 60 * 1000),
          priority: 'critical' as const,
          assignedTo: 'İtfaiye Ekibi',
          notes: 'Yanık koku tespit edildi, havalandırma sorunu giderildi.'
        }
      ];
      
      setIncidents(demoIncidents);
      console.log(`Loaded ${demoIncidents.length} demo incidents`);
      
      // Show demo mode notification only once
      const hasShownDemo = sessionStorage.getItem('avm_demo_notification');
      if (!hasShownDemo) {
        toast.info('Demo modda çalışıyor - Örnek veriler gösteriliyor');
        sessionStorage.setItem('avm_demo_notification', 'true');
      }
      
    } catch (err) {
      console.error('Error loading demo data:', err);
      setError('Demo veriler yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const addIncident = async (incidentData: Omit<Incident, 'id' | 'timestamp' | 'status'>) => {
    try {
      // Create local incident
      const newIncident: Incident = {
        ...incidentData,
        id: `local-${Date.now()}`,
        timestamp: new Date(),
        status: 'reported' as const
      };
      
      setIncidents(prev => [newIncident, ...prev]);
      
      // Store in localStorage for persistence
      const storedIncidents = JSON.parse(localStorage.getItem('avm_incidents') || '[]');
      storedIncidents.unshift(newIncident);
      localStorage.setItem('avm_incidents', JSON.stringify(storedIncidents.slice(0, 50))); // Keep last 50
      
      toast.success('Acil durum bildirimi başarıyla oluşturuldu! (Lokal)');
      return newIncident;
    } catch (err) {
      console.error('Error adding incident:', err);
      toast.error('Incident oluşturulamadı: ' + (err instanceof Error ? err.message : 'Unknown error'));
      throw err;
    }
  };

  const updateIncident = async (
    id: string, 
    updates: Partial<Incident>
  ) => {
    try {
      setIncidents(prev => prev.map(incident => 
        incident.id === id ? { ...incident, ...updates } : incident
      ));
      
      // Update in localStorage
      const storedIncidents = JSON.parse(localStorage.getItem('avm_incidents') || '[]');
      const updatedStored = storedIncidents.map((incident: Incident) => 
        incident.id === id ? { ...incident, ...updates } : incident
      );
      localStorage.setItem('avm_incidents', JSON.stringify(updatedStored));
      
      toast.success('Olay durumu güncellendi (Lokal)');
      return incidents.find(i => i.id === id);
    } catch (err) {
      console.error('Error updating incident:', err);
      toast.error('Olay güncellenemedi: ' + (err instanceof Error ? err.message : 'Unknown error'));
      throw err;
    }
  };

  const uploadIncidentPhoto = async (incidentId: string, photo: File) => {
    try {
      // Create a local blob URL for demo purposes
      const url = URL.createObjectURL(photo);
      const fileName = `incident-${incidentId}-${Date.now()}.${photo.type.split('/')[1]}`;
      
      // Store in localStorage (base64 for small files, URL for larger ones)
      if (photo.size < 100000) { // 100KB limit
        const reader = new FileReader();
        reader.onload = () => {
          const photos = JSON.parse(localStorage.getItem('avm_photos') || '{}');
          photos[fileName] = reader.result;
          localStorage.setItem('avm_photos', JSON.stringify(photos));
        };
        reader.readAsDataURL(photo);
      }
      
      toast.success('Fotoğraf başarıyla kaydedildi (Lokal)');
      return { path: fileName, url };
      
    } catch (err) {
      console.error('Error storing photo:', err);
      toast.error('Fotoğraf kaydedilemedi: ' + (err instanceof Error ? err.message : 'Unknown error'));
      throw err;
    }
  };

  useEffect(() => {
    // Load incidents with localStorage persistence
    const loadIncidents = async () => {
      // Check if we have stored incidents first
      const storedIncidents = localStorage.getItem('avm_incidents');
      if (storedIncidents) {
        try {
          const parsed = JSON.parse(storedIncidents);
          const transformedStored = parsed.map((incident: any) => ({
            ...incident,
            timestamp: new Date(incident.timestamp),
          }));
          setIncidents(transformedStored);
          console.log(`Loaded ${transformedStored.length} incidents from localStorage`);
        } catch (error) {
          console.error('Error loading stored incidents:', error);
        }
      }
      
      // Then load demo data
      await fetchIncidents();
    };
    
    loadIncidents();
  }, []);

  return {
    incidents,
    loading,
    error,
    addIncident,
    updateIncident,
    uploadIncidentPhoto,
    refetch: fetchIncidents,
  };
}