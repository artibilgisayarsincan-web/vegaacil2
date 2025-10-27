import React, { useState, useEffect } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Switch } from './ui/switch';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Separator } from './ui/separator';
import { useNotifications } from '../hooks/useNotifications';
import { Bell, BellOff, Send, Users, Zap, AlertTriangle, CheckCircle, Settings, Smartphone, Computer, Globe } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface NotificationManagerProps {
  onBack?: () => void;
  users?: any[];
  currentUser?: any;
}

export function NotificationManager({ onBack, users = [], currentUser }: NotificationManagerProps) {
  const {
    permission,
    isSupported,
    pushToken,
    isLoading,
    registrationId,
    requestPermission,
    showNotification,
    sendNotification,
    simulateIncomingNotification,
    unregisterPushToken,
    isEnabled,
    canRequest
  } = useNotifications();

  const [testNotification, setTestNotification] = useState({
    title: 'Test Bildirimi',
    body: 'Bu bir test bildirimidir.',
    type: 'general',
    priority: 'normal' as 'low' | 'normal' | 'high' | 'critical'
  });

  const [bulkNotification, setBulkNotification] = useState({
    title: '',
    body: '',
    targetUsers: [] as string[],
    type: 'announcement',
    priority: 'normal' as 'low' | 'normal' | 'high' | 'critical'
  });

  const [notificationSettings, setNotificationSettings] = useState({
    emergencyAlerts: true,
    statusUpdates: true,
    announcements: true,
    escalationAlerts: true,
    soundEnabled: true,
    vibrationEnabled: true
  });

  useEffect(() => {
    // Load settings from localStorage
    const savedSettings = localStorage.getItem('notification_settings');
    if (savedSettings) {
      try {
        setNotificationSettings(JSON.parse(savedSettings));
      } catch (error) {
        console.warn('Failed to load notification settings:', error);
      }
    }
  }, []);

  const saveSettings = (newSettings: typeof notificationSettings) => {
    setNotificationSettings(newSettings);
    localStorage.setItem('notification_settings', JSON.stringify(newSettings));
    toast.success('Bildirim ayarları kaydedildi');
  };

  const handleTestNotification = async () => {
    const success = await showNotification({
      title: testNotification.title,
      body: testNotification.body,
      icon: '/notification-icon.png',
      requireInteraction: testNotification.priority === 'critical',
      data: {
        type: testNotification.type,
        priority: testNotification.priority,
        timestamp: new Date().toISOString()
      }
    });

    if (success) {
      toast.success('Test bildirimi gönderildi');
    }
  };

  const handleBulkNotification = async () => {
    if (!bulkNotification.title || !bulkNotification.body) {
      toast.error('Başlık ve içerik zorunludur');
      return;
    }

    const success = await sendNotification(
      bulkNotification.title,
      bulkNotification.body,
      bulkNotification.targetUsers.length > 0 ? bulkNotification.targetUsers : undefined,
      bulkNotification.type,
      bulkNotification.priority
    );

    if (success) {
      setBulkNotification({
        title: '',
        body: '',
        targetUsers: [],
        type: 'announcement',
        priority: 'normal'
      });
    }
  };

  const simulateEmergencyAlert = () => {
    simulateIncomingNotification({
      title: '🚨 KRİTİK ACİL DURUM',
      body: '🔥 Yangın olayı - 2. Kat Güney Kanadı\n👤 Bildiren: Güvenlik Ekibi\n⏰ Az önce',
      requireInteraction: true,
      data: {
        type: 'emergency',
        priority: 'critical',
        incidentId: 'demo_incident_123',
        location: '2. Kat Güney Kanadı'
      }
    });
  };

  const simulateStatusUpdate = () => {
    simulateIncomingNotification({
      title: '✅ Olay Durumu Güncellendi',
      body: '🆔 INC-001\n📊 Durum: Müdahale Ediliyor\n👥 Atanan: Teknik Ekip',
      data: {
        type: 'status_update',
        priority: 'normal',
        incidentId: 'INC-001'
      }
    });
  };

  const simulateEscalationAlert = () => {
    simulateIncomingNotification({
      title: '🔴 ESCALATED: SECURITY OLAVI',
      body: '⬆️ Seviye 2 Escalasyon\n📍 Ana Giriş\n⏰ 15 dakika önce bildirildi\n🎯 Kural: High Priority Auto-Escalation',
      requireInteraction: true,
      data: {
        type: 'escalation',
        priority: 'critical',
        escalationLevel: 2
      }
    });
  };

  const getPermissionIcon = () => {
    switch (permission) {
      case 'granted':
        return <CheckCircle className="h-5 w-5 text-green-600" />;
      case 'denied':
        return <BellOff className="h-5 w-5 text-red-600" />;
      default:
        return <Bell className="h-5 w-5 text-amber-600" />;
    }
  };

  const getPermissionText = () => {
    switch (permission) {
      case 'granted':
        return 'İzin Verildi';
      case 'denied':
        return 'İzin Reddedildi';
      default:
        return 'İzin Bekleniyor';
    }
  };

  const getPermissionColor = () => {
    switch (permission) {
      case 'granted':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'denied':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-amber-100 text-amber-800 border-amber-300';
    }
  };

  const activeUsers = users.filter(u => u.isActive);

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {onBack && (
            <Button variant="ghost" onClick={onBack} className="rounded-xl">
              ←
            </Button>
          )}
          <div>
            <h1 className="text-2xl font-bold gradient-text">Push Notification Yönetimi</h1>
            <p className="text-muted-foreground">Bildirim ayarları ve test araçları</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Notification Status */}
        <Card className="shadow-medium">
          <div className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl">
                <Bell className="h-5 w-5 text-white" />
              </div>
              <h3 className="text-lg font-semibold">Bildirim Durumu</h3>
            </div>

            <div className="space-y-4">
              {/* Browser Support */}
              <div className="flex items-center justify-between p-3 bg-muted rounded-xl">
                <div className="flex items-center gap-3">
                  <Computer className="h-4 w-4 text-muted-foreground" />
                  <span className="font-medium">Tarayıcı Desteği</span>
                </div>
                <Badge variant={isSupported ? 'default' : 'destructive'}>
                  {isSupported ? 'Destekli' : 'Desteklemiyor'}
                </Badge>
              </div>

              {/* Permission Status */}
              <div className="flex items-center justify-between p-3 bg-muted rounded-xl">
                <div className="flex items-center gap-3">
                  {getPermissionIcon()}
                  <span className="font-medium">İzin Durumu</span>
                </div>
                <Badge variant="outline" className={getPermissionColor()}>
                  {getPermissionText()}
                </Badge>
              </div>

              {/* Push Token */}
              {pushToken && (
                <div className="p-3 bg-muted rounded-xl">
                  <div className="flex items-center gap-3 mb-2">
                    <Smartphone className="h-4 w-4 text-muted-foreground" />
                    <span className="font-medium text-sm">Push Token</span>
                  </div>
                  <code className="text-xs text-muted-foreground break-all">
                    {pushToken.substring(0, 40)}...
                  </code>
                </div>
              )}

              {/* Action Buttons */}
              <div className="flex gap-2">
                {canRequest && (
                  <Button
                    onClick={requestPermission}
                    disabled={isLoading}
                    className="flex-1 bg-gradient-to-r from-green-600 to-emerald-600"
                  >
                    {isLoading ? 'İşlem...' : 'İzin İste'}
                  </Button>
                )}
                
                {isEnabled && (
                  <Button
                    onClick={unregisterPushToken}
                    variant="outline"
                    size="sm"
                  >
                    İptal Et
                  </Button>
                )}
              </div>
            </div>
          </div>
        </Card>

        {/* Notification Settings */}
        <Card className="shadow-medium">
          <div className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl">
                <Settings className="h-5 w-5 text-white" />
              </div>
              <h3 className="text-lg font-semibold">Bildirim Ayarları</h3>
            </div>

            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <div>
                  <Label className="font-medium">Acil Durum Uyarıları</Label>
                  <p className="text-sm text-muted-foreground">Kritik olaylar için anında bildirim</p>
                </div>
                <Switch
                  checked={notificationSettings.emergencyAlerts}
                  onCheckedChange={(checked) =>
                    saveSettings({ ...notificationSettings, emergencyAlerts: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label className="font-medium">Durum Güncellemeleri</Label>
                  <p className="text-sm text-muted-foreground">Olay durumu değişiklikleri</p>
                </div>
                <Switch
                  checked={notificationSettings.statusUpdates}
                  onCheckedChange={(checked) =>
                    saveSettings({ ...notificationSettings, statusUpdates: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label className="font-medium">Duyurular</Label>
                  <p className="text-sm text-muted-foreground">Genel bilgilendirmeler</p>
                </div>
                <Switch
                  checked={notificationSettings.announcements}
                  onCheckedChange={(checked) =>
                    saveSettings({ ...notificationSettings, announcements: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label className="font-medium">Escalation Uyarıları</Label>
                  <p className="text-sm text-muted-foreground">Otomatik yönlendirmeler</p>
                </div>
                <Switch
                  checked={notificationSettings.escalationAlerts}
                  onCheckedChange={(checked) =>
                    saveSettings({ ...notificationSettings, escalationAlerts: checked })
                  }
                />
              </div>

              <Separator />

              <div className="flex items-center justify-between">
                <Label className="font-medium">Ses</Label>
                <Switch
                  checked={notificationSettings.soundEnabled}
                  onCheckedChange={(checked) =>
                    saveSettings({ ...notificationSettings, soundEnabled: checked })
                  }
                />
              </div>

              <div className="flex items-center justify-between">
                <Label className="font-medium">Titreşim</Label>
                <Switch
                  checked={notificationSettings.vibrationEnabled}
                  onCheckedChange={(checked) =>
                    saveSettings({ ...notificationSettings, vibrationEnabled: checked })
                  }
                />
              </div>
            </div>
          </div>
        </Card>

        {/* Test Notifications */}
        <Card className="shadow-medium">
          <div className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-gradient-to-br from-orange-500 to-red-500 rounded-xl">
                <Zap className="h-5 w-5 text-white" />
              </div>
              <h3 className="text-lg font-semibold">Test Bildirimleri</h3>
            </div>

            <div className="space-y-4">
              {/* Custom Test */}
              <div className="space-y-3">
                <Label className="font-medium">Özel Test Bildirimi</Label>
                <Input
                  placeholder="Bildirim başlığı"
                  value={testNotification.title}
                  onChange={(e) =>
                    setTestNotification({ ...testNotification, title: e.target.value })
                  }
                />
                <Textarea
                  placeholder="Bildirim içeriği"
                  value={testNotification.body}
                  onChange={(e) =>
                    setTestNotification({ ...testNotification, body: e.target.value })
                  }
                  rows={2}
                />
                <div className="flex gap-2">
                  <Select
                    value={testNotification.priority}
                    onValueChange={(value: any) =>
                      setTestNotification({ ...testNotification, priority: value })
                    }
                  >
                    <SelectTrigger className="flex-1">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Düşük</SelectItem>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="high">Yüksek</SelectItem>
                      <SelectItem value="critical">Kritik</SelectItem>
                    </SelectContent>
                  </Select>
                  <Button onClick={handleTestNotification} disabled={!isEnabled}>
                    Test Et
                  </Button>
                </div>
              </div>

              <Separator />

              {/* Predefined Tests */}
              <div className="space-y-2">
                <Label className="font-medium">Örnek Bildirimler</Label>
                <div className="grid grid-cols-1 gap-2">
                  <Button
                    variant="outline"
                    onClick={simulateEmergencyAlert}
                    disabled={!isEnabled}
                    className="justify-start text-left"
                  >
                    <AlertTriangle className="h-4 w-4 mr-2 text-red-500" />
                    Acil Durum Uyarısı
                  </Button>
                  
                  <Button
                    variant="outline"
                    onClick={simulateStatusUpdate}
                    disabled={!isEnabled}
                    className="justify-start text-left"
                  >
                    <CheckCircle className="h-4 w-4 mr-2 text-blue-500" />
                    Durum Güncelleme
                  </Button>
                  
                  <Button
                    variant="outline"
                    onClick={simulateEscalationAlert}
                    disabled={!isEnabled}
                    className="justify-start text-left"
                  >
                    <Zap className="h-4 w-4 mr-2 text-orange-500" />
                    Escalation Uyarısı
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </Card>

        {/* Bulk Notifications */}
        <Card className="shadow-medium">
          <div className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-gradient-to-br from-green-500 to-emerald-600 rounded-xl">
                <Send className="h-5 w-5 text-white" />
              </div>
              <h3 className="text-lg font-semibold">Toplu Bildirim Gönder</h3>
            </div>

            <div className="space-y-4">
              <div>
                <Label className="font-medium">Başlık</Label>
                <Input
                  placeholder="Bildirim başlığı"
                  value={bulkNotification.title}
                  onChange={(e) =>
                    setBulkNotification({ ...bulkNotification, title: e.target.value })
                  }
                />
              </div>

              <div>
                <Label className="font-medium">İçerik</Label>
                <Textarea
                  placeholder="Bildirim içeriği"
                  value={bulkNotification.body}
                  onChange={(e) =>
                    setBulkNotification({ ...bulkNotification, body: e.target.value })
                  }
                  rows={3}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="font-medium">Tür</Label>
                  <Select
                    value={bulkNotification.type}
                    onValueChange={(value) =>
                      setBulkNotification({ ...bulkNotification, type: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="announcement">Duyuru</SelectItem>
                      <SelectItem value="emergency">Acil Durum</SelectItem>
                      <SelectItem value="maintenance">Bakım</SelectItem>
                      <SelectItem value="general">Genel</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div>
                  <Label className="font-medium">Öncelik</Label>
                  <Select
                    value={bulkNotification.priority}
                    onValueChange={(value: any) =>
                      setBulkNotification({ ...bulkNotification, priority: value })
                    }
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="low">Düşük</SelectItem>
                      <SelectItem value="normal">Normal</SelectItem>
                      <SelectItem value="high">Yüksek</SelectItem>
                      <SelectItem value="critical">Kritik</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div>
                <Label className="font-medium">Hedef Kullanıcılar</Label>
                <p className="text-sm text-muted-foreground mb-2">
                  Boş bırakılırsa tüm aktif kullanıcılara gönderilir ({activeUsers.length} kişi)
                </p>
                <Select
                  value={bulkNotification.targetUsers.join(',')}
                  onValueChange={(value) =>
                    setBulkNotification({
                      ...bulkNotification,
                      targetUsers: value ? value.split(',') : []
                    })
                  }
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Tüm kullanıcılar" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="">Tüm Kullanıcılar</SelectItem>
                    {activeUsers.map((user) => (
                      <SelectItem key={user.id} value={user.id}>
                        {user.name} - {user.department}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <Button
                onClick={handleBulkNotification}
                disabled={!bulkNotification.title || !bulkNotification.body}
                className="w-full bg-gradient-to-r from-green-600 to-emerald-600"
              >
                <Send className="h-4 w-4 mr-2" />
                Gönder
              </Button>
            </div>
          </div>
        </Card>
      </div>

      {/* Statistics */}
      {registrationId && (
        <Card className="shadow-medium">
          <div className="p-6">
            <div className="flex items-center gap-3 mb-4">
              <div className="p-2 bg-gradient-to-br from-gray-500 to-gray-600 rounded-xl">
                <Users className="h-5 w-5 text-white" />
              </div>
              <h3 className="text-lg font-semibold">İstatistikler</h3>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="text-center p-3 bg-muted rounded-xl">
                <div className="text-2xl font-bold text-blue-600">{activeUsers.length}</div>
                <div className="text-sm text-muted-foreground">Aktif Kullanıcı</div>
              </div>
              
              <div className="text-center p-3 bg-muted rounded-xl">
                <div className="text-2xl font-bold text-green-600">
                  {Object.values(notificationSettings).filter(Boolean).length}
                </div>
                <div className="text-sm text-muted-foreground">Aktif Ayar</div>
              </div>
              
              <div className="text-center p-3 bg-muted rounded-xl">
                <div className="text-2xl font-bold text-orange-600">
                  {permission === 'granted' ? '1' : '0'}
                </div>
                <div className="text-sm text-muted-foreground">Kayıtlı Cihaz</div>
              </div>
              
              <div className="text-center p-3 bg-muted rounded-xl">
                <div className="text-2xl font-bold text-purple-600">24/7</div>
                <div className="text-sm text-muted-foreground">Hizmet Durumu</div>
              </div>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}

export default NotificationManager;