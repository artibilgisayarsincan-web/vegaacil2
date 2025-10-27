import React, { createContext, useContext, useState, useEffect } from 'react';
import type { AuthUser } from '../App';
import { supabase, apiRequest } from '../lib/supabase-client';

interface AuthContextType {
  user: AuthUser | null;
  login: (email: string, password: string, kvkkAccepted?: boolean) => Promise<boolean>;
  logout: () => void;
  isLoading: boolean;
  changePassword: (oldPassword: string, newPassword: string) => Promise<boolean>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

// Mock user database with encrypted passwords (in real app, this would be server-side)
const mockUsers = [
  {
    id: '1',
    email: 'admin@avm.com',
    password: 'admin123', // In real app, this would be hashed
    name: 'Ali Yılmaz',
    role: 'admin' as const,
    department: 'Güvenlik',
    permissions: ['read_incidents', 'write_incidents', 'manage_users', 'view_reports', 'admin_access'],
    isActive: true,
    kvkkConsent: true,
    requiresPasswordChange: false
  },
  {
    id: '2',
    email: 'mehmet.kaya@avm.com',
    password: 'doktor123',
    name: 'Dr. Mehmet Kaya',
    role: 'health' as const,
    department: 'Sağlık',
    permissions: ['read_incidents', 'write_incidents', 'health_response'],
    isActive: true,
    kvkkConsent: true,
    requiresPasswordChange: false
  },
  {
    id: '3',
    email: 'ayse.demir@avm.com',
    password: 'mudur123',
    name: 'Ayşe Demir',
    role: 'manager' as const,
    department: 'İşletme',
    permissions: ['read_incidents', 'view_reports', 'assign_staff'],
    isActive: true,
    kvkkConsent: true,
    requiresPasswordChange: false
  },
  {
    id: '4',
    email: 'cemil.ozkan@avm.com',
    password: 'teknik123',
    name: 'Cemil Özkan',
    role: 'technical' as const,
    department: 'Teknik',
    permissions: ['read_incidents', 'write_incidents', 'technical_response'],
    isActive: true,
    kvkkConsent: true,
    requiresPasswordChange: false
  },
  {
    id: '5',
    email: 'fatma.yildiz@avm.com',
    password: 'temizlik123',
    name: 'Fatma Yıldız',
    role: 'staff' as const,
    department: 'Temizlik',
    permissions: ['read_incidents', 'write_incidents'],
    isActive: true,
    kvkkConsent: true,
    requiresPasswordChange: false
  },
  {
    id: '6',
    email: 'kemal.arslan@avm.com',
    password: 'guvenlik123',
    name: 'Kemal Arslan',
    role: 'security' as const,
    department: 'Güvenlik',
    permissions: ['read_incidents', 'write_incidents', 'security_response'],
    isActive: true,
    kvkkConsent: false, // Bu kullanıcı henüz KVKK onayı vermemiş
    requiresPasswordChange: false
  },
  {
    id: '7',
    email: 'yeni.kullanici@avm.com',
    password: 'yeni123',
    name: 'Yeni Kullanıcı',
    role: 'staff' as const,
    department: 'Genel',
    permissions: ['read_incidents', 'write_incidents'],
    isActive: true,
    kvkkConsent: false, // Yeni kullanıcı - KVKK onayı gerekli
    requiresPasswordChange: false
  }
];

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Enhanced authentication initialization with Supabase session
  useEffect(() => {
    const initializeAuth = async () => {
      try {
        // First check for existing Supabase session
        const { data: { session }, error } = await supabase.auth.getSession();
        
        if (session?.user && !error) {
          console.log('Found active Supabase session for:', session.user.email);
          
          // Get user data from our backend
          try {
            const response = await apiRequest('/auth/me', {
              headers: {
                'Authorization': `Bearer ${session.access_token}`
              }
            });
            
            if (response.user) {
              const authUser: AuthUser = response.user;
              setUser(authUser);
              localStorage.setItem('avm_emergency_user', JSON.stringify(authUser));
              console.log('Restored user from Supabase session:', authUser.email);
              return;
            }
          } catch (error) {
            console.warn('Failed to get user data from backend, checking localStorage:', error);
          }
        }
        
        // Fallback to localStorage if no Supabase session
        const savedUser = localStorage.getItem('avm_emergency_user');
        if (savedUser) {
          try {
            const userData = JSON.parse(savedUser);
            console.log('Restored user from localStorage:', userData.email);
            setUser(userData);
          } catch (error) {
            console.error('Error parsing saved user data:', error);
            localStorage.removeItem('avm_emergency_user');
          }
        }
      } catch (error) {
        console.error('Auth initialization error:', error);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
    
    // Listen for auth state changes
    const { data: { subscription } } = supabase.auth.onAuthStateChange(
      async (event, session) => {
        console.log('Auth state changed:', event, session?.user?.email);
        
        if (event === 'SIGNED_OUT' || !session) {
          setUser(null);
          localStorage.removeItem('avm_emergency_user');
        } else if (event === 'SIGNED_IN' && session) {
          // Handle sign in - fetch user data from backend
          try {
            const response = await apiRequest('/auth/me', {
              headers: {
                'Authorization': `Bearer ${session.access_token}`
              }
            });
            
            if (response.user) {
              const authUser: AuthUser = response.user;
              setUser(authUser);
              localStorage.setItem('avm_emergency_user', JSON.stringify(authUser));
            }
          } catch (error) {
            console.error('Failed to get user data after sign in:', error);
          }
        }
      }
    );

    return () => subscription.unsubscribe();
  }, []);

  const login = async (email: string, password: string, kvkkAccepted?: boolean): Promise<boolean> => {
    setIsLoading(true);
    
    try {
      // Try backend authentication first
      console.log('Attempting backend login for:', email);
      
      const response = await apiRequest('/auth/signin', {
        method: 'POST',
        body: JSON.stringify({ email, password, kvkkAccepted }),
      });
      
      if (response.user) {
        console.log('Backend login successful');
        const authUser: AuthUser = {
          id: response.user.id,
          email: response.user.email,
          name: response.user.name,
          role: response.user.role,
          department: response.user.department,
          permissions: response.user.permissions,
          isActive: response.user.isActive,
          kvkkConsent: response.user.kvkkConsent,
          requiresPasswordChange: response.user.requiresPasswordChange
        };
        
        setUser(authUser);
        localStorage.setItem('avm_emergency_user', JSON.stringify(authUser));
        
        // Log the login activity
        const loginLog = {
          userId: authUser.id,
          email: authUser.email,
          loginTime: new Date().toISOString(),
          userAgent: navigator.userAgent,
          ip: 'client-ip',
          kvkkConsentGiven: kvkkAccepted || authUser.kvkkConsent,
          source: 'backend'
        };
        
        const existingLogs = JSON.parse(localStorage.getItem('avm_login_logs') || '[]');
        existingLogs.push(loginLog);
        localStorage.setItem('avm_login_logs', JSON.stringify(existingLogs.slice(-100)));
        
        setIsLoading(false);
        return true;
      }
    } catch (error) {
      console.info('Using demo mode authentication (backend disabled):', error.message);
      
      // Fallback to frontend-only authentication
      console.log('Using fallback authentication system');
      const foundUser = mockUsers.find(u => u.email === email && u.password === password);
      
      if (foundUser && foundUser.isActive) {
        // If user didn't have KVKK consent before and provided it now, update it
        if (!foundUser.kvkkConsent && kvkkAccepted) {
          foundUser.kvkkConsent = true;
          foundUser.kvkkConsentDate = new Date();
        }

        const authUser: AuthUser = {
          id: foundUser.id,
          email: foundUser.email,
          name: foundUser.name,
          role: foundUser.role,
          department: foundUser.department,
          permissions: foundUser.permissions,
          isActive: foundUser.isActive,
          kvkkConsent: foundUser.kvkkConsent,
          requiresPasswordChange: foundUser.requiresPasswordChange
        };
        
        setUser(authUser);
        localStorage.setItem('avm_emergency_user', JSON.stringify(authUser));
        
        // Log the login activity
        const loginLog = {
          userId: foundUser.id,
          email: foundUser.email,
          loginTime: new Date().toISOString(),
          userAgent: navigator.userAgent,
          ip: 'client-ip',
          kvkkConsentGiven: kvkkAccepted || foundUser.kvkkConsent,
          source: 'frontend_fallback'
        };
        
        const existingLogs = JSON.parse(localStorage.getItem('avm_login_logs') || '[]');
        existingLogs.push(loginLog);
        localStorage.setItem('avm_login_logs', JSON.stringify(existingLogs.slice(-100)));
        
        setIsLoading(false);
        console.log('Fallback login successful for:', email);
        return true;
      }
    }
    
    setIsLoading(false);
    console.log('Login failed for:', email);
    return false;
  };

  const logout = async () => {
    // Log the logout activity
    if (user) {
      const logoutLog = {
        userId: user.id,
        email: user.email,
        logoutTime: new Date().toISOString(),
        sessionDuration: 'calculated' // In real app, calculate actual session duration
      };
      
      const existingLogs = JSON.parse(localStorage.getItem('avm_logout_logs') || '[]');
      existingLogs.push(logoutLog);
      localStorage.setItem('avm_logout_logs', JSON.stringify(existingLogs.slice(-100)));
    }
    
    try {
      // Sign out from Supabase
      await supabase.auth.signOut();
    } catch (error) {
      console.error('Error signing out from Supabase:', error);
    }
    
    setUser(null);
    localStorage.removeItem('avm_emergency_user');
  };

  const changePassword = async (oldPassword: string, newPassword: string): Promise<boolean> => {
    if (!user) return false;
    
    setIsLoading(true);
    
    // Simulate network delay
    await new Promise(resolve => setTimeout(resolve, 800));
    
    const foundUser = mockUsers.find(u => u.id === user.id && u.password === oldPassword);
    
    if (foundUser) {
      // Update password in mock database
      foundUser.password = newPassword;
      foundUser.requiresPasswordChange = false;
      
      // Update user in context
      const updatedUser = { ...user, requiresPasswordChange: false };
      setUser(updatedUser);
      localStorage.setItem('avm_emergency_user', JSON.stringify(updatedUser));
      
      setIsLoading(false);
      return true;
    }
    
    setIsLoading(false);
    return false;
  };

  const value = {
    user,
    login,
    logout,
    isLoading,
    changePassword
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}