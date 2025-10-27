import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase-client';
import { toast } from 'sonner@2.0.3';

export interface Target {
  id: string;
  storeId: string;
  storeName: string;
  targetAmount: number;
  period: 'daily' | 'weekly' | 'monthly';
  startDate: Date;
  endDate: Date;
  createdBy: string;
  createdAt: Date;
}

export function useSupabaseTargets() {
  const [targets, setTargets] = useState<Target[]>([]);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  const fetchTargets = async () => {
    try {
      const { data, error } = await supabase
        .from('targets')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;

      const mapped: Target[] = (data || []).map((item) => ({
        id: item.id,
        storeId: item.store_id,
        storeName: item.store_name,
        targetAmount: parseFloat(item.target_amount),
        period: item.period,
        startDate: new Date(item.start_date),
        endDate: new Date(item.end_date),
        createdBy: item.created_by,
        createdAt: new Date(item.created_at),
      }));

      setTargets(mapped);
      setIsConnected(true);
    } catch (error) {
      console.error('Failed to fetch targets:', error);
      setIsConnected(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchTargets();

    const subscription = supabase
      .channel('targets_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'targets' }, () => {
        fetchTargets();
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const addTarget = async (target: Omit<Target, 'id' | 'createdAt'>) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { error } = await supabase
        .from('targets')
        .insert({
          store_id: target.storeId,
          store_name: target.storeName,
          target_amount: target.targetAmount,
          period: target.period,
          start_date: target.startDate.toISOString().split('T')[0],
          end_date: target.endDate.toISOString().split('T')[0],
          created_by: target.createdBy,
          created_by_id: user?.id,
        });

      if (error) throw error;

      toast.success('Hedef eklendi');
      await fetchTargets();
    } catch (error: any) {
      toast.error('Hedef eklenemedi: ' + error.message);
      throw error;
    }
  };

  const updateTarget = async (id: string, updates: Partial<Target>) => {
    try {
      const dbUpdates: any = {};
      if (updates.targetAmount !== undefined) dbUpdates.target_amount = updates.targetAmount;
      if (updates.startDate) dbUpdates.start_date = updates.startDate.toISOString().split('T')[0];
      if (updates.endDate) dbUpdates.end_date = updates.endDate.toISOString().split('T')[0];

      const { error } = await supabase
        .from('targets')
        .update(dbUpdates)
        .eq('id', id);

      if (error) throw error;

      toast.success('Hedef güncellendi');
      await fetchTargets();
    } catch (error: any) {
      toast.error('Hedef güncellenemedi: ' + error.message);
      throw error;
    }
  };

  const deleteTarget = async (id: string) => {
    try {
      const { error } = await supabase
        .from('targets')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast.success('Hedef silindi');
      await fetchTargets();
    } catch (error: any) {
      toast.error('Hedef silinemedi: ' + error.message);
      throw error;
    }
  };

  const getCurrentTargets = () => {
    const now = new Date();
    return targets.filter(t => t.startDate <= now && t.endDate >= now);
  };

  return {
    targets,
    loading,
    isConnected,
    addTarget,
    updateTarget,
    deleteTarget,
    getCurrentTargets,
    refetch: fetchTargets,
  };
}
