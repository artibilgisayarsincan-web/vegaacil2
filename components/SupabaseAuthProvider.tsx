import React, { createContext, useContext, useState, useEffect } from 'react';
import { supabase } from '../lib/supabase-client';
import type { User, Session } from '@supabase/supabase-js';
import type { AuthUser } from '../App';
import { toast } from 'sonner@2.0.3';

interface SupabaseAuthContextType {
  user: AuthUser | null;
  session: Session | null;
  loading: boolean;
  isConnected: boolean;
  login: (email: string, password: string) => Promise<void>;
  signup: (email: string, password: string, userData: Partial<AuthUser>) => Promise<void>;
  logout: () => Promise<void>;
  updatePassword: (newPassword: string) => Promise<void>;
  updateProfile: (updates: Partial<AuthUser>) => Promise<void>;
}

const SupabaseAuthContext = createContext<SupabaseAuthContextType | undefined>(undefined);

export function useSupabaseAuth() {
  const context = useContext(SupabaseAuthContext);
  if (!context) {
    throw new Error('useSupabaseAuth must be used within SupabaseAuthProvider');
  }
  return context;
}

interface Props {
  children: React.ReactNode;
}

export function SupabaseAuthProvider({ children }: Props) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);
  const [isConnected, setIsConnected] = useState(false);

  // Fetch user profile from database
  const fetchUserProfile = async (authUser: User): Promise<AuthUser | null> => {
    try {
      console.log('🔍 Fetching user profile from database:', authUser.id);
      
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', authUser.id)
        .single();

      if (error) {
        console.error('❌ Error fetching user profile:', error);
        
        // If user not found in database, this might be a new user
        if (error.code === 'PGRST116') {
          console.warn('⚠️ User not found in database, might need to create profile');
        }
        
        return null;
      }

      if (!data) {
        console.warn('⚠️ No user profile found in database');
        return null;
      }

      console.log('✅ User profile fetched successfully:', data.email);

      // Map database user to AuthUser
      const authUserData: AuthUser = {
        id: data.id,
        email: data.email,
        name: data.name,
        role: data.role,
        permissions: data.permissions || [],
        department: data.department,
        storeName: data.store_name,
        isActive: data.is_active,
        kvkkConsent: data.kvkk_consent,
        requiresPasswordChange: data.requires_password_change || false,
      };

      // Update last login
      await supabase
        .from('users')
        .update({ last_login: new Date().toISOString() })
        .eq('id', data.id);

      return authUserData;
    } catch (error) {
      console.error('❌ Exception fetching user profile:', error);
      return null;
    }
  };

  // Initialize auth state
  useEffect(() => {
    let mounted = true;

    const initAuth = async () => {
      try {
        console.log('🚀 Initializing Supabase Auth...');

        // Get initial session
        const { data: { session: initialSession }, error } = await supabase.auth.getSession();

        if (error) {
          console.error('❌ Error getting session:', error);
          setIsConnected(false);
          setLoading(false);
          return;
        }

        if (initialSession && mounted) {
          console.log('✅ Found existing session for:', initialSession.user.email);
          const userProfile = await fetchUserProfile(initialSession.user);
          
          if (userProfile) {
            setUser(userProfile);
            setSession(initialSession);
            setIsConnected(true);
          } else {
            console.warn('⚠️ Session exists but no user profile found, logging out');
            await supabase.auth.signOut();
          }
        } else {
          console.log('ℹ️ No active session found');
          setIsConnected(true); // Still connected to Supabase, just not logged in
        }

        setLoading(false);
      } catch (error) {
        console.error('❌ Error initializing auth:', error);
        setIsConnected(false);
        setLoading(false);
      }
    };

    initAuth();

    // Listen for auth changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (event, newSession) => {
      console.log('🔄 Auth state changed:', event);

      if (!mounted) return;

      if (event === 'SIGNED_IN' && newSession) {
        const userProfile = await fetchUserProfile(newSession.user);
        if (userProfile) {
          setUser(userProfile);
          setSession(newSession);
          setIsConnected(true);
        }
      } else if (event === 'SIGNED_OUT') {
        setUser(null);
        setSession(null);
      } else if (event === 'TOKEN_REFRESHED' && newSession) {
        setSession(newSession);
      }
    });

    return () => {
      mounted = false;
      subscription.unsubscribe();
    };
  }, []);

  // Login function
  const login = async (email: string, password: string) => {
    try {
      console.log('🔐 Attempting login for:', email);

      const { data, error } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (error) {
        console.error('❌ Login error:', error);
        throw new Error(error.message);
      }

      if (!data.session) {
        throw new Error('No session returned after login');
      }

      console.log('✅ Login successful');

      // Fetch user profile
      const userProfile = await fetchUserProfile(data.user);

      if (!userProfile) {
        await supabase.auth.signOut();
        throw new Error('User profile not found. Please contact administrator.');
      }

      if (!userProfile.isActive) {
        await supabase.auth.signOut();
        throw new Error('Your account has been deactivated. Please contact administrator.');
      }

      if (!userProfile.kvkkConsent) {
        await supabase.auth.signOut();
        throw new Error('KVKK consent required. Please contact administrator.');
      }

      setUser(userProfile);
      setSession(data.session);
      setIsConnected(true);

      toast.success('Giriş başarılı! Hoş geldiniz ' + userProfile.name);
    } catch (error: any) {
      console.error('❌ Login failed:', error);
      toast.error(error.message || 'Giriş başarısız');
      throw error;
    }
  };

  // Signup function (for admin use)
  const signup = async (email: string, password: string, userData: Partial<AuthUser>) => {
    try {
      console.log('📝 Creating new user:', email);

      // Create auth user
      const { data, error } = await supabase.auth.signUp({
        email,
        password,
      });

      if (error) {
        console.error('❌ Signup error:', error);
        throw new Error(error.message);
      }

      if (!data.user) {
        throw new Error('No user returned after signup');
      }

      console.log('✅ Auth user created:', data.user.id);

      // Create user profile in database
      const { error: profileError } = await supabase
        .from('users')
        .insert({
          id: data.user.id,
          email: email,
          name: userData.name || 'New User',
          role: userData.role || 'staff',
          department: userData.department || 'General',
          store_name: userData.storeName,
          permissions: userData.permissions || [],
          is_active: true,
          kvkk_consent: userData.kvkkConsent || false,
          requires_password_change: userData.requiresPasswordChange || false,
          created_at: new Date().toISOString(),
        });

      if (profileError) {
        console.error('❌ Error creating user profile:', profileError);
        // Try to delete the auth user if profile creation failed
        await supabase.auth.admin.deleteUser(data.user.id);
        throw new Error('Failed to create user profile: ' + profileError.message);
      }

      console.log('✅ User profile created successfully');
      toast.success('Kullanıcı başarıyla oluşturuldu');
    } catch (error: any) {
      console.error('❌ Signup failed:', error);
      toast.error(error.message || 'Kullanıcı oluşturulamadı');
      throw error;
    }
  };

  // Logout function
  const logout = async () => {
    try {
      console.log('👋 Logging out...');

      const { error } = await supabase.auth.signOut();

      if (error) {
        console.error('❌ Logout error:', error);
        throw new Error(error.message);
      }

      setUser(null);
      setSession(null);
      console.log('✅ Logout successful');
      toast.success('Çıkış yapıldı');
    } catch (error: any) {
      console.error('❌ Logout failed:', error);
      toast.error(error.message || 'Çıkış yapılamadı');
      throw error;
    }
  };

  // Update password function
  const updatePassword = async (newPassword: string) => {
    try {
      console.log('🔑 Updating password...');

      const { error } = await supabase.auth.updateUser({
        password: newPassword,
      });

      if (error) {
        console.error('❌ Password update error:', error);
        throw new Error(error.message);
      }

      // Update requires_password_change flag
      if (user) {
        await supabase
          .from('users')
          .update({ requires_password_change: false })
          .eq('id', user.id);

        setUser({ ...user, requiresPasswordChange: false });
      }

      console.log('✅ Password updated successfully');
      toast.success('Şifre başarıyla güncellendi');
    } catch (error: any) {
      console.error('❌ Password update failed:', error);
      toast.error(error.message || 'Şifre güncellenemedi');
      throw error;
    }
  };

  // Update profile function
  const updateProfile = async (updates: Partial<AuthUser>) => {
    try {
      if (!user) {
        throw new Error('No user logged in');
      }

      console.log('👤 Updating user profile...');

      const dbUpdates: any = {};

      if (updates.name) dbUpdates.name = updates.name;
      if (updates.phone) dbUpdates.phone = updates.phone;
      if (updates.department) dbUpdates.department = updates.department;
      if (updates.kvkkConsent !== undefined) {
        dbUpdates.kvkk_consent = updates.kvkkConsent;
        dbUpdates.kvkk_consent_date = new Date().toISOString();
      }

      const { error } = await supabase
        .from('users')
        .update(dbUpdates)
        .eq('id', user.id);

      if (error) {
        console.error('❌ Profile update error:', error);
        throw new Error(error.message);
      }

      // Update local user state
      setUser({ ...user, ...updates });

      console.log('✅ Profile updated successfully');
      toast.success('Profil başarıyla güncellendi');
    } catch (error: any) {
      console.error('❌ Profile update failed:', error);
      toast.error(error.message || 'Profil güncellenemedi');
      throw error;
    }
  };

  const value: SupabaseAuthContextType = {
    user,
    session,
    loading,
    isConnected,
    login,
    signup,
    logout,
    updatePassword,
    updateProfile,
  };

  return (
    <SupabaseAuthContext.Provider value={value}>
      {children}
    </SupabaseAuthContext.Provider>
  );
}
