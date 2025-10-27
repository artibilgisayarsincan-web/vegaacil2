import { useState, useEffect } from 'react';
import { db } from '../lib/firebase-config';
import { collection, addDoc, updateDoc, deleteDoc, doc, onSnapshot, query, orderBy, where } from 'firebase/firestore';

export interface RevenueTarget {
  id: string;
  storeId: string;
  storeName: string;
  period: 'daily' | 'weekly' | 'monthly' | 'yearly';
  targetAmount: number;
  year: number;
  month?: number;
  week?: number;
  createdBy: string;
  createdAt: Date;
  isActive: boolean;
  notes?: string;
}

const DEMO_TARGETS: RevenueTarget[] = [
  {
    id: '1',
    storeId: 'store1',
    storeName: 'Teknosa',
    period: 'monthly',
    targetAmount: 2500000,
    year: 2024,
    month: 12,
    createdBy: 'Yönetim',
    createdAt: new Date('2024-12-01'),
    isActive: true,
    notes: 'Yılsonu hedefi artırıldı'
  },
  {
    id: '2',
    storeId: 'store2',
    storeName: 'LC Waikiki',
    period: 'monthly',
    targetAmount: 1800000,
    year: 2024,
    month: 12,
    createdBy: 'Yönetim',
    createdAt: new Date('2024-12-01'),
    isActive: true
  },
  {
    id: '3',
    storeId: 'store1',
    storeName: 'Teknosa',
    period: 'daily',
    targetAmount: 100000,
    year: 2024,
    month: 12,
    createdBy: 'Yönetim',
    createdAt: new Date('2024-12-01'),
    isActive: true
  },
  {
    id: '4',
    storeId: 'store3',
    storeName: 'Starbucks',
    period: 'weekly',
    targetAmount: 350000,
    year: 2024,
    month: 12,
    createdBy: 'Yönetim',
    createdAt: new Date('2024-12-01'),
    isActive: true,
    notes: 'Haftalık hedef revizyonu'
  }
];

export function useFirebaseTargets() {
  const [targets, setTargets] = useState<RevenueTarget[]>([]);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  useEffect(() => {
    // Check if Firebase is configured
    if (!db) {
      // Use demo data if Firebase is not configured
      setTargets(DEMO_TARGETS);
      setLoading(false);
      setIsConnected(false);
      return;
    }

    try {
      const targetsRef = collection(db, 'revenue_targets');
      const q = query(targetsRef, orderBy('createdAt', 'desc'));
      
      const unsubscribe = onSnapshot(q, (snapshot) => {
        const targetsData = snapshot.docs.map(doc => ({
          id: doc.id,
          ...doc.data(),
          createdAt: doc.data().createdAt?.toDate() || new Date(),
        } as RevenueTarget));
        
        setTargets(targetsData);
        setLoading(false);
        setIsConnected(true);
      }, (error) => {
        console.warn('Error fetching targets:', error.message);
        // Fallback to demo data on error (don't show toast for permission denied)
        setTargets(DEMO_TARGETS);
        setLoading(false);
        setIsConnected(false);
      });

      return () => unsubscribe();
    } catch (error) {
      console.error('Firebase connection error:', error);
      setTargets(DEMO_TARGETS);
      setLoading(false);
      setIsConnected(false);
    }
  }, []);

  const addTarget = async (targetData: Omit<RevenueTarget, 'id' | 'createdAt'>) => {
    const newTarget: RevenueTarget = {
      ...targetData,
      id: `temp_${Date.now()}`,
      createdAt: new Date(),
    };

    if (!db || !isConnected) {
      // Add to demo data
      setTargets(prev => [newTarget, ...prev]);
      return;
    }

    try {
      // Filter out undefined values to prevent Firebase errors
      const cleanData = Object.fromEntries(
        Object.entries({
          ...targetData,
          createdAt: new Date(),
        }).filter(([_, value]) => value !== undefined)
      );

      const docRef = await addDoc(collection(db, 'revenue_targets'), cleanData);
      
      console.log('Target added with ID: ', docRef.id);
    } catch (error) {
      console.error('Error adding target:', error);
      // Fallback to local state
      setTargets(prev => [newTarget, ...prev]);
      throw error;
    }
  };

  const updateTarget = async (id: string, updates: Partial<RevenueTarget>) => {
    if (!db || !isConnected) {
      // Update demo data
      setTargets(prev => prev.map(target => 
        target.id === id ? { ...target, ...updates } : target
      ));
      return;
    }

    try {
      // Filter out undefined values to prevent Firebase errors
      const cleanUpdates = Object.fromEntries(
        Object.entries(updates).filter(([_, value]) => value !== undefined)
      );

      await updateDoc(doc(db, 'revenue_targets', id), cleanUpdates);
    } catch (error) {
      console.error('Error updating target:', error);
      // Fallback to local state
      setTargets(prev => prev.map(target => 
        target.id === id ? { ...target, ...updates } : target
      ));
      throw error;
    }
  };

  const deleteTarget = async (id: string) => {
    if (!db || !isConnected) {
      // Remove from demo data
      setTargets(prev => prev.filter(target => target.id !== id));
      return;
    }

    try {
      await deleteDoc(doc(db, 'revenue_targets', id));
    } catch (error) {
      console.error('Error deleting target:', error);
      // Fallback to local state
      setTargets(prev => prev.filter(target => target.id !== id));
      throw error;
    }
  };

  const getTargetsByStore = (storeId: string) => {
    return targets.filter(target => target.storeId === storeId && target.isActive);
  };

  const getTargetsByPeriod = (period: RevenueTarget['period']) => {
    return targets.filter(target => target.period === period && target.isActive);
  };

  const getCurrentTargets = () => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    
    return targets.filter(target => 
      target.isActive && 
      target.year === currentYear && 
      (target.period === 'yearly' || target.month === currentMonth)
    );
  };

  return {
    targets,
    loading,
    isConnected,
    addTarget,
    updateTarget,
    deleteTarget,
    getTargetsByStore,
    getTargetsByPeriod,
    getCurrentTargets,
  };
}