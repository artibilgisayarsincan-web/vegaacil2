import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase-client';
import type { UserData } from '../App';
import { toast } from 'sonner@2.0.3';

export function useSupabaseUsers() {
  const [users, setUsers] = useState<UserData[]>([]);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  // Fetch users from database
  const fetchUsers = async () => {
    try {
      console.log('👥 Fetching users...');

      const { data, error } = await supabase
        .from('users')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) {
        console.error('❌ Error fetching users:', error);
        throw error;
      }

      console.log(`✅ Fetched ${data?.length || 0} users`);

      // Map database users to UserData type
      const mappedUsers: UserData[] = (data || []).map((item) => ({
        id: item.id,
        name: item.name,
        email: item.email,
        role: item.role,
        department: item.department,
        storeName: item.store_name,
        permissions: item.permissions || [],
        isActive: item.is_active,
        phone: item.phone,
        avatar: item.avatar,
        kvkkConsent: item.kvkk_consent,
        kvkkConsentDate: item.kvkk_consent_date ? new Date(item.kvkk_consent_date) : undefined,
        requiresPasswordChange: item.requires_password_change,
        createdAt: new Date(item.created_at),
        lastLogin: item.last_login ? new Date(item.last_login) : undefined,
      }));

      setUsers(mappedUsers);
      setIsConnected(true);
    } catch (error) {
      console.error('❌ Failed to fetch users:', error);
      setIsConnected(false);
    } finally {
      setLoading(false);
    }
  };

  // Subscribe to real-time changes
  useEffect(() => {
    fetchUsers();

    // Set up realtime subscription
    const subscription = supabase
      .channel('users_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'users',
        },
        (payload) => {
          console.log('🔄 User change detected:', payload.eventType);
          fetchUsers(); // Refetch data on any change
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Add new user
  const addUser = async (userData: Omit<UserData, 'id' | 'createdAt'>) => {
    try {
      console.log('➕ Adding new user...');

      // Generate a temporary password
      const tempPassword = `Temp${Math.random().toString(36).slice(-8)}!`;

      // Create auth user first
      const { data: authData, error: authError } = await supabase.auth.signUp({
        email: userData.email,
        password: tempPassword,
      });

      if (authError) {
        console.error('❌ Error creating auth user:', authError);
        throw authError;
      }

      if (!authData.user) {
        throw new Error('No user returned from auth signup');
      }

      console.log('✅ Auth user created:', authData.user.id);

      // Create user profile in database
      const { data, error } = await supabase
        .from('users')
        .insert({
          id: authData.user.id,
          name: userData.name,
          email: userData.email,
          role: userData.role,
          department: userData.department,
          store_name: userData.storeName,
          permissions: userData.permissions || [],
          is_active: userData.isActive !== undefined ? userData.isActive : true,
          phone: userData.phone,
          avatar: userData.avatar,
          kvkk_consent: userData.kvkkConsent || false,
          kvkk_consent_date: userData.kvkkConsentDate?.toISOString(),
          requires_password_change: userData.requiresPasswordChange !== undefined ? userData.requiresPasswordChange : true,
        })
        .select()
        .single();

      if (error) {
        console.error('❌ Error adding user profile:', error);
        // Try to delete the auth user if profile creation failed
        await supabase.auth.admin.deleteUser(authData.user.id);
        throw error;
      }

      console.log('✅ User added successfully');
      toast.success(`Kullanıcı oluşturuldu. Geçici şifre: ${tempPassword}`);

      // Refetch to ensure consistency
      await fetchUsers();

      return data;
    } catch (error: any) {
      console.error('❌ Failed to add user:', error);
      toast.error('Kullanıcı eklenemedi: ' + error.message);
      throw error;
    }
  };

  // Update user
  const updateUser = async (id: string, updates: Partial<UserData>) => {
    try {
      console.log('✏️ Updating user:', id);

      const dbUpdates: any = {};

      if (updates.name) dbUpdates.name = updates.name;
      if (updates.email) dbUpdates.email = updates.email;
      if (updates.role) dbUpdates.role = updates.role;
      if (updates.department) dbUpdates.department = updates.department;
      if (updates.storeName !== undefined) dbUpdates.store_name = updates.storeName;
      if (updates.permissions) dbUpdates.permissions = updates.permissions;
      if (updates.isActive !== undefined) dbUpdates.is_active = updates.isActive;
      if (updates.phone !== undefined) dbUpdates.phone = updates.phone;
      if (updates.avatar !== undefined) dbUpdates.avatar = updates.avatar;
      if (updates.kvkkConsent !== undefined) dbUpdates.kvkk_consent = updates.kvkkConsent;
      if (updates.kvkkConsentDate) dbUpdates.kvkk_consent_date = updates.kvkkConsentDate.toISOString();
      if (updates.requiresPasswordChange !== undefined) dbUpdates.requires_password_change = updates.requiresPasswordChange;

      const { error } = await supabase
        .from('users')
        .update(dbUpdates)
        .eq('id', id);

      if (error) {
        console.error('❌ Error updating user:', error);
        throw error;
      }

      console.log('✅ User updated successfully');
      toast.success('Kullanıcı güncellendi');

      // Refetch to ensure consistency
      await fetchUsers();
    } catch (error: any) {
      console.error('❌ Failed to update user:', error);
      toast.error('Kullanıcı güncellenemedi: ' + error.message);
      throw error;
    }
  };

  // Delete user
  const deleteUser = async (id: string) => {
    try {
      console.log('🗑️ Deleting user:', id);

      // Delete from database first
      const { error: dbError } = await supabase
        .from('users')
        .delete()
        .eq('id', id);

      if (dbError) {
        console.error('❌ Error deleting user from database:', dbError);
        throw dbError;
      }

      // Try to delete from auth (admin function)
      try {
        await supabase.auth.admin.deleteUser(id);
      } catch (authError) {
        console.warn('⚠️ Could not delete auth user (requires service role):', authError);
        // Continue anyway, the database record is deleted
      }

      console.log('✅ User deleted successfully');
      toast.success('Kullanıcı silindi');

      // Refetch to ensure consistency
      await fetchUsers();
    } catch (error: any) {
      console.error('❌ Failed to delete user:', error);
      toast.error('Kullanıcı silinemedi: ' + error.message);
      throw error;
    }
  };

  return {
    users,
    loading,
    isConnected,
    addUser,
    updateUser,
    deleteUser,
    refetch: fetchUsers,
  };
}
