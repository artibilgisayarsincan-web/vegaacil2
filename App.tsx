import React, { useState, useEffect } from 'react';
import { SupabaseAuthProvider, useSupabaseAuth } from './components/SupabaseAuthProvider';
import { useSupabaseIncidents } from './hooks/useSupabaseIncidents';
import { useSupabaseAnnouncements } from './hooks/useSupabaseAnnouncements';
import { useSupabaseUsers } from './hooks/useSupabaseUsers';
import { useSupabaseRevenue } from './hooks/useSupabaseRevenue';
import { useSupabaseTargets } from './hooks/useSupabaseTargets';
import { useRealtimeNotifications } from './hooks/useRealtimeNotifications';
import { SupabaseLoginScreen } from './components/SupabaseLoginScreen';
import { SupabasePasswordChangeScreen } from './components/SupabasePasswordChangeScreen';
import { EmergencyReportForm } from './components/EmergencyReportForm';
import { IncidentDashboard } from './components/IncidentDashboard';
import { IncidentList } from './components/IncidentList';
import { Reports } from './components/Reports';
import { AdminPanel } from './components/AdminPanel';
import { UserProfile } from './components/UserProfile';
import { AnnouncementsList } from './components/AnnouncementsList';
import { AllAnnouncements } from './components/AllAnnouncements';
import { FilteredIncidents } from './components/FilteredIncidents';
import { ActiveUsersList } from './components/ActiveUsersList';
import { ResponseStats } from './components/ResponseStats';
import { RevenueReporting } from './components/RevenueReporting';
import { RevenueReports } from './components/RevenueReports';
import { RevenueAnalytics } from './components/RevenueAnalytics';
import { RevenueTargets } from './components/RevenueTargets';
import { NotificationManager } from './components/NotificationManager';
import { EscalationRulesManager } from './components/EscalationRulesManager';
import { LoadingSpinner } from './components/LoadingSpinner';
import { EmptyState } from './components/EmptyState';
import { Button } from './components/ui/button';
import { Card } from './components/ui/card';
import { Badge } from './components/ui/badge';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from './components/ui/dropdown-menu';
import { Avatar, AvatarFallback } from './components/ui/avatar';
import { AlertTriangle, Shield, Users, BarChart3, Plus, Bell, Settings, LogOut, User, ChevronDown, Megaphone, DollarSign, TrendingUp, Zap, ArrowUp } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

export interface Incident {
  id: string;
  type: 'health' | 'fire' | 'security' | 'technical' | 'cleaning' | 'other';
  description: string;
  location: string;
  reporter: string;
  status: 'reported' | 'acknowledged' | 'responding' | 'resolved';
  timestamp: Date;
  assignedTo?: string;
  notes?: string;
  images?: string[];
  priority?: 'low' | 'medium' | 'high' | 'critical';
}

export interface Announcement {
  id: string;
  title: string;
  content: string;
  author: string;
  createdAt: Date;
  isActive: boolean;
  priority: 'normal' | 'high' | 'urgent';
  readBy: string[]; // Array of user IDs who have read this announcement
}

export interface UserData {
  id: string;
  name: string;
  email: string;
  role: 'admin' | 'manager' | 'security' | 'health' | 'technical' | 'staff' | 'store';
  department: string;
  storeName?: string; // Mağaza kullanıcıları için mağaza adı
  permissions: string[];
  isActive: boolean;
  createdAt: Date;
  lastLogin?: Date;
  phone?: string;
  avatar?: string;
  kvkkConsent: boolean;
  kvkkConsentDate?: Date;
  temporaryPassword?: string;
  requiresPasswordChange?: boolean;
}

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserData['role'];
  permissions: string[];
  department: string;
  storeName?: string;
  isActive: boolean;
  kvkkConsent: boolean;
  requiresPasswordChange?: boolean;
}

