import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from './ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Textarea } from './ui/textarea';
import { Checkbox } from './ui/checkbox';
import { Switch } from './ui/switch';
import { 
  Users, UserPlus, Edit3, Trash2, Shield, Building, 
  Settings, Eye, EyeOff, Clock, Mail, Phone, Search,
  Filter, Plus, CheckCircle, XCircle, Crown, Megaphone,
  AlertTriangle, Info, User, ToggleLeft, ToggleRight,
  Zap, DollarSign, BarChart3, Bell
} from 'lucide-react';
import type { UserData, Announcement } from '../App';

interface AdminPanelProps {
  users: UserData[];
  currentUser: UserData;
  announcements: Announcement[];
  onAddUser: (user: Omit<UserData, 'id' | 'createdAt'>) => void;
  onUpdateUser: (id: string, updates: Partial<UserData>) => void;
  onDeleteUser: (id: string) => void;
  onAddAnnouncement: (announcement: Omit<Announcement, 'id' | 'createdAt'>) => void;
  onUpdateAnnouncement: (id: string, updates: Partial<Announcement>) => void;
  onDeleteAnnouncement: (id: string) => void;
}

const roleLabels = {
  admin: 'Yönetici',
  manager: 'Müdür',
  security: 'Güvenlik',
  health: 'Sağlık',
  technical: 'Teknik',
  staff: 'Personel',
  store: 'Mağaza'
};

const departmentLabels = {
  'Güvenlik': 'Güvenlik',
  'Sağlık': 'Sağlık',
  'Teknik': 'Teknik',
  'İşletme': 'İşletme',
  'Temizlik': 'Temizlik',
  'Restoran': 'Restoran',
  'Mağaza': 'Mağaza Yönetimi'
};

const allPermissions = [
  { id: 'read_incidents', label: 'Olayları Görüntüleme', category: 'incidents' },
  { id: 'write_incidents', label: 'Olay Bildirimi', category: 'incidents' },
  { id: 'manage_incidents', label: 'Olay Yönetimi', category: 'incidents' },
  { id: 'view_reports', label: 'Rapor Görüntüleme', category: 'reports' },
  { id: 'manage_users', label: 'Kullanıcı Yönetimi', category: 'admin' },
  { id: 'admin_access', label: 'Yönetici Erişimi', category: 'admin' },
  { id: 'assign_staff', label: 'Personel Atama', category: 'management' },
  { id: 'health_response', label: 'Sağlık Müdahalesi', category: 'response' },
  { id: 'security_response', label: 'Güvenlik Müdahalesi', category: 'response' },
  { id: 'technical_response', label: 'Teknik Müdahale', category: 'response' },
  { id: 'revenue_access', label: 'Ciro Bilgisi Erişimi', category: 'revenue' },
  { id: 'revenue_report', label: 'Ciro Bildirimi', category: 'revenue' },
  { id: 'revenue_view', label: 'Ciro Raporları Görüntüleme', category: 'revenue' },
  { id: 'announcements_read', label: 'Duyuruları Görüntüleme', category: 'announcements' },
  { id: 'announcements_manage', label: 'Duyuru Yönetimi', category: 'announcements' }
];

// Sistem geneli özellik kontrolleri
const systemFeatures = [
  { id: 'incidents_module', label: 'Olay Yönetimi Modülü', description: 'Kullanıcılar olay bildirebilir ve takip edebilir', icon: AlertTriangle },
  { id: 'announcements_module', label: 'Duyuru Modülü', description: 'Kullanıcılar duyuruları görüntüleyebilir', icon: Megaphone },
  { id: 'revenue_module', label: 'Ciro Modülü', description: 'Mağazalar ciro bildirebilir ve raporları görüntüleyebilir', icon: DollarSign },
  { id: 'reports_module', label: 'Rapor Modülü', description: 'İstatistiksel raporlar ve analizler', icon: BarChart3 },
  { id: 'user_profile', label: 'Kullanıcı Profili', description: 'Kullanıcılar profillerini görüntüleyebilir ve düzenleyebilir', icon: User },
  { id: 'push_notifications', label: 'Push Bildirimleri', description: 'Anlık bildirimler ve uyarılar', icon: Bell }
];

