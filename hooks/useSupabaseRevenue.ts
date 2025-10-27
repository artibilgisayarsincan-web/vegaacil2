import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase-client';
import { toast } from 'sonner@2.0.3';

export interface Revenue {
  id: string;
  storeId: string;
  storeName: string;
  amount: number;
  period: 'daily' | 'weekly' | 'monthly';
  date: Date;
  weekNumber?: number;
  month?: number;
  year: number;
  reporter: string;
  notes?: string;
  createdAt: Date;
}

export function useSupabaseRevenue() {
  const [revenues, setRevenues] = useState<Revenue[]>([]);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  const fetchRevenues = async () => {
    try {
      const { data, error } = await supabase
        .from('revenues')
        .select('*')
        .order('date', { ascending: false });

      if (error) throw error;

      const mapped: Revenue[] = (data || []).map((item) => ({
        id: item.id,
        storeId: item.store_id,
        storeName: item.store_name,
        amount: parseFloat(item.amount),
        period: item.period,
        date: new Date(item.date),
        weekNumber: item.week_number,
        month: item.month,
        year: item.year,
        reporter: item.reporter,
        notes: item.notes,
        createdAt: new Date(item.created_at),
      }));

      setRevenues(mapped);
      setIsConnected(true);
    } catch (error) {
      console.error('Failed to fetch revenues:', error);
      setIsConnected(false);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRevenues();

    const subscription = supabase
      .channel('revenues_changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'revenues' }, () => {
        fetchRevenues();
      })
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  const addRevenue = async (revenue: Omit<Revenue, 'id' | 'createdAt'>) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();

      const { error } = await supabase
        .from('revenues')
        .insert({
          store_id: revenue.storeId,
          store_name: revenue.storeName,
          amount: revenue.amount,
          period: revenue.period,
          date: revenue.date.toISOString().split('T')[0],
          week_number: revenue.weekNumber,
          month: revenue.month,
          year: revenue.year,
          reporter: revenue.reporter,
          reporter_id: user?.id,
          notes: revenue.notes,
        });

      if (error) throw error;

      toast.success('Ciro kaydı eklendi');
      await fetchRevenues();
    } catch (error: any) {
      toast.error('Ciro eklenemedi: ' + error.message);
      throw error;
    }
  };

  const updateRevenue = async (id: string, updates: Partial<Revenue>) => {
    try {
      const dbUpdates: any = {};
      if (updates.amount !== undefined) dbUpdates.amount = updates.amount;
      if (updates.notes !== undefined) dbUpdates.notes = updates.notes;

      const { error } = await supabase
        .from('revenues')
        .update(dbUpdates)
        .eq('id', id);

      if (error) throw error;

      toast.success('Ciro güncellendi');
      await fetchRevenues();
    } catch (error: any) {
      toast.error('Ciro güncellenemedi: ' + error.message);
      throw error;
    }
  };

  const deleteRevenue = async (id: string) => {
    try {
      const { error } = await supabase
        .from('revenues')
        .delete()
        .eq('id', id);

      if (error) throw error;

      toast.success('Ciro kaydı silindi');
      await fetchRevenues();
    } catch (error: any) {
      toast.error('Ciro silinemedi: ' + error.message);
      throw error;
    }
  };

  return {
    revenues,
    loading,
    isConnected,
    addRevenue,
    updateRevenue,
    deleteRevenue,
    refetch: fetchRevenues,
  };
}