function MainApp() {
  const { user, logout, isConnected } = useSupabaseAuth();
  const [currentView, setCurrentView] = useState<'dashboard' | 'report' | 'incidents' | 'reports' | 'admin' | 'profile' | 'announcements' | 'active-incidents' | 'today-incidents' | 'active-users' | 'response-stats' | 'revenue-report' | 'revenue-reports' | 'revenue-analytics' | 'revenue-targets' | 'notifications' | 'escalation-rules'>('dashboard');
  
  // Always call hooks at the top level - Supabase entegrasyonu
  const { 
    incidents, 
    addIncident, 
    updateIncident: updateIncidentBackend,
    loading: incidentsLoading,
    isConnected: incidentsConnected
  } = useSupabaseIncidents();
  
  const { 
    users, 
    addUser, 
    updateUser, 
    deleteUser,
    loading: usersLoading,
    isConnected: usersConnected 
  } = useSupabaseUsers();
  
  const { 
    announcements, 
    addAnnouncement, 
    updateAnnouncement, 
    deleteAnnouncement,
    markAsRead,
    getUnreadAnnouncements,
    loading: announcementsLoading,
    isConnected: announcementsConnected 
  } = useSupabaseAnnouncements();

  const { 
    revenues, 
    addRevenue, 
    updateRevenue, 
    deleteRevenue,
    loading: revenuesLoading,
    isConnected: revenuesConnected 
  } = useSupabaseRevenue();

  const { 
    targets, 
    addTarget, 
    updateTarget, 
    deleteTarget,
    getCurrentTargets,
    loading: targetsLoading,
    isConnected: targetsConnected 
  } = useSupabaseTargets();

  // Realtime notifications hook
  const { 
    simulateEscalationNotification,
    isNotificationsEnabled,
    seenIncidentsCount,
    seenAnnouncementsCount
  } = useRealtimeNotifications({ 
    user, 
    incidents, 
    announcements, 
    isConnected: isConnected && incidentsConnected && announcementsConnected 
  });

  // Check if user has admin access
  const hasAdminAccess = user?.permissions.includes('admin_access') || user?.role === 'admin';
  
  // Check if user has revenue access (admin, manager, or store)
  const hasRevenueAccess = user?.role === 'admin' || user?.role === 'manager' || user?.role === 'store' || user?.permissions.includes('revenue_access');
  
  // Check if user is store role (limited access)
  const isStoreUser = user?.role === 'store';

  // Supabase bağlantı durumu kontrolü
  const [networkStatus, setNetworkStatus] = useState<'online' | 'fallback' | 'loading'>('loading');
  
  useEffect(() => {
    // Set status based on loading states and Supabase connection
    if (incidentsLoading || usersLoading || announcementsLoading || revenuesLoading || targetsLoading) {
      setNetworkStatus('loading');
    } else {
      // Supabase bağlantı durumuna göre status belirle
      const allConnected = isConnected && incidentsConnected && usersConnected && announcementsConnected && revenuesConnected && targetsConnected;
      setNetworkStatus(allConnected ? 'online' : 'fallback');
    }
  }, [incidentsLoading, usersLoading, announcementsLoading, revenuesLoading, targetsLoading, isConnected, incidentsConnected, usersConnected, announcementsConnected, revenuesConnected, targetsConnected]);

  // Updated incident handlers to use backend
  const handleAddIncident = async (incident: Omit<Incident, 'id' | 'timestamp' | 'status'>) => {
    try {
      await addIncident(incident);
      setCurrentView('dashboard');
    } catch (error) {
      console.error('Failed to add incident:', error);
    }
  };

  // Wrapper for incident status updates
  const handleUpdateIncidentStatus = async (id: string, status: Incident['status'], assignedTo?: string, notes?: string) => {
    try {
      await updateIncidentBackend(id, { status, assignedTo, notes });
    } catch (error) {
      console.error('Failed to update incident:', error);
    }
  };



  const getIncidentTypeIcon = (type: Incident['type']) => {
    switch (type) {
      case 'health': return '🏥';
      case 'fire': return '🔥';
      case 'security': return '🚨';
      case 'technical': return '⚡';
      case 'cleaning': return '🧹';
      case 'other': return '📝';
      default: return '⚠️';
    }
  };

  const getStatusColor = (status: Incident['status']) => {
    switch (status) {
      case 'reported': return 'destructive';
      case 'acknowledged': return 'default';
      case 'responding': return 'secondary';
      case 'resolved': return 'outline';
      default: return 'default';
    }
  };

  const getPriorityColor = (priority: Incident['priority']) => {
    switch (priority) {
      case 'critical': return 'destructive';
      case 'high': return 'default';
      case 'medium': return 'secondary';
      case 'low': return 'outline';
      default: return 'outline';
    }
  };

  const getRoleDisplayName = (role: UserData['role']) => {
    const roleMap = {
      admin: 'Yönetici',
      manager: 'Müdür',
      security: 'Güvenlik',
      health: 'Sağlık',
      technical: 'Teknik',
      staff: 'Personel',
      store: 'Mağaza'
    };
    return roleMap[role] || role;
  };

  // Birim bazlı filtreleme - Yönetici tüm olayları görebilir, diğerleri sadece kendi birimlerini
  const getFilteredIncidents = (allIncidents: Incident[]) => {
    if (hasAdminAccess) {
      return allIncidents; // Yönetici tüm olayları görebilir
    }
    
    // User veya department kontrolü
    if (!user || !user.department) {
      return allIncidents; // Eğer kullanıcı bilgisi eksikse tüm olayları göster
    }
    
    // Diğer kullanıcılar sadece kendi departmanları ile ilgili olayları görebilir
    return allIncidents.filter(incident => {
      // Olayın türüne göre hangi departmanların görebileceğini belirle
      const departmentMapping: Record<Incident['type'], string[]> = {
        'health': ['Sağlık'],
        'fire': ['Güvenlik', 'Teknik'],
        'security': ['Güvenlik'],
        'technical': ['Teknik'],
        'cleaning': ['Temizlik'],
        'other': ['Güvenlik', 'İşletme'] // Diğer olayları güvenlik ve işletme görebilir
      };
      
      const allowedDepartments = departmentMapping[incident.type] || [];
      return allowedDepartments.includes(user.department);
    });
  };

  const filteredIncidents = getFilteredIncidents(incidents);
  const activeIncidents = filteredIncidents.filter(i => i.status !== 'resolved');
  const criticalIncidents = filteredIncidents.filter(i => i.priority === 'critical' && i.status !== 'resolved');
  const todayIncidents = filteredIncidents.filter(i => 
    i.timestamp.toDateString() === new Date().toDateString()
  );
  const activeUsers = users.filter(u => u.isActive);
  const activeAnnouncements = announcements.filter(a => a.isActive).sort((a, b) => 
    b.createdAt.getTime() - a.createdAt.getTime()
  );
  const unreadAnnouncements = user ? getUnreadAnnouncements(user.id) : [];

  // Calculate missing revenue reports for notifications
  const getMissingRevenueReports = () => {
    const today = new Date();
    const todayString = today.toDateString();
    
    // Get all unique stores from revenues
    const allStores = Array.from(new Set(revenues.map(r => r.storeId)));
    
    // Check which stores haven't reported today (if it's after business hours)
    const currentHour = today.getHours();
    const isAfterBusinessHours = currentHour >= 18; // After 6 PM
    
    if (!isAfterBusinessHours) return [];
    
    const missingDailyReports = allStores.filter(storeId => {
      return !revenues.some(r => 
        r.storeId === storeId && 
        r.period === 'daily' && 
        r.date.toDateString() === todayString
      );
    });

    return missingDailyReports.map(storeId => {
      const revenue = revenues.find(r => r.storeId === storeId);
      return revenue?.storeName || 'Bilinmeyen Mağaza';
    });
  };

  const missingReports = getMissingRevenueReports();

  const handleLogout = () => {
    logout();
    toast.success('Başarıyla çıkış yaptınız');
  };

  // Early returns for auth states
  if (!user) {
    return <SupabaseLoginScreen />;
  }

  if (user.requiresPasswordChange) {
    return <SupabasePasswordChangeScreen />;
  }

  // Show loading state while data is being fetched
  if (networkStatus === 'loading') {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-indigo-50/50 flex items-center justify-center">
        <div className="text-center">
          <div className="relative mb-8">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 rounded-2xl flex items-center justify-center shadow-xl-custom mx-auto">
              <Shield className="h-10 w-10 text-white" />
            </div>
            <div className="absolute -inset-4 bg-gradient-to-r from-blue-600/20 to-indigo-600/20 rounded-full blur-lg"></div>
          </div>
          <div className="space-y-3">
            <h2 className="text-2xl font-bold gradient-text">AVM Emergency System</h2>
            <p className="text-muted-foreground">Sistem başlatılıyor...</p>
            <div className="flex items-center justify-center gap-2 mt-4">
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></div>
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></div>
              <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse"></div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-indigo-50/50">
      {/* Enhanced Header with glass morphism */}
      <header className="glass-morphism shadow-medium border-b sticky top-0 z-50">
        <div className="px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 rounded-xl flex items-center justify-center shadow-medium">
                <Shield className="h-7 w-7 text-white" />
              </div>
              <div>
                <h1 className="text-xl font-semibold gradient-text">
                  AVM Acil Durum Sistemi
                </h1>
                <p className="text-sm text-muted-foreground flex items-center gap-2">
                  <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                  {user.name} - {getRoleDisplayName(user.role)}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {/* Network status indicator */}
              {networkStatus === 'fallback' && (
                <Badge variant="secondary" className="bg-gradient-to-r from-yellow-100 to-amber-100 text-yellow-800 border-yellow-300 shadow-soft">
                  <span className="h-2 w-2 bg-yellow-500 rounded-full mr-1"></span>
                  {isConnected ? 'Offline Mod' : 'Demo Mod'}
                </Badge>
              )}
              
              {networkStatus === 'online' && (
                <Badge variant="secondary" className="bg-gradient-to-r from-green-100 to-emerald-100 text-green-800 border-green-300 shadow-soft">
                  <span className="h-2 w-2 bg-green-500 rounded-full mr-1"></span>
                  Supabase Bağlı
                </Badge>
              )}

              {/* Critical incidents alert */}
              {criticalIncidents.length > 0 && (
                <Badge variant="destructive" className="shadow-medium">
                  <AlertTriangle className="h-3 w-3 mr-1" />
                  {criticalIncidents.length} Kritik
                </Badge>
              )}

              {/* Active incidents */}
              {activeIncidents.length > 0 && (
                <Badge variant="secondary" className="bg-gradient-to-r from-orange-100 to-red-100 text-orange-800 border-orange-300 shadow-soft">
                  <Bell className="h-3 w-3 mr-1" />
                  {activeIncidents.length} Aktif
                </Badge>
              )}

              {/* Missing revenue reports */}
              {missingReports.length > 0 && hasRevenueAccess && (
                <Badge variant="secondary" className="bg-gradient-to-r from-yellow-100 to-amber-100 text-amber-800 border-amber-300 shadow-soft">
                  <DollarSign className="h-3 w-3 mr-1" />
                  {missingReports.length} Ciro Eksik
                </Badge>
              )}

              {/* User menu */}
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="ghost" className="flex items-center gap-2 h-10 rounded-xl">
                    <Avatar className="h-8 w-8 shadow-soft ring-2 ring-primary/10">
                      <AvatarFallback className="bg-gradient-to-br from-primary to-blue-700 text-white">
                        {user.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                      </AvatarFallback>
                    </Avatar>
                    <ChevronDown className="h-4 w-4 text-muted-foreground" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="w-56 glass-morphism shadow-xl-custom">
                  <DropdownMenuItem onClick={() => setCurrentView('profile')}>
                    <User className="mr-2 h-4 w-4" />
                    Profil
                  </DropdownMenuItem>
                  {hasAdminAccess && (
                    <>
                      <DropdownMenuItem onClick={() => setCurrentView('admin')}>
                        <Settings className="mr-2 h-4 w-4" />
                        Yönetim Paneli
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setCurrentView('notifications')}>
                        <Bell className="mr-2 h-4 w-4" />
                        Push Bildirimler
                      </DropdownMenuItem>
                      <DropdownMenuItem onClick={() => setCurrentView('escalation-rules')}>
                        <ArrowUp className="mr-2 h-4 w-4" />
                        Escalation Rules
                      </DropdownMenuItem>
                    </>
                  )}
                  <DropdownMenuSeparator />
                  <DropdownMenuItem onClick={handleLogout} className="text-red-600">
                    <LogOut className="mr-2 h-4 w-4" />
                    Çıkış Yap
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="p-4 space-y-6">
        {currentView === 'dashboard' && (
          <div className="space-y-6">
            {/* Store User Welcome Message */}
            {isStoreUser && (
              <Card className="border-green-200 bg-gradient-to-r from-green-50 via-emerald-50 to-green-50 shadow-medium">
                <div className="p-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-soft">
                      <DollarSign className="h-6 w-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-green-900">Mağaza Ciro Sistemi</h3>
                      <p className="text-sm text-green-700 mt-1 leading-relaxed">
                        Hoş geldiniz! Bu sistemde mağazanızın günlük, haftalık ve aylık ciro bilgilerini girebilir ve raporlarınızı görüntüleyebilirsiniz.
                      </p>
                    </div>
                    <Button 
                      onClick={() => setCurrentView('revenue-report')}
                      variant="outline"
                      size="sm"
                      className="border-green-300 text-green-700 hover:bg-green-100"
                    >
                      Ciro Bildir
                    </Button>
                  </div>
                </div>
              </Card>
            )}
            {/* Demo Mode Info */}
            {networkStatus === 'fallback' && (
              <Card className="border-amber-200 bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 shadow-medium">
                <div className="p-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center shadow-soft">
                      <span className="text-white text-lg">⚠️</span>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-amber-900">Supabase Bağlantısı Kurulamadı</h3>
                      <p className="text-sm text-amber-700 mt-1 leading-relaxed">
                        Veritabanı tabloları bulunamadı. Lütfen kurulum rehberini takip edin.
                        {' '}
                        <a 
                          className="underline hover:no-underline font-medium"
                          href="https://github.com/yourusername/avm-emergency-system/blob/main/QUICK-START.md"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          ⚡ Hızlı Başlangıç
                        </a>
                        {' | '}
                        <a 
                          className="underline hover:no-underline font-medium"
                          href="https://github.com/yourusername/avm-emergency-system/blob/main/SUPABASE-SETUP.md"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          📖 Detaylı Kurulum
                        </a>
                      </p>
                    </div>
                  </div>
                </div>
              </Card>
            )}
            
            {/* Supabase Connected Info */}
            {networkStatus === 'online' && (
              <Card className="border-green-200 bg-gradient-to-r from-green-50 via-emerald-50 to-green-50 shadow-medium">
                <div className="p-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl flex items-center justify-center shadow-soft">
                      <span className="text-white text-lg">⚡</span>
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-green-900 flex items-center gap-2">
                        Supabase Bağlantısı Aktif
                        <Badge variant="outline" className="bg-green-100 text-green-700 border-green-300">
                          ✅ Realtime Ready
                        </Badge>
                      </h3>
                      <p className="text-sm text-green-700 mt-1 leading-relaxed">
                        Sistem Supabase ile çalışıyor. Tüm veriler gerçek zamanlı senkronize ediliyor.
                        {' '}
                        <a 
                          className="underline hover:no-underline font-medium"
                          href="https://github.com/yourusername/avm-emergency-system/blob/main/SUPABASE-SETUP.md"
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          Dokümantasyon
                        </a>
                      </p>
                    </div>
                  </div>
                </div>
              </Card>
            )}

            {/* Revenue Reminders */}
            {missingReports.length > 0 && hasRevenueAccess && (
              <Card className="border-amber-200 bg-gradient-to-r from-amber-50 via-yellow-50 to-orange-50 shadow-medium">
                <div className="p-5">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center shadow-soft">
                      <DollarSign className="h-6 w-6 text-white" />
                    </div>
                    <div className="flex-1">
                      <h3 className="font-medium text-amber-900 flex items-center gap-2">
                        <Bell className="h-4 w-4" />
                        Ciro Bildirimi Hatırlatması
                      </h3>
                      <p className="text-sm text-amber-700 mt-1 leading-relaxed">
                        <strong>{missingReports.length} mağaza</strong> henüz bugünkü ciro bildirimi yapmadı: {missingReports.join(', ')}
                      </p>
                    </div>
                    <Button 
                      onClick={() => setCurrentView('revenue-analytics')}
                      variant="outline"
                      size="sm"
                      className="border-amber-300 text-amber-700 hover:bg-amber-100"
                    >
                      Detay Gör
                    </Button>
                  </div>
                </div>
              </Card>
            )}

            {/* Announcements - Hide for store users */}
            {!isStoreUser && (
              <div style={{ maxHeight: '300px', overflow: 'hidden' }}>
                <AnnouncementsList 
                  announcements={activeAnnouncements}
                  currentUser={user}
                  onViewAll={() => setCurrentView('announcements')}
                  onMarkAsRead={markAsRead}
                />
              </div>
            )}

            {/* Quick Stats - Hide incident stats for store users */}
            {!isStoreUser && (
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <Card 
                  className="relative overflow-hidden border-0 shadow-medium bg-gradient-to-br from-red-50 via-red-100 to-rose-100 cursor-pointer"
                  onClick={() => setCurrentView('active-incidents')}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-red-500/5 to-red-600/10" />
                  <div className="relative p-5">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-gradient-to-br from-red-500 to-red-600 rounded-xl shadow-soft">
                        <AlertTriangle className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <p className="text-3xl font-bold text-red-700">{activeIncidents.length}</p>
                        <p className="text-sm text-red-600 font-medium">Aktif Olaylar</p>
                      </div>
                    </div>
                  </div>
                </Card>
                
                <Card 
                  className="relative overflow-hidden border-0 shadow-medium bg-gradient-to-br from-blue-50 via-blue-100 to-indigo-100 cursor-pointer"
                  onClick={() => setCurrentView('today-incidents')}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-blue-500/5 to-blue-600/10" />
                  <div className="relative p-5">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-soft">
                        <Shield className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <p className="text-3xl font-bold text-blue-700">{todayIncidents.length}</p>
                        <p className="text-sm text-blue-600 font-medium">Bugün</p>
                      </div>
                    </div>
                  </div>
                </Card>
                
                <Card 
                  className="relative overflow-hidden border-0 shadow-medium bg-gradient-to-br from-green-50 via-green-100 to-emerald-100 cursor-pointer"
                  onClick={() => setCurrentView('active-users')}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-green-500/5 to-green-600/10" />
                  <div className="relative p-5">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl shadow-soft">
                        <Users className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <p className="text-3xl font-bold text-green-700">{activeUsers.length}</p>
                        <p className="text-sm text-green-600 font-medium">Aktif Personel</p>
                      </div>
                    </div>
                  </div>
                </Card>
                
                <Card 
                  className="relative overflow-hidden border-0 shadow-medium bg-gradient-to-br from-purple-50 via-purple-100 to-violet-100 cursor-pointer"
                  onClick={() => setCurrentView('response-stats')}
                >
                  <div className="absolute inset-0 bg-gradient-to-br from-purple-500/5 to-purple-600/10" />
                  <div className="relative p-5">
                    <div className="flex items-center gap-3">
                      <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl shadow-soft">
                        <BarChart3 className="h-6 w-6 text-white" />
                      </div>
                      <div>
                        <p className="text-3xl font-bold text-purple-700">2.5dk</p>
                        <p className="text-sm text-purple-600 font-medium">Ort. Yanıt</p>
                      </div>
                    </div>
                  </div>
                </Card>
              </div>
            )}

            {/* Emergency Button - Hide for store users */}
            {!isStoreUser && (
              <div>
                <Button 
                  onClick={() => setCurrentView('report')}
                  className="w-full h-20 bg-gradient-to-r from-red-600 via-red-700 to-rose-700 hover:from-red-700 hover:via-red-800 hover:to-rose-800 text-white shadow-xl-custom border-0 rounded-2xl relative overflow-hidden"
                  size="lg"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 -skew-x-12"></div>
                  <div className="relative flex items-center justify-center gap-3">
                    <div className="p-2 bg-white/20 rounded-xl">
                      <Plus className="h-8 w-8 text-white" />
                    </div>
                    <span className="text-xl font-bold tracking-wide">ACİL DURUM BİLDİR</span>
                  </div>
                  <div className="absolute inset-0 rounded-2xl bg-gradient-to-r from-transparent via-white/5 to-transparent opacity-0"></div>
                </Button>
              </div>
            )}

            {/* Admin Quick Access - Only show for admin users */}
            {hasAdminAccess && (
              <div className="grid grid-cols-2 gap-3 mb-4">
                <Button 
                  onClick={() => setCurrentView('notifications')}
                  className="h-14 bg-gradient-to-r from-orange-600 via-red-600 to-pink-600 hover:from-orange-700 hover:via-red-700 hover:to-pink-700 text-white shadow-xl-custom border-0 rounded-2xl relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 -skew-x-12"></div>
                  <div className="relative flex flex-col items-center justify-center gap-1">
                    <Bell className="h-5 w-5 text-white" />
                    <span className="text-xs font-bold">PUSH BİLDİRİM</span>
                  </div>
                </Button>

                <Button 
                  onClick={() => setCurrentView('escalation-rules')}
                  className="h-14 bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 hover:from-indigo-700 hover:via-purple-700 hover:to-pink-700 text-white shadow-xl-custom border-0 rounded-2xl relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 -skew-x-12"></div>
                  <div className="relative flex flex-col items-center justify-center gap-1">
                    <ArrowUp className="h-5 w-5 text-white" />
                    <span className="text-xs font-bold">ESCALATION</span>
                  </div>
                </Button>
              </div>
            )}

            {/* Revenue Quick Access - Only show for users with revenue access */}
            {hasRevenueAccess && (
              <div className="grid grid-cols-3 gap-3">
                <Button 
                  onClick={() => setCurrentView('revenue-report')}
                  className="h-14 bg-gradient-to-r from-green-600 via-green-700 to-emerald-700 hover:from-green-700 hover:via-green-800 hover:to-emerald-800 text-white shadow-xl-custom border-0 rounded-2xl relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 -skew-x-12"></div>
                  <div className="relative flex flex-col items-center justify-center gap-1">
                    <DollarSign className="h-5 w-5 text-white" />
                    <span className="text-xs font-bold">CİRO BİLDİR</span>
                  </div>
                </Button>

                <Button 
                  onClick={() => setCurrentView('revenue-analytics')}
                  className="h-14 bg-gradient-to-r from-purple-600 via-purple-700 to-violet-700 hover:from-purple-700 hover:via-purple-800 hover:to-violet-800 text-white shadow-xl-custom border-0 rounded-2xl relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 -skew-x-12"></div>
                  <div className="relative flex flex-col items-center justify-center gap-1">
                    <TrendingUp className="h-5 w-5 text-white" />
                    <span className="text-xs font-bold">ANALİZ</span>
                  </div>
                </Button>

                <Button 
                  onClick={() => setCurrentView('revenue-reports')}
                  className="h-14 bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 hover:from-blue-700 hover:via-blue-800 hover:to-indigo-800 text-white shadow-xl-custom border-0 rounded-2xl relative overflow-hidden"
                >
                  <div className="absolute inset-0 bg-gradient-to-r from-white/0 via-white/10 to-white/0 -skew-x-12"></div>
                  <div className="relative flex flex-col items-center justify-center gap-1">
                    <BarChart3 className="h-5 w-5 text-white" />
                    <span className="text-xs font-bold">RAPOR</span>
                  </div>
                </Button>
              </div>
            )}

            {/* Recent Incidents - Hide for store users */}
            {!isStoreUser && (
              <IncidentDashboard 
                incidents={filteredIncidents.slice(0, 5)} 
                onUpdateStatus={handleUpdateIncidentStatus}
                getIncidentTypeIcon={getIncidentTypeIcon}
                getStatusColor={getStatusColor}
                getPriorityColor={getPriorityColor}
              />
            )}
          </div>
        )}

        {currentView === 'report' && !isStoreUser && (
          <EmergencyReportForm 
            onSubmit={handleAddIncident}
            onCancel={() => setCurrentView('dashboard')}
            currentUser={user}
          />
        )}

        {currentView === 'incidents' && !isStoreUser && (
          <IncidentList 
            incidents={filteredIncidents}
            onUpdateStatus={handleUpdateIncidentStatus}
            getIncidentTypeIcon={getIncidentTypeIcon}
            getStatusColor={getStatusColor}
            getPriorityColor={getPriorityColor}
          />
        )}

        {currentView === 'reports' && !isStoreUser && (
          <Reports incidents={filteredIncidents} />
        )}

        {currentView === 'admin' && hasAdminAccess && (
          <AdminPanel 
            users={users}
            currentUser={user}
            announcements={announcements}
            onAddUser={addUser}
            onUpdateUser={updateUser}
            onDeleteUser={deleteUser}
            onAddAnnouncement={addAnnouncement}
            onUpdateAnnouncement={updateAnnouncement}
            onDeleteAnnouncement={deleteAnnouncement}
          />
        )}

        {currentView === 'profile' && (
          <UserProfile 
            user={user}
            onBack={() => setCurrentView('dashboard')}
          />
        )}

        {currentView === 'announcements' && !isStoreUser && (
          <AllAnnouncements 
            announcements={activeAnnouncements}
            currentUser={user}
            onBack={() => setCurrentView('dashboard')}
            onMarkAsRead={markAsRead}
          />
        )}

        {currentView === 'active-incidents' && !isStoreUser && (
          <FilteredIncidents 
            incidents={activeIncidents}
            title="Aktif Olaylar"
            subtitle={`${activeIncidents.length} aktif olay görüntüleniyor`}
            onUpdateStatus={handleUpdateIncidentStatus}
            getIncidentTypeIcon={getIncidentTypeIcon}
            getStatusColor={getStatusColor}
            getPriorityColor={getPriorityColor}
            onBack={() => setCurrentView('dashboard')}
          />
        )}

        {currentView === 'today-incidents' && !isStoreUser && (
          <FilteredIncidents 
            incidents={todayIncidents}
            title="Bugünkü Olaylar"
            subtitle={`${todayIncidents.length} olay bugün rapor edildi`}
            onUpdateStatus={handleUpdateIncidentStatus}
            getIncidentTypeIcon={getIncidentTypeIcon}
            getStatusColor={getStatusColor}
            getPriorityColor={getPriorityColor}
            onBack={() => setCurrentView('dashboard')}
          />
        )}

        {currentView === 'active-users' && !isStoreUser && (
          <ActiveUsersList 
            users={activeUsers}
            currentUser={user}
            getRoleDisplayName={getRoleDisplayName}
            onBack={() => setCurrentView('dashboard')}
          />
        )}

        {currentView === 'response-stats' && !isStoreUser && (
          <ResponseStats 
            incidents={incidents}
            onBack={() => setCurrentView('dashboard')}
          />
        )}

        {currentView === 'revenue-report' && hasRevenueAccess && (
          <RevenueReporting 
            onAddRevenue={addRevenue}
            currentUser={user}
            onBack={() => setCurrentView('dashboard')}
          />
        )}

        {currentView === 'revenue-reports' && hasRevenueAccess && (
          <RevenueReports 
            revenues={revenues}
            currentUser={user}
            onBack={() => setCurrentView('dashboard')}
          />
        )}

        {currentView === 'revenue-analytics' && hasRevenueAccess && (
          <RevenueAnalytics 
            revenues={revenues}
            targets={targets}
            currentUser={user}
            onBack={() => setCurrentView('dashboard')}
            onSetTargets={() => setCurrentView('revenue-targets')}
          />
        )}

        {currentView === 'revenue-targets' && hasRevenueAccess && (
          <RevenueTargets 
            targets={targets}
            onAddTarget={addTarget}
            onUpdateTarget={updateTarget}
            onDeleteTarget={deleteTarget}
            currentUser={user}
            onBack={() => setCurrentView('revenue-analytics')}
          />
        )}

        {currentView === 'notifications' && hasAdminAccess && (
          <NotificationManager 
            onBack={() => setCurrentView('dashboard')}
            users={users}
            currentUser={user}
          />
        )}

        {currentView === 'escalation-rules' && hasAdminAccess && (
          <EscalationRulesManager 
            onBack={() => setCurrentView('dashboard')}
            currentUser={user}
          />
        )}
      </main>

      {/* Enhanced Bottom Navigation */}
      <nav className="fixed bottom-0 left-0 right-0 glass-morphism border-t shadow-xl-custom">
        <div className="flex justify-around py-3 px-2">
          <Button 
            variant={currentView === 'dashboard' ? 'default' : 'ghost'}
            onClick={() => setCurrentView('dashboard')}
            className={`flex-1 flex-col h-16 mx-1 rounded-2xl ${
              currentView === 'dashboard' 
                ? 'bg-gradient-to-t from-primary to-blue-700 text-white shadow-medium' 
                : 'hover:bg-primary/5'
            }`}
          >
            <Shield className={`h-6 w-6 ${
              currentView === 'dashboard' ? 'text-white' : ''
            }`} />
            <span className="text-xs mt-1 font-medium">Panel</span>
          </Button>
          
          {/* Hide announcements, report, incidents, and reports for store users */}
          {!isStoreUser && (
            <>
              <Button 
                variant={currentView === 'announcements' ? 'default' : 'ghost'}
                onClick={() => setCurrentView('announcements')}
                className={`flex-1 flex-col h-16 mx-1 rounded-2xl relative ${
                  currentView === 'announcements' 
                    ? 'bg-gradient-to-t from-blue-500 to-blue-600 text-white shadow-medium' 
                    : 'hover:bg-blue-50'
                }`}
              >
                <Megaphone className={`h-6 w-6 ${
                  currentView === 'announcements' ? 'text-white' : ''
                }`} />
                <span className="text-xs mt-1 font-medium">Duyurular</span>
                {unreadAnnouncements.length > 0 && (
                  <Badge variant="secondary" className="absolute -top-1 -right-1 h-6 w-6 p-0 text-xs bg-gradient-to-r from-blue-500 to-blue-600 text-white border-2 border-white shadow-soft">
                    {unreadAnnouncements.length}
                  </Badge>
                )}
              </Button>
              
              <Button 
                variant={currentView === 'report' ? 'default' : 'ghost'}
                onClick={() => setCurrentView('report')}
                className={`flex-1 flex-col h-16 mx-1 rounded-2xl ${
                  currentView === 'report' 
                    ? 'bg-gradient-to-t from-red-600 to-red-700 text-white shadow-medium' 
                    : 'bg-gradient-to-t from-red-50 to-white hover:from-red-100 hover:to-red-50'
                }`}
              >
                <Plus className={`h-6 w-6 ${
                  currentView === 'report' ? 'text-white' : 'text-red-600'
                }`} />
                <span className={`text-xs mt-1 font-medium ${
                  currentView === 'report' ? 'text-white' : 'text-red-600'
                }`}>Bildir</span>
              </Button>
              
              <Button 
                variant={currentView === 'incidents' ? 'default' : 'ghost'}
                onClick={() => setCurrentView('incidents')}
                className={`flex-1 flex-col h-16 mx-1 rounded-2xl relative ${
                  currentView === 'incidents' 
                    ? 'bg-gradient-to-t from-orange-500 to-orange-600 text-white shadow-medium' 
                    : 'hover:bg-orange-50'
                }`}
              >
                <AlertTriangle className={`h-6 w-6 ${
                  currentView === 'incidents' ? 'text-white' : ''
                }`} />
                <span className="text-xs mt-1 font-medium">Olaylar</span>
                {activeIncidents.length > 0 && (
                  <Badge variant="destructive" className="absolute -top-1 -right-1 h-6 w-6 p-0 text-xs border-2 border-white shadow-soft">
                    {activeIncidents.length}
                  </Badge>
                )}
              </Button>
            </>
          )}
          
          {hasRevenueAccess && (
            <Button 
              variant={['revenue-report', 'revenue-reports', 'revenue-analytics', 'revenue-targets'].includes(currentView) ? 'default' : 'ghost'}
              onClick={() => setCurrentView('revenue-analytics')}
              className={`flex-1 flex-col h-16 mx-1 rounded-2xl ${
                ['revenue-report', 'revenue-reports', 'revenue-analytics', 'revenue-targets'].includes(currentView)
                  ? 'bg-gradient-to-t from-green-500 to-green-600 text-white shadow-medium' 
                  : 'hover:bg-green-50'
              }`}
            >
              <DollarSign className={`h-6 w-6 ${
                ['revenue-report', 'revenue-reports', 'revenue-analytics', 'revenue-targets'].includes(currentView) ? 'text-white' : ''
              }`} />
              <span className="text-xs mt-1 font-medium">Ciro</span>
            </Button>
          )}

          {!isStoreUser && (
            <Button 
              variant={currentView === 'reports' ? 'default' : 'ghost'}
              onClick={() => setCurrentView('reports')}
              className={`flex-1 flex-col h-16 mx-1 rounded-2xl ${
                currentView === 'reports' 
                  ? 'bg-gradient-to-t from-purple-500 to-purple-600 text-white shadow-medium' 
                  : 'hover:bg-purple-50'
              }`}
            >
              <BarChart3 className={`h-6 w-6 ${
                currentView === 'reports' ? 'text-white' : ''
              }`} />
              <span className="text-xs mt-1 font-medium">Raporlar</span>
            </Button>
          )}

          {hasAdminAccess && (
            <Button 
              variant={currentView === 'admin' ? 'default' : 'ghost'}
              onClick={() => setCurrentView('admin')}
              className={`flex-1 flex-col h-16 mx-1 rounded-2xl ${
                currentView === 'admin' 
                  ? 'bg-gradient-to-t from-gray-600 to-gray-700 text-white shadow-medium' 
                  : 'hover:bg-gray-50'
              }`}
            >
              <Settings className={`h-6 w-6 ${
                currentView === 'admin' ? 'text-white' : ''
              }`} />
              <span className="text-xs mt-1 font-medium">Yönetim</span>
            </Button>
          )}
        </div>
      </nav>

      <div className="h-20"></div> {/* Spacer for bottom nav */}
    </div>
  );
}

export default function App() {
  return (
    <SupabaseAuthProvider>
      <MainApp />
    </SupabaseAuthProvider>
  );
}