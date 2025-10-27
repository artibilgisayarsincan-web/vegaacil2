import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase-client';
import type { Incident } from '../App';
import { toast } from 'sonner@2.0.3';

export function useSupabaseIncidents() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  // Fetch incidents from database
  const fetchIncidents = async () => {
    try {
      console.log('📋 Fetching incidents...');

      const { data, error } = await supabase
        .from('incidents')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Error fetching incidents:', error);
        throw error;
      }

      console.log(`✅ Fetched ${data?.length || 0} incidents`);

      // Map database incidents to Incident type
      const mappedIncidents: Incident[] = (data || []).map((item) => ({
        id: item.id,
        type: item.type,
        description: item.description,
        location: item.location,
        reporter: item.reporter,
        status: item.status,
        priority: item.priority || 'medium',
        assignedTo: item.assigned_to,
        notes: item.notes,
        images: item.images || [],
        timestamp: new Date(item.created_at),
      }));

      setIncidents(mappedIncidents);
      setIsConnected(true);
    } catch (error) {
      console.error('❌ Failed to fetch incidents:', error);
      setIsConnected(false);
    } finally {
      setLoading(false);
    }
  };

  // Subscribe to real-time changes
  useEffect(() => {
    fetchIncidents();

    // Set up realtime subscription
    const subscription = supabase
      .channel('incidents_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'incidents',
        },
        (payload) => {
          console.log('🔄 Incident change detected:', payload.eventType);
          fetchIncidents(); // Refetch data on any change
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Add new incident
  const addIncident = async (incident: Omit<Incident, 'id' | 'timestamp' | 'status'>) => {
    try {
      console.log('➕ Adding new incident...');

      // Get current user
      const { data: { user } } = await supabase.auth.getUser();

      const { data, error } = await supabase
        .from('incidents')
        .insert({
          type: incident.type,
          description: incident.description,
          location: incident.location,
          reporter: incident.reporter,
          reporter_id: user?.id,
          priority: incident.priority || 'medium',
          assigned_to: incident.assignedTo,
          notes: incident.notes,
          images: incident.images || [],
          status: 'reported',
        })
        .select()
        .single();

      if (error) {
        console.error('❌ Error adding incident:', error);
        throw error;
      }

      console.log('✅ Incident added successfully');
      toast.success('Acil durum bildirimi oluşturuldu');

      // Optionally refetch to ensure consistency
      await fetchIncidents();

      return data;
    } catch (error: any) {
      console.error('❌ Failed to add incident:', error);
      toast.error('Bildirim oluşturulamadı: ' + error.message);
      throw error;
    }
  };

  // Update incident
  const updateIncident = async (id: string, updates: Partial<Incident>) => {
    try {
      console.log('✏️ Updating incident:', id);

      const dbUpdates: any = {};

      if (updates.status) dbUpdates.status = updates.status;
      if (updates.priority) dbUpdates.priority = updates.priority;
      if (updates.assignedTo !== undefined) dbUpdates.assigned_to = updates.assignedTo;
      if (updates.notes !== undefined) dbUpdates.notes = updates.notes;
      if (updates.images) dbUpdates.images = updates.images;

      // Set resolved_at if status is resolved
      if (updates.status === 'resolved') {
        dbUpdates.resolved_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from('incidents')
        .update(dbUpdates)
        .eq('id', id);

      if (error) {
        console.error('❌ Error updating incident:', error);
        throw error;
      }

      console.log('✅ Incident updated successfully');
      toast.success('Olay güncellendi');

      // Refetch to ensure consistency
      await fetchIncidents();
    } catch (error: any) {
      console.error('❌ Failed to update incident:', error);
      toast.error('Olay güncellenemedi: ' + error.message);
      throw error;
    }
  };

  // Delete incident (admin only)
  const deleteIncident = async (id: string) => {
    try {
      console.log('🗑️ Deleting incident:', id);

      const { error } = await supabase
        .from('incidents')
        .delete()
        .eq('id', id);

      if (error) {
        console.error('❌ Error deleting incident:', error);
        throw error;
      }

      console.log('✅ Incident deleted successfully');
      toast.success('Olay silindi');

      // Refetch to ensure consistency
      await fetchIncidents();
    } catch (error: any) {
      console.error('❌ Failed to delete incident:', error);
      toast.error('Olay silinemedi: ' + error.message);
      throw error;
    }
  };

  return {
    incidents,
    loading,
    isConnected,
    addIncident,
    updateIncident,
    deleteIncident,
    refetch: fetchIncidents,
  };
}
