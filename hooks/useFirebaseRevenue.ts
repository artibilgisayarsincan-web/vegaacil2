import { useState, useEffect } from 'react';
import { db } from '../lib/firebase-config';
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, query, orderBy, where, getDocs } from 'firebase/firestore';

export interface Revenue {
  id: string;
  storeId: string;
  storeName: string;
  period: 'daily' | 'weekly' | 'monthly';
  amount: number;
  date: Date;
  reportedBy: string;
  reportedAt: Date;
  notes?: string;
  year: number;
  month: number;
  week?: number;
  day?: number;
}

const DEMO_REVENUES: Revenue[] = [
  {
    id: '1',
    storeId: 'store1',
    storeName: 'Teknosa',
    period: 'daily',
    amount: 125000,
    date: new Date('2024-12-08'),
    reportedBy: 'Ahmet Yılmaz',
    reportedAt: new Date('2024-12-08T18:00:00'),
    notes: 'Yoğun satış günü',
    year: 2024,
    month: 12,
    day: 8
  },
  {
    id: '2',
    storeId: 'store2',
    storeName: 'LC Waikiki',
    period: 'daily',
    amount: 89000,
    date: new Date('2024-12-08'),
    reportedBy: 'Fatma Demir',
    reportedAt: new Date('2024-12-08T17:30:00'),
    year: 2024,
    month: 12,
    day: 8
  },
  {
    id: '3',
    storeId: 'store1',
    storeName: 'Teknosa',
    period: 'weekly',
    amount: 750000,
    date: new Date('2024-12-02'),
    reportedBy: 'Ahmet Yılmaz',
    reportedAt: new Date('2024-12-08T19:00:00'),
    notes: 'Haftalık hedef aşıldı',
    year: 2024,
    month: 12,
    week: 49
  },
  {
    id: '4',
    storeId: 'store3',
    storeName: 'Starbucks',
    period: 'monthly',
    amount: 2100000,
    date: new Date('2024-11-01'),
    reportedBy: 'Mehmet Kaya',
    reportedAt: new Date('2024-12-01T10:00:00'),
    notes: 'Kasım ayı cirosu',
    year: 2024,
    month: 11
  },
  {
    id: '5',
    storeId: 'store2',
    storeName: 'LC Waikiki',
    period: 'weekly',
    amount: 450000,
    date: new Date('2024-12-02'),
    reportedBy: 'Fatma Demir',
    reportedAt: new Date('2024-12-08T16:00:00'),
    year: 2024,
    month: 12,
    week: 49
  }
];

export function useFirebaseRevenue() {
  const [revenues, setRevenues] = useState<Revenue[]>([]);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Check if Firebase is configured
    if (!db) {
      // Use demo data if Firebase is not configured
      setRevenues(DEMO_REVENUES);
      setLoading(false);
      setIsConnected(false);
      return;
    }

    try {
      const revenueRef = collection(db, 'revenues');
      const q = query(revenueRef, orderBy('reportedAt', 'desc'));
      
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const revenueData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          date: doc.data().date?.toDate() || new Date(),
          reportedAt: doc.data().reportedAt?.toDate() || new Date(),
        } as Revenue));
        
        setRevenues(revenueData);
        setLoading(false);
        setIsConnected(true);
      }, (error) => {
        console.warn('Error fetching revenues:', error.message);
        // Fallback to demo data on error (don't show toast for permission denied)
        setRevenues(DEMO_REVENUES);
        setLoading(false);
        setIsConnected(false);
      });

      return () => unsubscribe();
    } catch (error) {
      console.error('Firebase connection error:', error);
      setRevenues(DEMO_REVENUES);
      setLoading(false);
      setIsConnected(false);
    }
  }, []);

  const addRevenue = async (revenueData: Omit<Revenue, 'id' | 'reportedAt'>) => {
    const newRevenue: Revenue = {
      ...revenueData,
      id: `temp_${Date.now()}`,
      reportedAt: new Date(),
    };

    if (!db || !isConnected) {
      // Add to demo data
      setRevenues(prev => [newRevenue, ...prev]);
      return;
    }

    try {
      // Filter out undefined values to prevent Firebase errors
      const cleanData = Object.fromEntries(
        Object.entries({
          ...revenueData,
          reportedAt: new Date(),
        }).filter(([_, value]) => value !== undefined)
      );

      const docRef = await addDoc(collection(db, 'revenues'), cleanData);
      
      // The onSnapshot listener will handle the state update
      console.log('Revenue added with ID: ', docRef.id);
    } catch (error) {
      console.error('Error adding revenue:', error);
      // Fallback to local state
      setRevenues(prev => [newRevenue, ...prev]);
      throw error;
    }
  };

  const updateRevenue = async (id: string, updates: Partial<Revenue>) => {
    const updatedRevenue = {
      ...updates,
      id,
    };

    if (!db || !isConnected) {
      // Update demo data
      setRevenues(prev => prev.map(revenue => 
        revenue.id === id ? { ...revenue, ...updatedRevenue } : revenue
      ));
      return;
    }

    try {
      // Filter out undefined values to prevent Firebase errors
      const cleanUpdates = Object.fromEntries(
        Object.entries(updates).filter(([_, value]) => value !== undefined)
      );

      await updateDoc(doc(db, 'revenues', id), cleanUpdates);
      // The onSnapshot listener will handle the state update
    } catch (error) {
      console.error('Error updating revenue:', error);
      // Fallback to local state
      setRevenues(prev => prev.map(revenue => 
        revenue.id === id ? { ...revenue, ...updatedRevenue } : revenue
      ));
      throw error;
    }
  };

  const deleteRevenue = async (id: string) => {
    if (!db || !isConnected) {
      // Remove from demo data
      setRevenues(prev => prev.filter(revenue => revenue.id !== id));
      return;
    }

    try {
      await deleteDoc(doc(db, 'revenues', id));
      // The onSnapshot listener will handle the state update
    } catch (error) {
      console.error('Error deleting revenue:', error);
      // Fallback to local state
      setRevenues(prev => prev.filter(revenue => revenue.id !== id));
      throw error;
    }
  };

  const getRevenuesByStore = (storeId: string) => {
    return revenues.filter(revenue => revenue.storeId === storeId);
  };

  const getRevenuesByPeriod = (period: Revenue['period']) => {
    return revenues.filter(revenue => revenue.period === period);
  };

  const getRevenuesByDateRange = (startDate: Date, endDate: Date) => {
    return revenues.filter(revenue => 
      revenue.date >= startDate && revenue.date <= endDate
    );
  };

  return {
    revenues,
    loading,
    isConnected,
    addRevenue,
    updateRevenue,
    deleteRevenue,
    getRevenuesByStore,
    getRevenuesByPeriod,
    getRevenuesByDateRange,
  };
}