export function AdminPanel({ users, currentUser, announcements, onAddUser, onUpdateUser, onDeleteUser, onAddAnnouncement, onUpdateAnnouncement, onDeleteAnnouncement }: AdminPanelProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [roleFilter, setRoleFilter] = useState<string>('all');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedUser, setSelectedUser] = useState<UserData | null>(null);
  const [isAddUserOpen, setIsAddUserOpen] = useState(false);
  const [isEditUserOpen, setIsEditUserOpen] = useState(false);
  
  // Announcement states
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
  const [isAddAnnouncementOpen, setIsAddAnnouncementOpen] = useState(false);
  const [isEditAnnouncementOpen, setIsEditAnnouncementOpen] = useState(false);

  const [newUser, setNewUser] = useState({
    name: '',
    email: '',
    role: 'staff' as UserData['role'],
    department: '',
    storeName: '',
    permissions: [] as string[],
    isActive: true,
    temporaryPassword: '',
    phone: '',
    kvkkConsent: true
  });

  // System feature management states
  const [systemSettings, setSystemSettings] = useState({
    incidents_module: true,
    announcements_module: true,
    revenue_module: true,
    reports_module: true,
    user_profile: true,
    push_notifications: true
  });

  const [editUser, setEditUser] = useState<Partial<UserData>>({});

  const [newAnnouncement, setNewAnnouncement] = useState({
    title: '',
    content: '',
    author: `${currentUser?.name || 'Bilinmeyen'} - ${currentUser?.department || 'Bilinmeyen'}`,
    priority: 'normal' as Announcement['priority'],
    isActive: true
  });

  const [editAnnouncement, setEditAnnouncement] = useState<Partial<Announcement>>({});

  // Filter users
  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    const matchesDepartment = departmentFilter === 'all' || user.department === departmentFilter;
    const matchesStatus = statusFilter === 'all' || 
                         (statusFilter === 'active' && user.isActive) ||
                         (statusFilter === 'inactive' && !user.isActive);
    
    return matchesSearch && matchesRole && matchesDepartment && matchesStatus;
  });

  // Statistics
  const totalUsers = users.length;
  const activeUsers = users.filter(u => u.isActive).length;
  const adminUsers = users.filter(u => u.role === 'admin').length;
  const storeUsers = users.filter(u => u.role === 'store').length;
  const departments = [...new Set(users.map(u => u.department))];

  // Safe date formatting helper
  const formatDate = (date: Date | string) => {
    try {
      const dateObj = date instanceof Date ? date : new Date(date);
      if (isNaN(dateObj.getTime())) {
        return 'Tarih bilinmiyor';
      }
      return dateObj.toLocaleDateString('tr-TR');
    } catch (error) {
      return 'Tarih bilinmiyor';
    }
  };

  const getTimeAgo = (date: Date | string) => {
    // Safely handle both Date objects and strings
    const dateObj = date instanceof Date ? date : new Date(date);
    
    // Check if the date is valid
    if (isNaN(dateObj.getTime())) {
      return 'Tarih bilinmiyor';
    }
    
    const now = new Date();
    const diffMs = now.getTime() - dateObj.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Az önce';
    if (diffMins < 60) return `${diffMins} dakika önce`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} saat önce`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} gün önce`;
  };

  // Otomatik geçici parola oluştur
  const generateTemporaryPassword = () => {
    const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
    let result = '';
    for (let i = 0; i < 8; i++) {
      result += chars.charAt(Math.floor(Math.random() * chars.length));
    }
    return result;
  };

  const handleAddUser = () => {
    if (!newUser.name || !newUser.email || !newUser.department) {
      alert('Lütfen tüm zorunlu alanları doldurun');
      return;
    }
    
    if (newUser.role === 'store' && !newUser.storeName) {
      alert('Mağaza kullanıcıları için mağaza adı gereklidir');
      return;
    }
    
    // Geçici parola oluştur
    const temporaryPassword = generateTemporaryPassword();
    
    // Set default permissions based on role
    let defaultPermissions = [...newUser.permissions];
    
    // Add role-specific permissions
    if (newUser.role === 'store') {
      // Store users get revenue permissions by default
      const revenuePermissions = ['revenue_access', 'revenue_report', 'revenue_view'];
      defaultPermissions = [...new Set([...defaultPermissions, ...revenuePermissions])];
    } else if (newUser.role === 'manager') {
      // Managers get revenue permissions + incident management
      const managerPermissions = ['revenue_access', 'revenue_view', 'read_incidents', 'view_reports', 'manage_incidents'];
      defaultPermissions = [...new Set([...defaultPermissions, ...managerPermissions])];
    } else if (newUser.role === 'admin') {
      // Admins get all permissions
      defaultPermissions = allPermissions.map(p => p.id);
    }
    
    onAddUser({
      ...newUser,
      permissions: defaultPermissions,
      temporaryPassword,
      requiresPasswordChange: true
    });
    
    // Başarı mesajında geçici parolayı göster
    alert(`Kullanıcı başarıyla eklendi!\\n\\nGeçici Parola: ${temporaryPassword}\\n\\nBu parolayı kullanıcıya güvenli bir şekilde iletin. İlk girişte parola değiştirmesi gerekecektir.`);
    
    setNewUser({
      name: '',
      email: '',
      role: 'staff',
      department: '',
      storeName: '',
      permissions: [],
      isActive: true,
      temporaryPassword: '',
      phone: '',
      kvkkConsent: true
    });
    setIsAddUserOpen(false);
  };

  const handleEditUser = () => {
    if (selectedUser) {
      onUpdateUser(selectedUser.id, editUser);
      setIsEditUserOpen(false);
      setSelectedUser(null);
      setEditUser({});
    }
  };

  const openEditDialog = (user: UserData) => {
    setSelectedUser(user);
    setEditUser({
      name: user.name,
      email: user.email,
      role: user.role,
      department: user.department,
      storeName: user.storeName || '',
      permissions: [...user.permissions],
      isActive: user.isActive
    });
    setIsEditUserOpen(true);
  };

  const updatePermissions = (permissionId: string, checked: boolean, isEdit = false) => {
    if (isEdit) {
      setEditUser(prev => ({
        ...prev,
        permissions: checked 
          ? [...(prev.permissions || []), permissionId]
          : (prev.permissions || []).filter(p => p !== permissionId)
      }));
    } else {
      setNewUser(prev => ({
        ...prev,
        permissions: checked 
          ? [...prev.permissions, permissionId]
          : prev.permissions.filter(p => p !== permissionId)
      }));
    }
  };

  const handleAddAnnouncement = () => {
    if (!newAnnouncement.title || !newAnnouncement.content) {
      alert('Lütfen tüm zorunlu alanları doldurun');
      return;
    }
    
    onAddAnnouncement({
      ...newAnnouncement,
      author: `${currentUser?.name || 'Bilinmeyen'} - ${currentUser?.department || 'Bilinmeyen'}`
    });
    
    setNewAnnouncement({
      title: '',
      content: '',
      author: `${currentUser?.name || 'Bilinmeyen'} - ${currentUser?.department || 'Bilinmeyen'}`,
      priority: 'normal',
      isActive: true
    });
    setIsAddAnnouncementOpen(false);
  };

  const handleEditAnnouncement = () => {
    if (selectedAnnouncement) {
      onUpdateAnnouncement(selectedAnnouncement.id, editAnnouncement);
      setIsEditAnnouncementOpen(false);
      setSelectedAnnouncement(null);
      setEditAnnouncement({});
    }
  };

  const openEditAnnouncementDialog = (announcement: Announcement) => {
    setSelectedAnnouncement(announcement);
    setEditAnnouncement({
      title: announcement.title,
      content: announcement.content,
      priority: announcement.priority,
      isActive: announcement.isActive
    });
    setIsEditAnnouncementOpen(true);
  };

  const handleFeatureToggle = (featureId: string, enabled: boolean) => {
    setSystemSettings(prev => ({
      ...prev,
      [featureId]: enabled
    }));
    
    // Here you would typically save to backend/localStorage
    console.log(`Feature ${featureId} ${enabled ? 'enabled' : 'disabled'}`);
  };

  const getRoleColor = (role: UserData['role']) => {
    switch (role) {
      case 'admin': return 'destructive';
      case 'manager': return 'default';
      case 'security': return 'secondary';
      case 'health': return 'outline';
      case 'technical': return 'secondary';
      case 'staff': return 'outline';
      case 'store': return 'default';
      default: return 'outline';
    }
  };

  const getPriorityColor = (priority: Announcement['priority']) => {
    switch (priority) {
      case 'urgent': return 'destructive';
      case 'high': return 'default';
      case 'normal': return 'secondary';
      default: return 'secondary';
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Shield className="h-5 w-5" />
            Yönetici Paneli
          </CardTitle>
        </CardHeader>
      </Card>

      <Tabs defaultValue="users" className="space-y-4">
        <TabsList className="grid w-full grid-cols-5">
          <TabsTrigger value="users">Kullanıcılar</TabsTrigger>
          <TabsTrigger value="announcements">Duyurular</TabsTrigger>
          <TabsTrigger value="features">Özellikler</TabsTrigger>
          <TabsTrigger value="roles">Roller</TabsTrigger>
          <TabsTrigger value="stats">İstatistikler</TabsTrigger>
        </TabsList>

        {/* Users Tab */}
        <TabsContent value="users" className="space-y-4">
          {/* User Management Stats */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <Card className="p-4">
              <div className="flex items-center gap-2">
                <Users className="h-6 w-6 text-blue-500" />
                <div>
                  <p className="text-xl font-semibold">{totalUsers}</p>
                  <p className="text-sm text-muted-foreground">Toplam Kullanıcı</p>
                </div>
              </div>
            </Card>
            
            <Card className="p-4">
              <div className="flex items-center gap-2">
                <CheckCircle className="h-6 w-6 text-green-500" />
                <div>
                  <p className="text-xl font-semibold">{activeUsers}</p>
                  <p className="text-sm text-muted-foreground">Aktif Kullanıcı</p>
                </div>
              </div>
            </Card>
            
            <Card className="p-4">
              <div className="flex items-center gap-2">
                <Crown className="h-6 w-6 text-purple-500" />
                <div>
                  <p className="text-xl font-semibold">{adminUsers}</p>
                  <p className="text-sm text-muted-foreground">Yönetici</p>
                </div>
              </div>
            </Card>
            
            <Card className="p-4">
              <div className="flex items-center gap-2">
                <Building className="h-6 w-6 text-orange-500" />
                <div>
                  <p className="text-xl font-semibold">{storeUsers}</p>
                  <p className="text-sm text-muted-foreground">Mağaza</p>
                </div>
              </div>
            </Card>
          </div>

          {/* Add User Button */}
          <Dialog open={isAddUserOpen} onOpenChange={setIsAddUserOpen}>
            <DialogTrigger asChild>
              <Button className="w-full">
                <UserPlus className="h-4 w-4 mr-2" />
                Yeni Kullanıcı Ekle
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Yeni Kullanıcı Ekle</DialogTitle>
                <DialogDescription>
                  Sisteme yeni kullanıcı ekleyin ve rolünü ve yetkilerini belirleyin.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="name">Ad Soyad *</Label>
                  <Input
                    id="name"
                    value={newUser.name}
                    onChange={(e) => setNewUser(prev => ({ ...prev, name: e.target.value }))}
                    placeholder="Kullanıcı adı"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="email">E-posta *</Label>
                  <Input
                    id="email"
                    type="email"
                    value={newUser.email}
                    onChange={(e) => setNewUser(prev => ({ ...prev, email: e.target.value }))}
                    placeholder="kullanici@avm.com"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Rol</Label>
                  <Select value={newUser.role} onValueChange={(value) => setNewUser(prev => ({ ...prev, role: value as UserData['role'] }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(roleLabels).map(([key, label]) => (
                        <SelectItem key={key} value={key}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <Label>Departman *</Label>
                  <Select value={newUser.department} onValueChange={(value) => setNewUser(prev => ({ ...prev, department: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Departman seçin" />
                    </SelectTrigger>
                    <SelectContent>
                      {Object.entries(departmentLabels).map(([key, label]) => (
                        <SelectItem key={key} value={key}>{label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {/* Mağaza adı alanı - sadece store rolü için */}
                {newUser.role === 'store' && (
                  <div className="space-y-2">
                    <Label htmlFor="storeName">Mağaza Adı *</Label>
                    <Input
                      id="storeName"
                      value={newUser.storeName}
                      onChange={(e) => setNewUser(prev => ({ ...prev, storeName: e.target.value }))}
                      placeholder="Mağaza adını girin"
                    />
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Yetkiler</Label>
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {allPermissions.map((permission) => (
                      <div key={permission.id} className="flex items-center space-x-2">
                        <Checkbox
                          id={permission.id}
                          checked={newUser.permissions.includes(permission.id)}
                          onCheckedChange={(checked) => updatePermissions(permission.id, checked as boolean)}
                        />
                        <Label htmlFor={permission.id} className="text-sm">{permission.label}</Label>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button onClick={handleAddUser} className="flex-1">
                    Kullanıcı Ekle
                  </Button>
                  <Button variant="outline" onClick={() => setIsAddUserOpen(false)}>
                    İptal
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* Filters */}
          <Card>
            <CardContent className="p-4 space-y-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Kullanıcı ara..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="pl-10"
                />
              </div>
              
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <Select value={roleFilter} onValueChange={setRoleFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Rol filtresi" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tüm Roller</SelectItem>
                    {Object.entries(roleLabels).map(([key, label]) => (
                      <SelectItem key={key} value={key}>{label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Departman filtresi" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tüm Departmanlar</SelectItem>
                    {departments.map((dept) => (
                      <SelectItem key={dept} value={dept}>{dept}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>

                <Select value={statusFilter} onValueChange={setStatusFilter}>
                  <SelectTrigger>
                    <SelectValue placeholder="Durum filtresi" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">Tüm Durumlar</SelectItem>
                    <SelectItem value="active">Aktif</SelectItem>
                    <SelectItem value="inactive">Pasif</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </CardContent>
          </Card>

          {/* Users List */}
          <div className="space-y-3">
            {filteredUsers.map((user) => (
              <Card key={user.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary/10 rounded-full flex items-center justify-center">
                        <Users className="h-5 w-5" />
                      </div>
                      <div>
                        <h3 className="font-medium">{user.name}</h3>
                        <p className="text-sm text-muted-foreground">{user.email}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {user.isActive ? (
                        <CheckCircle className="h-4 w-4 text-green-500" />
                      ) : (
                        <XCircle className="h-4 w-4 text-red-500" />
                      )}
                    </div>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-3">
                    <Badge variant={getRoleColor(user.role) as any}>
                      {roleLabels[user.role]}
                    </Badge>
                    <Badge variant="outline">{user.department}</Badge>
                    {user.storeName && (
                      <Badge variant="secondary" className="bg-green-100 text-green-800">
                        {user.storeName}
                      </Badge>
                    )}
                    <Badge variant="secondary">{user.permissions.length} yetki</Badge>
                    {user.requiresPasswordChange && (
                      <Badge variant="destructive" className="text-xs">
                        Parola Değiştirmeli
                      </Badge>
                    )}
                  </div>

                  <div className="text-xs text-muted-foreground mb-3">
                    <p>Kayıt: {formatDate(user.createdAt)}</p>
                    {user.lastLogin && (
                      <p>Son giriş: {getTimeAgo(user.lastLogin)}</p>
                    )}
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditDialog(user)}
                      className="flex-1"
                    >
                      <Edit3 className="h-3 w-3 mr-1" />
                      Düzenle
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onUpdateUser(user.id, { isActive: !user.isActive })}
                    >
                      {user.isActive ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                    </Button>

                    {user.id !== currentUser.id && (
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="outline" size="sm" className="text-red-600">
                            <Trash2 className="h-3 w-3" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Kullanıcıyı Sil</AlertDialogTitle>
                            <AlertDialogDescription>
                              {user.name} kullanıcısını silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>İptal</AlertDialogCancel>
                            <AlertDialogAction onClick={() => onDeleteUser(user.id)}>
                              Sil
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    )}
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Edit User Dialog */}
          <Dialog open={isEditUserOpen} onOpenChange={setIsEditUserOpen}>
            <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Kullanıcı Düzenle</DialogTitle>
                <DialogDescription>
                  Kullanıcı bilgilerini, rolünü ve yetkilerini düzenleyin.
                </DialogDescription>
              </DialogHeader>
              {selectedUser && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-name">Ad Soyad</Label>
                    <Input
                      id="edit-name"
                      value={editUser.name || ''}
                      onChange={(e) => setEditUser(prev => ({ ...prev, name: e.target.value }))}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="edit-email">E-posta</Label>
                    <Input
                      id="edit-email"
                      type="email"
                      value={editUser.email || ''}
                      onChange={(e) => setEditUser(prev => ({ ...prev, email: e.target.value }))}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Rol</Label>
                    <Select value={editUser.role} onValueChange={(value) => setEditUser(prev => ({ ...prev, role: value as UserData['role'] }))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(roleLabels).map(([key, label]) => (
                          <SelectItem key={key} value={key}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Departman</Label>
                    <Select value={editUser.department} onValueChange={(value) => setEditUser(prev => ({ ...prev, department: value }))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(departmentLabels).map(([key, label]) => (
                          <SelectItem key={key} value={key}>{label}</SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Mağaza adı alanı - sadece store rolü için */}
                  {editUser.role === 'store' && (
                    <div className="space-y-2">
                      <Label htmlFor="edit-storeName">Mağaza Adı</Label>
                      <Input
                        id="edit-storeName"
                        value={editUser.storeName || ''}
                        onChange={(e) => setEditUser(prev => ({ ...prev, storeName: e.target.value }))}
                        placeholder="Mağaza adını girin"
                      />
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label>Yetkiler</Label>
                    <div className="space-y-2 max-h-32 overflow-y-auto">
                      {allPermissions.map((permission) => (
                        <div key={permission.id} className="flex items-center space-x-2">
                          <Checkbox
                            id={`edit-${permission.id}`}
                            checked={editUser.permissions?.includes(permission.id) || false}
                            onCheckedChange={(checked) => updatePermissions(permission.id, checked as boolean, true)}
                          />
                          <Label htmlFor={`edit-${permission.id}`} className="text-sm">{permission.label}</Label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="edit-active"
                      checked={editUser.isActive !== false}
                      onCheckedChange={(checked) => setEditUser(prev => ({ ...prev, isActive: checked }))}
                    />
                    <Label htmlFor="edit-active">Aktif kullanıcı</Label>
                  </div>

                  <div className="flex gap-2">
                    <Button onClick={handleEditUser} className="flex-1">
                      Güncelle
                    </Button>
                    <Button variant="outline" onClick={() => setIsEditUserOpen(false)}>
                      İptal
                    </Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </TabsContent>

        {/* Features Tab */}
        <TabsContent value="features" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Settings className="h-5 w-5" />
                Sistem Özellik Yönetimi
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Tüm kullanıcılar için sistemin hangi özelliklerinin aktif olacağını yönetin.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {systemFeatures.map((feature) => {
                const IconComponent = feature.icon;
                return (
                  <div key={feature.id} className="flex items-center justify-between p-4 border rounded-lg">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                        <IconComponent className="h-5 w-5 text-primary" />
                      </div>
                      <div>
                        <h3 className="font-medium">{feature.label}</h3>
                        <p className="text-sm text-muted-foreground">{feature.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Switch
                        checked={systemSettings[feature.id as keyof typeof systemSettings]}
                        onCheckedChange={(checked) => handleFeatureToggle(feature.id, checked)}
                      />
                      <Badge variant={systemSettings[feature.id as keyof typeof systemSettings] ? "default" : "secondary"}>
                        {systemSettings[feature.id as keyof typeof systemSettings] ? "Aktif" : "Pasif"}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* User Permission Templates */}
          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <User className="h-5 w-5" />
                Kullanıcı Yetki Şablonları
              </CardTitle>
              <p className="text-sm text-muted-foreground">
                Rol bazında varsayılan yetki şablonlarını yönetin.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries(roleLabels).map(([roleKey, roleLabel]) => {
                const roleUsers = users.filter(u => u.role === roleKey);
                const hasUsers = roleUsers.length > 0;
                
                return (
                  <div key={roleKey} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-2">
                        <Badge variant={getRoleColor(roleKey as UserData['role']) as any}>
                          {roleLabel}
                        </Badge>
                        <span className="text-sm text-muted-foreground">
                          ({roleUsers.length} kullanıcı)
                        </span>
                      </div>
                      {hasUsers && (
                        <Button 
                          variant="outline" 
                          size="sm"
                          onClick={() => {
                            // Apply permissions to all users with this role
                            const permissionsToApply = roleKey === 'admin' 
                              ? allPermissions.map(p => p.id)
                              : roleKey === 'manager'
                              ? ['revenue_access', 'revenue_view', 'read_incidents', 'view_reports', 'manage_incidents']
                              : roleKey === 'store'
                              ? ['revenue_access', 'revenue_report', 'revenue_view']
                              : ['read_incidents', 'write_incidents'];
                            
                            roleUsers.forEach(user => {
                              onUpdateUser(user.id, { permissions: permissionsToApply });
                            });
                          }}
                        >
                          Şablonu Uygula
                        </Button>
                      )}
                    </div>
                    <div className="text-sm text-muted-foreground">
                      {roleKey === 'admin' && 'Tüm sistem yetkilerine sahip'}
                      {roleKey === 'manager' && 'Olay yönetimi ve ciro raporları'}
                      {roleKey === 'store' && 'Sadece ciro bildirimi ve görüntüleme'}
                      {roleKey === 'security' && 'Güvenlik olayları ve müdahale'}
                      {roleKey === 'health' && 'Sağlık olayları ve müdahale'}
                      {roleKey === 'technical' && 'Teknik olaylar ve müdahale'}
                      {roleKey === 'staff' && 'Temel olay görüntüleme ve bildirim'}
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Announcements Tab */}
        <TabsContent value="announcements" className="space-y-4">
          {/* Add Announcement Button */}
          <Dialog open={isAddAnnouncementOpen} onOpenChange={setIsAddAnnouncementOpen}>
            <DialogTrigger asChild>
              <Button className="w-full">
                <Plus className="h-4 w-4 mr-2" />
                Yeni Duyuru Ekle
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Yeni Duyuru Ekle</DialogTitle>
                <DialogDescription>
                  Sisteme yeni duyuru ekleyin ve öncelik seviyesini belirleyin.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="title">Başlık *</Label>
                  <Input
                    id="title"
                    value={newAnnouncement.title}
                    onChange={(e) => setNewAnnouncement(prev => ({ ...prev, title: e.target.value }))}
                    placeholder="Duyuru başlığı"
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="content">İçerik *</Label>
                  <Textarea
                    id="content"
                    value={newAnnouncement.content}
                    onChange={(e) => setNewAnnouncement(prev => ({ ...prev, content: e.target.value }))}
                    placeholder="Duyuru içeriği"
                    rows={4}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label>Öncelik</Label>
                  <Select value={newAnnouncement.priority} onValueChange={(value) => setNewAnnouncement(prev => ({ ...prev, priority: value as Announcement['priority'] }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="high">Yüksek</SelectItem>
                      <SelectItem value="urgent">Acil</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="flex items-center space-x-2">
                  <Switch
                    id="active"
                    checked={newAnnouncement.isActive}
                    onCheckedChange={(checked) => setNewAnnouncement(prev => ({ ...prev, isActive: checked }))}
                  />
                  <Label htmlFor="active">Aktif duyuru</Label>
                </div>

                <div className="flex gap-2">
                  <Button onClick={handleAddAnnouncement} className="flex-1">
                    Duyuru Ekle
                  </Button>
                  <Button variant="outline" onClick={() => setIsAddAnnouncementOpen(false)}>
                    İptal
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>

          {/* Announcements List */}
          <div className="space-y-3">
            {announcements.map((announcement) => (
              <Card key={announcement.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex-1">
                      <div className="flex items-center gap-2 mb-2">
                        <h3 className="font-medium">{announcement.title}</h3>
                        <Badge variant={getPriorityColor(announcement.priority) as any}>
                          {announcement.priority === 'urgent' ? 'Acil' : 
                           announcement.priority === 'high' ? 'Yüksek' : 'Normal'}
                        </Badge>
                        <Badge variant={announcement.isActive ? "default" : "secondary"}>
                          {announcement.isActive ? "Aktif" : "Pasif"}
                        </Badge>
                      </div>
                      <p className="text-sm text-muted-foreground mb-2">{announcement.content}</p>
                      <p className="text-xs text-muted-foreground">
                        {announcement.author} - {formatDate(announcement.createdAt)}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openEditAnnouncementDialog(announcement)}
                      className="flex-1"
                    >
                      <Edit3 className="h-3 w-3 mr-1" />
                      Düzenle
                    </Button>
                    
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => onUpdateAnnouncement(announcement.id, { isActive: !announcement.isActive })}
                    >
                      {announcement.isActive ? <EyeOff className="h-3 w-3" /> : <Eye className="h-3 w-3" />}
                    </Button>

                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button variant="outline" size="sm" className="text-red-600">
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>Duyuruyu Sil</AlertDialogTitle>
                          <AlertDialogDescription>
                            "{announcement.title}" duyurusunu silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel>İptal</AlertDialogCancel>
                          <AlertDialogAction onClick={() => onDeleteAnnouncement(announcement.id)}>
                            Sil
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Edit Announcement Dialog */}
          <Dialog open={isEditAnnouncementOpen} onOpenChange={setIsEditAnnouncementOpen}>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>Duyuru Düzenle</DialogTitle>
                <DialogDescription>
                  Duyuru bilgilerini ve öncelik seviyesini düzenleyin.
                </DialogDescription>
              </DialogHeader>
              {selectedAnnouncement && (
                <div className="space-y-4">
                  <div className="space-y-2">
                    <Label htmlFor="edit-title">Başlık</Label>
                    <Input
                      id="edit-title"
                      value={editAnnouncement.title || ''}
                      onChange={(e) => setEditAnnouncement(prev => ({ ...prev, title: e.target.value }))}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="edit-content">İçerik</Label>
                    <Textarea
                      id="edit-content"
                      value={editAnnouncement.content || ''}
                      onChange={(e) => setEditAnnouncement(prev => ({ ...prev, content: e.target.value }))}
                      rows={4}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Öncelik</Label>
                    <Select value={editAnnouncement.priority} onValueChange={(value) => setEditAnnouncement(prev => ({ ...prev, priority: value as Announcement['priority'] }))}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="normal">Normal</SelectItem>
                        <SelectItem value="high">Yüksek</SelectItem>
                        <SelectItem value="urgent">Acil</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="flex items-center space-x-2">
                    <Switch
                      id="edit-announcement-active"
                      checked={editAnnouncement.isActive !== false}
                      onCheckedChange={(checked) => setEditAnnouncement(prev => ({ ...prev, isActive: checked }))}
                    />
                    <Label htmlFor="edit-announcement-active">Aktif duyuru</Label>
                  </div>

                  <div className="flex gap-2">
                    <Button onClick={handleEditAnnouncement} className="flex-1">
                      Güncelle
                    </Button>
                    <Button variant="outline" onClick={() => setIsEditAnnouncementOpen(false)}>
                      İptal
                    </Button>
                  </div>
                </div>
              )}
            </DialogContent>
          </Dialog>
        </TabsContent>

        {/* Roles Tab */}
        <TabsContent value="roles" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>Rol Tanımları</CardTitle>
              <p className="text-sm text-muted-foreground">
                Sistemdeki roller ve varsayılan yetkileri görüntüleyin.
              </p>
            </CardHeader>
            <CardContent className="space-y-4">
              {Object.entries(roleLabels).map(([roleKey, roleLabel]) => {
                const roleUsers = users.filter(u => u.role === roleKey);
                
                return (
                  <div key={roleKey} className="border rounded-lg p-4">
                    <div className="flex items-center justify-between mb-3">
                      <div>
                        <Badge variant={getRoleColor(roleKey as UserData['role']) as any} className="mb-2">
                          {roleLabel}
                        </Badge>
                        <p className="text-sm text-muted-foreground">
                          {roleUsers.length} kullanıcı bu role sahip
                        </p>
                      </div>
                    </div>
                    
                    <div className="text-sm">
                      <p className="font-medium mb-2">Varsayılan Yetkiler:</p>
                      <div className="flex flex-wrap gap-1">
                        {roleKey === 'admin' && allPermissions.map(p => (
                          <Badge key={p.id} variant="outline" className="text-xs">{p.label}</Badge>
                        ))}
                        {roleKey === 'manager' && ['revenue_access', 'revenue_view', 'read_incidents', 'view_reports', 'manage_incidents'].map(permId => {
                          const perm = allPermissions.find(p => p.id === permId);
                          return perm && <Badge key={perm.id} variant="outline" className="text-xs">{perm.label}</Badge>
                        })}
                        {roleKey === 'store' && ['revenue_access', 'revenue_report', 'revenue_view'].map(permId => {
                          const perm = allPermissions.find(p => p.id === permId);
                          return perm && <Badge key={perm.id} variant="outline" className="text-xs">{perm.label}</Badge>
                        })}
                        {!['admin', 'manager', 'store'].includes(roleKey) && ['read_incidents', 'write_incidents'].map(permId => {
                          const perm = allPermissions.find(p => p.id === permId);
                          return perm && <Badge key={perm.id} variant="outline" className="text-xs">{perm.label}</Badge>
                        })}
                      </div>
                    </div>
                  </div>
                );
              })}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Stats Tab */}
        <TabsContent value="stats" className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Users className="h-5 w-5 text-blue-500" />
                <span className="font-medium">Kullanıcı İstatistikleri</span>
              </div>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Toplam:</span>
                  <span>{totalUsers}</span>
                </div>
                <div className="flex justify-between">
                  <span>Aktif:</span>
                  <span>{activeUsers}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pasif:</span>
                  <span>{totalUsers - activeUsers}</span>
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Crown className="h-5 w-5 text-purple-500" />
                <span className="font-medium">Rol Dağılımı</span>
              </div>
              <div className="space-y-1 text-sm">
                {Object.entries(roleLabels).map(([roleKey, roleLabel]) => {
                  const count = users.filter(u => u.role === roleKey).length;
                  return (
                    <div key={roleKey} className="flex justify-between">
                      <span>{roleLabel}:</span>
                      <span>{count}</span>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Building className="h-5 w-5 text-orange-500" />
                <span className="font-medium">Departman Dağılımı</span>
              </div>
              <div className="space-y-1 text-sm">
                {departments.map(dept => {
                  const count = users.filter(u => u.department === dept).length;
                  return (
                    <div key={dept} className="flex justify-between">
                      <span>{dept}:</span>
                      <span>{count}</span>
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Megaphone className="h-5 w-5 text-green-500" />
                <span className="font-medium">Duyuru İstatistikleri</span>
              </div>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Toplam:</span>
                  <span>{announcements.length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Aktif:</span>
                  <span>{announcements.filter(a => a.isActive).length}</span>
                </div>
                <div className="flex justify-between">
                  <span>Acil:</span>
                  <span>{announcements.filter(a => a.priority === 'urgent').length}</span>
                </div>
              </div>
            </Card>

            <Card className="p-4">
              <div className="flex items-center gap-2 mb-2">
                <Settings className="h-5 w-5 text-gray-500" />
                <span className="font-medium">Sistem Özellikleri</span>
              </div>
              <div className="space-y-1 text-sm">
                {systemFeatures.map(feature => (
                  <div key={feature.id} className="flex justify-between">
                    <span>{feature.label}:</span>
                    <Badge variant={systemSettings[feature.id as keyof typeof systemSettings] ? "default" : "secondary"} className="text-xs">
                      {systemSettings[feature.id as keyof typeof systemSettings] ? "Aktif" : "Pasif"}
                    </Badge>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </TabsContent>
      </Tabs>
    </div>
  );
}