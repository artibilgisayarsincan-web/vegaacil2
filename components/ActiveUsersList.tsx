import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Avatar, AvatarFallback } from './ui/avatar';
import { 
  ArrowLeft, Search, Users, Mail, Phone, Calendar, 
  Clock, Shield, User, Building, CheckCircle
} from 'lucide-react';
import type { UserData, AuthUser } from '../App';

interface ActiveUsersListProps {
  users: UserData[];
  currentUser: AuthUser;
  getRoleDisplayName: (role: UserData['role']) => string;
  onBack: () => void;
}

export function ActiveUsersList({ 
  users, 
  currentUser,
  getRoleDisplayName, 
  onBack 
}: ActiveUsersListProps) {
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState<string>('all');
  const [roleFilter, setRoleFilter] = useState<string>('all');

  const getTimeAgo = (date: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Az önce';
    if (diffMins < 60) return `${diffMins} dakika önce`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} saat önce`;
    const diffDays = Math.floor(diffHours / 24);
    if (diffDays === 1) return 'Dün';
    if (diffDays < 7) return `${diffDays} gün önce`;
    return date.toLocaleDateString('tr-TR');
  };

  const getRoleColor = (role: UserData['role']) => {
    switch (role) {
      case 'admin': return 'destructive';
      case 'manager': return 'default';
      case 'security': return 'secondary';
      case 'health': return 'outline';
      case 'technical': return 'secondary';
      case 'staff': return 'outline';
      default: return 'outline';
    }
  };

  const getOnlineStatus = (lastLogin?: Date) => {
    if (!lastLogin) return 'offline';
    const now = new Date();
    const diffMs = now.getTime() - lastLogin.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 5) return 'online';
    if (diffMins < 30) return 'away';
    return 'offline';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'online': return 'bg-green-500';
      case 'away': return 'bg-yellow-500';
      case 'offline': return 'bg-gray-400';
      default: return 'bg-gray-400';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'online': return 'Çevrimiçi';
      case 'away': return 'Uzakta';
      case 'offline': return 'Çevrimdışı';
      default: return 'Bilinmiyor';
    }
  };

  // Get unique departments and roles for filters
  const departments = [...new Set(users.map(user => user.department))];
  const roles = [...new Set(users.map(user => user.role))];

  // Filter users
  const filteredUsers = users.filter(user => {
    const matchesSearch = user.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         user.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         user.department.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesDepartment = departmentFilter === 'all' || user.department === departmentFilter;
    const matchesRole = roleFilter === 'all' || user.role === roleFilter;
    
    return matchesSearch && matchesDepartment && matchesRole;
  });

  // Sort users: online first, then by last login
  const sortedUsers = filteredUsers.sort((a, b) => {
    const statusA = getOnlineStatus(a.lastLogin);
    const statusB = getOnlineStatus(b.lastLogin);
    
    if (statusA === 'online' && statusB !== 'online') return -1;
    if (statusA !== 'online' && statusB === 'online') return 1;
    
    if (a.lastLogin && b.lastLogin) {
      return b.lastLogin.getTime() - a.lastLogin.getTime();
    }
    
    return 0;
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button 
          variant="ghost" 
          size="sm"
          onClick={onBack}
          className="p-2"
        >
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div className="flex-1">
          <h2 className="text-2xl font-semibold text-gray-900">Aktif Personel</h2>
          <p className="text-sm text-muted-foreground">
            {filteredUsers.length} aktif personel görüntüleniyor
          </p>
        </div>
      </div>

      {/* Search and Filters */}
      <div className="space-y-3">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Personel ara..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-10"
          />
        </div>
        
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Departman Filtresi" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tüm Departmanlar</SelectItem>
              {departments.map(dept => (
                <SelectItem key={dept} value={dept}>{dept}</SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={roleFilter} onValueChange={setRoleFilter}>
            <SelectTrigger>
              <SelectValue placeholder="Rol Filtresi" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tüm Roller</SelectItem>
              {roles.map(role => (
                <SelectItem key={role} value={role}>{getRoleDisplayName(role)}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {/* Online Status Summary */}
      <div className="grid grid-cols-3 gap-4">
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 bg-green-500 rounded-full"></div>
            <div>
              <p className="text-lg font-semibold text-green-700">
                {sortedUsers.filter(u => getOnlineStatus(u.lastLogin) === 'online').length}
              </p>
              <p className="text-sm text-green-600">Çevrimiçi</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 bg-yellow-500 rounded-full"></div>
            <div>
              <p className="text-lg font-semibold text-yellow-700">
                {sortedUsers.filter(u => getOnlineStatus(u.lastLogin) === 'away').length}
              </p>
              <p className="text-sm text-yellow-600">Uzakta</p>
            </div>
          </div>
        </Card>
        <Card className="p-4">
          <div className="flex items-center gap-3">
            <div className="w-3 h-3 bg-gray-400 rounded-full"></div>
            <div>
              <p className="text-lg font-semibold text-gray-700">
                {sortedUsers.filter(u => getOnlineStatus(u.lastLogin) === 'offline').length}
              </p>
              <p className="text-sm text-gray-600">Çevrimdışı</p>
            </div>
          </div>
        </Card>
      </div>

      {/* Results Summary */}
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {filteredUsers.length} personel bulundu
        </p>
        {(searchQuery || departmentFilter !== 'all' || roleFilter !== 'all') && (
          <Button 
            variant="ghost" 
            size="sm"
            onClick={() => {
              setSearchQuery('');
              setDepartmentFilter('all');
              setRoleFilter('all');
            }}
          >
            Filtreleri Temizle
          </Button>
        )}
      </div>

      {/* Users List */}
      <div className="space-y-4">
        {sortedUsers.length === 0 ? (
          <Card className="p-8 text-center">
            <div className="text-muted-foreground">
              <Users className="h-12 w-12 mx-auto mb-4 opacity-50" />
              <p>Aradığınız kriterlere uygun personel bulunamadı.</p>
            </div>
          </Card>
        ) : (
          sortedUsers.map((user) => {
            const onlineStatus = getOnlineStatus(user.lastLogin);
            const isCurrentUser = user.id === currentUser.id;
            
            return (
              <Card key={user.id} className="hover:shadow-lg transition-shadow duration-200">
                <CardContent className="p-4">
                  <div className="flex items-start gap-4">
                    {/* Avatar */}
                    <div className="relative">
                      <Avatar className="h-12 w-12">
                        <AvatarFallback className="bg-primary text-primary-foreground">
                          {user.name.split(' ').map(n => n[0]).join('').toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className={`absolute -bottom-1 -right-1 w-4 h-4 rounded-full border-2 border-white ${getStatusColor(onlineStatus)}`}></div>
                      {isCurrentUser && (
                        <div className="absolute -top-1 -right-1 w-4 h-4 bg-blue-500 rounded-full flex items-center justify-center">
                          <CheckCircle className="h-2 w-2 text-white" />
                        </div>
                      )}
                    </div>

                    {/* User Info */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 mb-1">
                        <h3 className="font-medium text-gray-900 truncate">
                          {user.name}
                          {isCurrentUser && (
                            <span className="text-sm text-blue-600 ml-2">(Siz)</span>
                          )}
                        </h3>
                        <Badge variant={getRoleColor(user.role) as any} className="text-xs">
                          {getRoleDisplayName(user.role)}
                        </Badge>
                      </div>
                      
                      <div className="space-y-1 text-sm text-gray-600">
                        <div className="flex items-center gap-2">
                          <Mail className="h-4 w-4" />
                          <span className="truncate">{user.email}</span>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Building className="h-4 w-4" />
                          <span>{user.department}</span>
                        </div>
                        
                        {user.phone && (
                          <div className="flex items-center gap-2">
                            <Phone className="h-4 w-4" />
                            <span>{user.phone}</span>
                          </div>
                        )}
                        
                        <div className="flex items-center gap-2">
                          <Clock className="h-4 w-4" />
                          <span className="flex items-center gap-2">
                            <div className={`w-2 h-2 rounded-full ${getStatusColor(onlineStatus)}`}></div>
                            {getStatusLabel(onlineStatus)}
                            {user.lastLogin && (
                              <span className="text-gray-500">
                                • Son giriş: {getTimeAgo(user.lastLogin)}
                              </span>
                            )}
                          </span>
                        </div>
                        
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4" />
                          <span>Kayıt: {user.createdAt.toLocaleDateString('tr-TR')}</span>
                        </div>
                      </div>

                      {/* Permissions */}
                      {user.permissions.length > 0 && (
                        <div className="mt-3 flex flex-wrap gap-1">
                          {user.permissions.slice(0, 3).map((permission) => (
                            <Badge key={permission} variant="outline" className="text-xs">
                              <Shield className="h-3 w-3 mr-1" />
                              {permission.replace('_', ' ')}
                            </Badge>
                          ))}
                          {user.permissions.length > 3 && (
                            <Badge variant="outline" className="text-xs">
                              +{user.permissions.length - 3} daha
                            </Badge>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}