import { useEffect, useRef } from 'react';
import { useNotifications } from './useNotifications';
import { AuthUser } from '../App';

interface RealtimeNotificationHookProps {
  user: AuthUser | null;
  incidents: any[];
  announcements: any[];
  isConnected: boolean;
}

export function useRealtimeNotifications({ 
  user, 
  incidents, 
  announcements, 
  isConnected 
}: RealtimeNotificationHookProps) {
  const { showNotification, permission } = useNotifications();
  const lastIncidentCount = useRef(0);
  const lastAnnouncementCount = useRef(0);
  const seenIncidentIds = useRef(new Set<string>());
  const seenAnnouncementIds = useRef(new Set<string>());
  const isInitialized = useRef(false);

  // Initialize seen IDs on first load
  useEffect(() => {
    if (!isInitialized.current && incidents && incidents.length > 0) {
      try {
        incidents.forEach(incident => {
          if (incident && incident.id) {
            seenIncidentIds.current.add(incident.id);
          }
        });
        lastIncidentCount.current = incidents.length;
        isInitialized.current = true;
      } catch (error) {
        console.error('Error initializing incident IDs:', error);
      }
    }
  }, [incidents]);

  useEffect(() => {
    if (!isInitialized.current && announcements && announcements.length > 0) {
      try {
        announcements.forEach(announcement => {
          if (announcement && announcement.id) {
            seenAnnouncementIds.current.add(announcement.id);
          }
        });
        lastAnnouncementCount.current = announcements.length;
      } catch (error) {
        console.error('Error initializing announcement IDs:', error);
      }
    }
  }, [announcements]);

  // Monitor new incidents
  useEffect(() => {
    if (!user || permission !== 'granted' || !isInitialized.current || !incidents || !Array.isArray(incidents)) return;

    try {
      const newIncidents = incidents.filter(incident => 
        incident && incident.id && !seenIncidentIds.current.has(incident.id)
      );

      newIncidents.forEach(incident => {
        try {
          seenIncidentIds.current.add(incident.id);
          
          // Check if user should be notified based on department/role
          if (shouldNotifyUser(user, incident)) {
            showIncidentNotification(incident);
          }
        } catch (error) {
          console.error('Error processing new incident notification:', error);
        }
      });

      lastIncidentCount.current = incidents.length;
    } catch (error) {
      console.error('Error monitoring new incidents:', error);
    }
  }, [incidents, user, permission, isInitialized.current]);

  // Monitor new announcements
  useEffect(() => {
    if (!user || permission !== 'granted' || !isInitialized.current || !announcements || !Array.isArray(announcements)) return;

    try {
      const newAnnouncements = announcements.filter(announcement => 
        announcement && announcement.id && !seenAnnouncementIds.current.has(announcement.id) && announcement.isActive
      );

      newAnnouncements.forEach(announcement => {
        try {
          seenAnnouncementIds.current.add(announcement.id);
          showAnnouncementNotification(announcement);
        } catch (error) {
          console.error('Error processing new announcement notification:', error);
        }
      });

      lastAnnouncementCount.current = announcements.length;
    } catch (error) {
      console.error('Error monitoring new announcements:', error);
    }
  }, [announcements, user, permission, isInitialized.current]);

  const shouldNotifyUser = (currentUser: AuthUser, incident: any): boolean => {
    // Admin users get all notifications
    if (currentUser.role === 'admin') return true;

    // Store users don't get incident notifications
    if (currentUser.role === 'store') return false;

    // Check department-based notification rules
    const departmentMapping: Record<string, string[]> = {
      'health': ['Sağlık', 'Güvenlik'],
      'fire': ['Güvenlik', 'Teknik', 'İtfaiye'],
      'security': ['Güvenlik'],
      'technical': ['Teknik'],
      'cleaning': ['Temizlik'],
      'other': ['Güvenlik', 'İşletme']
    };

    const relevantDepartments = departmentMapping[incident.type] || ['Güvenlik'];
    return relevantDepartments.includes(currentUser.department);
  };

  const showIncidentNotification = (incident: any) => {
    const typeNames = {
      'health': 'Sağlık',
      'fire': 'Yangın',
      'security': 'Güvenlik',
      'technical': 'Teknik Arıza',
      'cleaning': 'Temizlik',
      'other': 'Diğer'
    };

    const priorityIcons = {
      'critical': '🚨',
      'high': '⚠️',
      'medium': '🔔',
      'low': 'ℹ️'
    };

    const urgencyIcon = priorityIcons[incident.priority] || '📝';
    
    let title = '📝 Yeni Olay Bildirimi';
    let requireInteraction = false;

    if (incident.priority === 'critical') {
      title = '🚨 KRİTİK ACİL DURUM';
      requireInteraction = true;
    } else if (incident.priority === 'high') {
      title = '⚠️ YÜKSEK ÖNCELİKLİ OLAY';
      requireInteraction = true;
    }

    const body = `${urgencyIcon} ${typeNames[incident.type] || 'Bilinmeyen'} olayı\n📍 ${incident.location}\n👤 ${incident.reporter}`;

    showNotification({
      title,
      body,
      requireInteraction,
      tag: `incident_${incident.id}`,
      data: {
        type: 'incident',
        incidentId: incident.id,
        priority: incident.priority,
        location: incident.location
      }
    });
  };

  const showAnnouncementNotification = (announcement: any) => {
    const priorityIcons = {
      'urgent': '🔴',
      'high': '🟠',
      'normal': '🔵'
    };

    const icon = priorityIcons[announcement.priority] || '📢';
    
    let title = '📢 Yeni Duyuru';
    let requireInteraction = false;

    if (announcement.priority === 'urgent') {
      title = '🔴 ACİL DUYURU';
      requireInteraction = true;
    } else if (announcement.priority === 'high') {
      title = '🟠 ÖNEMLİ DUYURU';
    }

    const body = `${icon} ${announcement.title}\n👤 ${announcement.author}`;

    showNotification({
      title,
      body,
      requireInteraction,
      tag: `announcement_${announcement.id}`,
      data: {
        type: 'announcement',
        announcementId: announcement.id,
        priority: announcement.priority
      }
    });
  };

  // Simulate escalation notification (would be triggered by backend in real app)
  const simulateEscalationNotification = (incident: any, level: number) => {
    if (!user || permission !== 'granted') return;

    const title = `🔴 ESCALATED: ${incident.type.toUpperCase()} OLAVI`;
    const body = `⬆️ Seviye ${level} Escalasyon\n📍 ${incident.location}\n⏰ ${getTimeSinceReport(incident.timestamp)} önce bildirildi`;

    showNotification({
      title,
      body,
      requireInteraction: true,
      tag: `escalation_${incident.id}_${level}`,
      data: {
        type: 'escalation',
        incidentId: incident.id,
        escalationLevel: level
      }
    });
  };

  const getTimeSinceReport = (timestamp: string): string => {
    const now = new Date();
    const reportTime = new Date(timestamp);
    const diffMinutes = Math.floor((now.getTime() - reportTime.getTime()) / (1000 * 60));
    
    if (diffMinutes < 60) {
      return `${diffMinutes} dakika`;
    } else if (diffMinutes < 1440) {
      return `${Math.floor(diffMinutes / 60)} saat`;
    } else {
      return `${Math.floor(diffMinutes / 1440)} gün`;
    }
  };

  return {
    simulateEscalationNotification,
    isNotificationsEnabled: permission === 'granted',
    seenIncidentsCount: seenIncidentIds.current.size,
    seenAnnouncementsCount: seenAnnouncementIds.current.size
  };
}

export default useRealtimeNotifications;