import { useState, useEffect } from 'react';
import { apiRequest, supabase } from '../lib/supabase-client';
import type { UserData } from '../App';
import { toast } from 'sonner@2.0.3';

export function useUsers() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchUsers = async () => {
    try {
      setLoading(true);
      setError(null);
      
      // Load demo user data
      console.log('Loading demo user data...');
      const demoUsers = [
        {
          id: '1',
          name: 'Ali Yılmaz',
          email: 'admin@avm.com',
          role: 'admin' as const,
          department: 'Güvenlik',
          permissions: ['read_incidents', 'write_incidents', 'manage_users', 'view_reports', 'admin_access'],
          isActive: true,
          createdAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
          lastLogin: new Date(),
          phone: '+90 532 123 4567',
          kvkkConsent: true,
          kvkkConsentDate: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
        },
        {
          id: '2',
          name: 'Dr. Mehmet Kaya',
          email: 'mehmet.kaya@avm.com',
          role: 'health' as const,
          department: 'Sağlık',
          permissions: ['read_incidents', 'write_incidents', 'health_response'],
          isActive: true,
          createdAt: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000),
          lastLogin: new Date(Date.now() - 2 * 60 * 60 * 1000),
          phone: '+90 532 234 5678',
          kvkkConsent: true,
          kvkkConsentDate: new Date(Date.now() - 20 * 24 * 60 * 60 * 1000)
        },
        {
          id: '3',
          name: 'Ayşe Demir',
          email: 'ayse.demir@avm.com',
          role: 'manager' as const,
          department: 'İşletme',
          permissions: ['read_incidents', 'view_reports', 'assign_staff'],
          isActive: true,
          createdAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
          lastLogin: new Date(Date.now() - 1 * 60 * 60 * 1000),
          phone: '+90 532 345 6789',
          kvkkConsent: true,
          kvkkConsentDate: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000)
        },
        {
          id: '4',
          name: 'Cemil Özkan',
          email: 'cemil.ozkan@avm.com',
          role: 'technical' as const,
          department: 'Teknik',
          permissions: ['read_incidents', 'write_incidents', 'technical_response'],
          isActive: true,
          createdAt: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000),
          lastLogin: new Date(Date.now() - 3 * 60 * 60 * 1000),
          phone: '+90 532 456 7890',
          kvkkConsent: true,
          kvkkConsentDate: new Date(Date.now() - 25 * 24 * 60 * 60 * 1000)
        },
        {
          id: '5',
          name: 'Fatma Yıldız',
          email: 'fatma.yildiz@avm.com',
          role: 'staff' as const,
          department: 'Temizlik',
          permissions: ['read_incidents', 'write_incidents'],
          isActive: true,
          createdAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
          lastLogin: new Date(Date.now() - 30 * 60 * 1000),
          phone: '+90 532 567 8901',
          kvkkConsent: true,
          kvkkConsentDate: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000)
        },
        {
          id: '6',
          name: 'Kemal Arslan',
          email: 'kemal.arslan@avm.com',
          role: 'security' as const,
          department: 'Güvenlik',
          permissions: ['read_incidents', 'write_incidents', 'security_response'],
          isActive: true,
          createdAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
          lastLogin: new Date(Date.now() - 1 * 60 * 60 * 1000),
          phone: '+90 532 678 9012',
          kvkkConsent: false,
          kvkkConsentDate: undefined
        }
      ];
      
      setUsers(demoUsers);
      console.log(`Loaded ${demoUsers.length} demo users`);
      
    } catch (err) {
      console.error('Error loading demo users:', err);
      setError('Demo kullanıcıları yüklenemedi');
    } finally {
      setLoading(false);
    }
  };

  const addUser = async (userData: Omit<UserData, 'id' | 'createdAt'>) => {
    try {
      const newUser: UserData = {
        ...userData,
        id: `local-${Date.now()}`,
        createdAt: new Date()
      };
      
      setUsers(prev => [newUser, ...prev]);
      
      // Store in localStorage
      const storedUsers = JSON.parse(localStorage.getItem('avm_users') || '[]');
      storedUsers.unshift(newUser);
      localStorage.setItem('avm_users', JSON.stringify(storedUsers));
      
      toast.success('Kullanıcı başarıyla eklendi! (Lokal)');
      return newUser;
    } catch (err) {
      console.error('Error adding user:', err);
      toast.error('Kullanıcı eklenemedi: ' + (err instanceof Error ? err.message : 'Unknown error'));
      throw err;
    }
  };

  const updateUser = async (id: string, updates: Partial<UserData>) => {
    try {
      setUsers(prev => prev.map(user => 
        user.id === id ? { ...user, ...updates } : user
      ));
      
      // Update in localStorage
      const storedUsers = JSON.parse(localStorage.getItem('avm_users') || '[]');
      const updatedStored = storedUsers.map((user: UserData) => 
        user.id === id ? { ...user, ...updates } : user
      );
      localStorage.setItem('avm_users', JSON.stringify(updatedStored));
      
      toast.success('Kullanıcı bilgileri güncellendi (Lokal)');
    } catch (err) {
      console.error('Error updating user:', err);
      toast.error('Kullanıcı güncellenemedi: ' + (err instanceof Error ? err.message : 'Unknown error'));
    }
  };

  const deleteUser = async (id: string) => {
    try {
      setUsers(prev => prev.filter(user => user.id !== id));
      
      // Remove from localStorage
      const storedUsers = JSON.parse(localStorage.getItem('avm_users') || '[]');
      const filteredUsers = storedUsers.filter((user: UserData) => user.id !== id);
      localStorage.setItem('avm_users', JSON.stringify(filteredUsers));
      
      toast.success('Kullanıcı silindi (Lokal)');
    } catch (err) {
      console.error('Error deleting user:', err);
      toast.error('Kullanıcı silinemedi: ' + (err instanceof Error ? err.message : 'Unknown error'));
      throw err;
    }
  };

  useEffect(() => {
    // Load users with localStorage persistence
    const loadUsers = async () => {
      // Check if we have stored users first
      const storedUsers = localStorage.getItem('avm_users');
      if (storedUsers) {
        try {
          const parsed = JSON.parse(storedUsers);
          const transformedStored = parsed.map((user: any) => ({
            ...user,
            createdAt: new Date(user.createdAt),
            lastLogin: user.lastLogin ? new Date(user.lastLogin) : undefined,
            kvkkConsentDate: user.kvkkConsentDate ? new Date(user.kvkkConsentDate) : undefined,
          }));
          setUsers(prev => [...transformedStored, ...prev]);
          console.log(`Loaded ${transformedStored.length} users from localStorage`);
        } catch (error) {
          console.error('Error loading stored users:', error);
        }
      }
      
      // Then load demo data
      await fetchUsers();
    };
    
    loadUsers();
  }, []);

  return {
    users,
    loading,
    error,
    addUser,
    updateUser,
    deleteUser,
    refetch: fetchUsers,
  };
}