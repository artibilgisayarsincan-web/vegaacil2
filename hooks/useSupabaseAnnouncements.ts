import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase-client';
import type { Announcement } from '../App';
import { toast } from 'sonner@2.0.3';

export function useSupabaseAnnouncements() {
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  // Fetch announcements
  const fetchAnnouncements = async () => {
    try {
      console.log('📢 Fetching announcements...');

      const { data, error } = await supabase
        .from('announcements')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const mapped: Announcement[] = (data || []).map((item) => ({
        id: item.id,
        title: item.title,
        content: item.content,
        author: item.author,
        priority: item.priority || 'normal',
        isActive: item.is_active,
        readBy: item.read_by || [],
        createdAt: new Date(item.created_at),
      }));

      setAnnouncements(mapped);
      setIsConnected(true);
    } catch (error) {
      console.error('❌ Failed to fetch announcements:', error);
      setIsConnected(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAnnouncements();

    const subscription = supabase
      .channel('announcements_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'announcements' }, () => {
        fetchAnnouncements();
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const addAnnouncement = async (announcement: Omit<Announcement, 'id' | 'createdAt' | 'readBy'>) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { error } = await supabase
        .from('announcements')
        .insert({
          title: announcement.title,
          content: announcement.content,
          author: announcement.author,
          author_id: user?.id,
          priority: announcement.priority || 'normal',
          is_active: announcement.isActive,
        });

      if (error) throw error;

      toast.success('Duyuru oluşturuldu');
      await fetchAnnouncements();
    } catch (error: any) {
      toast.error('Duyuru oluşturulamadı: ' + error.message);
      throw error;
    }
  };

  const updateAnnouncement = async (id: string, updates: Partial<Announcement>) => {
    try {
      const dbUpdates: any = {};
      if (updates.title) dbUpdates.title = updates.title;
      if (updates.content) dbUpdates.content = updates.content;
      if (updates.priority) dbUpdates.priority = updates.priority;
      if (updates.isActive !== undefined) dbUpdates.is_active = updates.isActive;
      if (updates.readBy) dbUpdates.read_by = updates.readBy;

      const { error } = await supabase
        .from('announcements')
        .update(dbUpdates)
        .eq('id', id);

      if (error) throw error;

      toast.success('Duyuru güncellendi');
      await fetchAnnouncements();
    } catch (error: any) {
      toast.error('Duyuru güncellenemedi: ' + error.message);
      throw error;
    }
  };

  const deleteAnnouncement = async (id: string) => {
    try {
      const { error } = await supabase
        .from('announcements')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast.success('Duyuru silindi');
      await fetchAnnouncements();
    } catch (error: any) {
      toast.error('Duyuru silinemedi: ' + error.message);
      throw error;
    }
  };

  const markAsRead = async (announcementId: string, userId: string) => {
    try {
      const announcement = announcements.find(a => a.id === announcementId);
      if (!announcement || announcement.readBy.includes(userId)) return;

      const newReadBy = [...announcement.readBy, userId];

      const { error } = await supabase
        .from('announcements')
        .update({ read_by: newReadBy })
        .eq('id', announcementId);

      if (error) throw error;

      await fetchAnnouncements();
    } catch (error: any) {
      console.error('Failed to mark as read:', error);
    }
  };

  const getUnreadAnnouncements = (userId: string): Announcement[] => {
    return announcements.filter(a => a.isActive && !a.readBy.includes(userId));
  };

  return {
    announcements,
    loading,
    isConnected,
    addAnnouncement,
    updateAnnouncement,
    deleteAnnouncement,
    markAsRead,
    getUnreadAnnouncements,
    refetch: fetchAnnouncements,
  };
}
