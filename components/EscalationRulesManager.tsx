import React, { useState, useEffect } from 'react';
import { Card } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Checkbox } from './ui/checkbox';
import { Switch } from './ui/switch';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from './ui/alert-dialog';
import { Separator } from './ui/separator';
import { useEscalationRules, EscalationRule } from '../hooks/useEscalationRules';
import { ArrowUp, Clock, Users, Settings, Plus, Edit2, Trash2, Play, AlertTriangle, Shield, Zap, CheckCircle, RefreshCw } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface EscalationRulesManagerProps {
  onBack?: () => void;
  currentUser?: any;
}

export function EscalationRulesManager({ onBack, currentUser }: EscalationRulesManagerProps) {
  const {
    rules,
    loading,
    error,
    isConnected,
    fetchRules,
    addRule,
    updateRule,
    deleteRule,
    processEscalations,
    activeRules,
    getActionDisplayName,
    getIncidentTypeDisplayName,
    getPriorityDisplayName
  } = useEscalationRules();

  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [editingRule, setEditingRule] = useState<EscalationRule | null>(null);
  const [isEditDialogOpen, setIsEditDialogOpen] = useState(false);
  const [processing, setProcessing] = useState(false);

  const [newRule, setNewRule] = useState<Partial<EscalationRule>>({
    name: '',
    description: '',
    incidentTypes: [],
    incidentPriorities: [],
    timeThresholdMinutes: 15,
    escalationLevel: 0,
    action: 'notify_supervisor',
    targetDepartments: [],
    targetRoles: [],
    isActive: true,
    priority: 10
  });

  const incidentTypeOptions = [
    { value: 'health', label: 'Sağlık' },
    { value: 'fire', label: 'Yangın' },
    { value: 'security', label: 'Güvenlik' },
    { value: 'technical', label: 'Teknik' },
    { value: 'cleaning', label: 'Temizlik' },
    { value: 'other', label: 'Diğer' }
  ];

  const priorityOptions = [
    { value: 'low', label: 'Düşük' },
    { value: 'medium', label: 'Orta' },
    { value: 'high', label: 'Yüksek' },
    { value: 'critical', label: 'Kritik' }
  ];

  const actionOptions = [
    { value: 'notify_supervisor', label: 'Amirleri Bilgilendir' },
    { value: 'notify_management', label: 'Yönetimi Bilgilendir' },
    { value: 'auto_assign', label: 'Otomatik Atama' },
    { value: 'emergency_broadcast', label: 'Acil Yayın' }
  ];

  const departmentOptions = [
    'Güvenlik', 'Sağlık', 'Teknik', 'Temizlik', 'İşletme', 'İtfaiye'
  ];

  const roleOptions = [
    'admin', 'manager', 'security', 'health', 'technical', 'staff'
  ];

  const resetNewRule = () => {
    setNewRule({
      name: '',
      description: '',
      incidentTypes: [],
      incidentPriorities: [],
      timeThresholdMinutes: 15,
      escalationLevel: 0,
      action: 'notify_supervisor',
      targetDepartments: [],
      targetRoles: [],
      isActive: true,
      priority: 10
    });
  };

  const handleCreateRule = async () => {
    if (!newRule.name || !newRule.description) {
      toast.error('Kural adı ve açıklama zorunludur');
      return;
    }

    if (newRule.incidentTypes?.length === 0) {
      toast.error('En az bir olay türü seçmelisiniz');
      return;
    }

    if (newRule.incidentPriorities?.length === 0) {
      toast.error('En az bir öncelik seviyesi seçmelisiniz');
      return;
    }

    const success = await addRule(newRule as Omit<EscalationRule, 'id' | 'createdAt' | 'createdBy'>);
    
    if (success) {
      setIsCreateDialogOpen(false);
      resetNewRule();
    }
  };

  const handleEditRule = (rule: EscalationRule) => {
    setEditingRule(rule);
    setIsEditDialogOpen(true);
  };

  const handleUpdateRule = async () => {
    if (!editingRule) return;

    if (!editingRule.name || !editingRule.description) {
      toast.error('Kural adı ve açıklama zorunludur');
      return;
    }

    const success = await updateRule(editingRule.id, editingRule);
    
    if (success) {
      setIsEditDialogOpen(false);
      setEditingRule(null);
    }
  };

  const handleDeleteRule = async (ruleId: string) => {
    await deleteRule(ruleId);
  };

  const handleProcessEscalations = async () => {
    setProcessing(true);
    try {
      await processEscalations();
    } finally {
      setProcessing(false);
    }
  };

  const getActionIcon = (action: string) => {
    switch (action) {
      case 'notify_supervisor':
        return <Users className="h-4 w-4" />;
      case 'notify_management':
        return <Shield className="h-4 w-4" />;
      case 'auto_assign':
        return <Zap className="h-4 w-4" />;
      case 'emergency_broadcast':
        return <AlertTriangle className="h-4 w-4" />;
      default:
        return <Settings className="h-4 w-4" />;
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'notify_supervisor':
        return 'bg-blue-100 text-blue-800 border-blue-300';
      case 'notify_management':
        return 'bg-purple-100 text-purple-800 border-purple-300';
      case 'auto_assign':
        return 'bg-green-100 text-green-800 border-green-300';
      case 'emergency_broadcast':
        return 'bg-red-100 text-red-800 border-red-300';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-300';
    }
  };

  const getTimeDisplay = (minutes: number): string => {
    if (minutes < 60) {
      return `${minutes} dakika`;
    } else if (minutes < 1440) {
      return `${Math.floor(minutes / 60)} saat`;
    } else {
      return `${Math.floor(minutes / 1440)} gün`;
    }
  };

  return (
    <div className="max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          {onBack && (
            <Button variant="ghost" onClick={onBack} className="rounded-xl">
              ←
            </Button>
          )}
          <div>
            <h1 className="text-2xl font-bold gradient-text">Escalation Rules Yönetimi</h1>
            <p className="text-muted-foreground">Otomatik yönlendirme kuralları</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Button
            onClick={handleProcessEscalations}
            disabled={processing}
            variant="outline"
            size="sm"
          >
            {processing ? (
              <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
            ) : (
              <Play className="h-4 w-4 mr-2" />
            )}
            Kuralları İşle
          </Button>

          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button className="bg-gradient-to-r from-blue-600 to-indigo-600">
                <Plus className="h-4 w-4 mr-2" />
                Yeni Kural
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
              <DialogHeader>
                <DialogTitle>Yeni Escalation Kuralı</DialogTitle>
              </DialogHeader>
              
              <div className="space-y-4">
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Kural Adı</Label>
                    <Input
                      value={newRule.name}
                      onChange={(e) => setNewRule({ ...newRule, name: e.target.value })}
                      placeholder="Escalation kuralı adı"
                    />
                  </div>
                  <div>
                    <Label>Öncelik</Label>
                    <Input
                      type="number"
                      value={newRule.priority}
                      onChange={(e) => setNewRule({ ...newRule, priority: parseInt(e.target.value) })}
                      placeholder="1 (en yüksek) - 100 (en düşük)"
                    />
                  </div>
                </div>

                <div>
                  <Label>Açıklama</Label>
                  <Textarea
                    value={newRule.description}
                    onChange={(e) => setNewRule({ ...newRule, description: e.target.value })}
                    placeholder="Kuralın açıklaması"
                    rows={2}
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <Label>Olay Türleri</Label>
                    <div className="mt-2 space-y-2">
                      {incidentTypeOptions.map((option) => (
                        <div key={option.value} className="flex items-center space-x-2">
                          <Checkbox
                            checked={newRule.incidentTypes?.includes(option.value)}
                            onCheckedChange={(checked) => {
                              const types = newRule.incidentTypes || [];
                              if (checked) {
                                setNewRule({ ...newRule, incidentTypes: [...types, option.value] });
                              } else {
                                setNewRule({ ...newRule, incidentTypes: types.filter(t => t !== option.value) });
                              }
                            }}
                          />
                          <Label className="text-sm">{option.label}</Label>
                        </div>
                      ))}
                    </div>
                  </div>

                  <div>
                    <Label>Öncelik Seviyeleri</Label>
                    <div className="mt-2 space-y-2">
                      {priorityOptions.map((option) => (
                        <div key={option.value} className="flex items-center space-x-2">
                          <Checkbox
                            checked={newRule.incidentPriorities?.includes(option.value)}
                            onCheckedChange={(checked) => {
                              const priorities = newRule.incidentPriorities || [];
                              if (checked) {
                                setNewRule({ ...newRule, incidentPriorities: [...priorities, option.value] });
                              } else {
                                setNewRule({ ...newRule, incidentPriorities: priorities.filter(p => p !== option.value) });
                              }
                            }}
                          />
                          <Label className="text-sm">{option.label}</Label>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  <div>
                    <Label>Zaman Eşiği (dakika)</Label>
                    <Input
                      type="number"
                      value={newRule.timeThresholdMinutes}
                      onChange={(e) => setNewRule({ ...newRule, timeThresholdMinutes: parseInt(e.target.value) })}
                      placeholder="15"
                    />
                  </div>
                  <div>
                    <Label>Escalation Seviyesi</Label>
                    <Input
                      type="number"
                      value={newRule.escalationLevel}
                      onChange={(e) => setNewRule({ ...newRule, escalationLevel: parseInt(e.target.value) })}
                      placeholder="0"
                    />
                  </div>
                  <div>
                    <Label>Aksiyon</Label>
                    <Select
                      value={newRule.action}
                      onValueChange={(value: any) => setNewRule({ ...newRule, action: value })}
                    >
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {actionOptions.map((option) => (
                          <SelectItem key={option.value} value={option.value}>
                            {option.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                <div className="flex items-center space-x-2">
                  <Checkbox
                    checked={newRule.isActive}
                    onCheckedChange={(checked) => setNewRule({ ...newRule, isActive: !!checked })}
                  />
                  <Label>Kuralı aktif olarak oluştur</Label>
                </div>

                <div className="flex justify-end gap-2">
                  <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                    İptal
                  </Button>
                  <Button onClick={handleCreateRule}>
                    Oluştur
                  </Button>
                </div>
              </div>
            </DialogContent>
          </Dialog>
        </div>
      </div>

      {/* Connection Status */}
      {!isConnected && (
        <Card className="border-amber-200 bg-gradient-to-r from-amber-50 to-yellow-50 shadow-medium">
          <div className="p-4">
            <div className="flex items-center gap-3">
              <AlertTriangle className="h-5 w-5 text-amber-600" />
              <div className="flex-1">
                <h3 className="font-medium text-amber-900">Demo Modunda Çalışıyor</h3>
                <p className="text-sm text-amber-700">
                  Backend bağlantısı kurulamadı. Demo verileri kullanılıyor.
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={fetchRules}
                disabled={loading}
                className="border-amber-300 text-amber-700"
              >
                <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                Yeniden Dene
              </Button>
            </div>
          </div>
        </Card>
      )}

      {/* Statistics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="shadow-medium">
          <div className="p-4 text-center">
            <div className="text-2xl font-bold text-blue-600">{rules.length}</div>
            <div className="text-sm text-muted-foreground">Toplam Kural</div>
          </div>
        </Card>
        
        <Card className="shadow-medium">
          <div className="p-4 text-center">
            <div className="text-2xl font-bold text-green-600">{activeRules.length}</div>
            <div className="text-sm text-muted-foreground">Aktif Kural</div>
          </div>
        </Card>
        
        <Card className="shadow-medium">
          <div className="p-4 text-center">
            <div className="text-2xl font-bold text-orange-600">
              {rules.filter(r => r.action === 'emergency_broadcast').length}
            </div>
            <div className="text-sm text-muted-foreground">Acil Yayın</div>
          </div>
        </Card>
        
        <Card className="shadow-medium">
          <div className="p-4 text-center">
            <div className="text-2xl font-bold text-purple-600">
              {Math.min(...rules.map(r => r.timeThresholdMinutes || 15))}dk
            </div>
            <div className="text-sm text-muted-foreground">En Hızlı</div>
          </div>
        </Card>
      </div>

      {/* Rules List */}
      <div className="space-y-4">
        {loading ? (
          <Card className="shadow-medium">
            <div className="p-8 text-center">
              <RefreshCw className="h-8 w-8 animate-spin mx-auto mb-4 text-muted-foreground" />
              <p className="text-muted-foreground">Kurallar yükleniyor...</p>
            </div>
          </Card>
        ) : rules.length === 0 ? (
          <Card className="shadow-medium">
            <div className="p-8 text-center">
              <ArrowUp className="h-12 w-12 mx-auto mb-4 text-muted-foreground" />
              <h3 className="text-lg font-medium mb-2">Henüz kural yok</h3>
              <p className="text-muted-foreground mb-4">
                İlk escalation kuralınızı oluşturun
              </p>
              <Button onClick={() => setIsCreateDialogOpen(true)}>
                <Plus className="h-4 w-4 mr-2" />
                İlk Kuralı Oluştur
              </Button>
            </div>
          </Card>
        ) : (
          rules
            .sort((a, b) => (a.priority || 0) - (b.priority || 0))
            .map((rule) => (
              <Card key={rule.id} className="shadow-medium">
                <div className="p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="flex-1">
                      <div className="flex items-center gap-3 mb-2">
                        <h3 className="text-lg font-semibold">{rule.name}</h3>
                        <Badge 
                          variant="outline" 
                          className={rule.isActive 
                            ? 'bg-green-100 text-green-800 border-green-300' 
                            : 'bg-gray-100 text-gray-800 border-gray-300'
                          }
                        >
                          {rule.isActive ? 'Aktif' : 'Pasif'}
                        </Badge>
                        <Badge variant="outline" className={getActionColor(rule.action)}>
                          {getActionIcon(rule.action)}
                          <span className="ml-1">{getActionDisplayName(rule.action)}</span>
                        </Badge>
                      </div>
                      <p className="text-muted-foreground text-sm mb-3">{rule.description}</p>
                      
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 text-sm">
                        <div>
                          <Label className="text-xs text-muted-foreground">Olay Türleri</Label>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {rule.incidentTypes.map((type) => (
                              <Badge key={type} variant="outline" className="text-xs">
                                {getIncidentTypeDisplayName(type)}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        
                        <div>
                          <Label className="text-xs text-muted-foreground">Öncelikler</Label>
                          <div className="flex flex-wrap gap-1 mt-1">
                            {rule.incidentPriorities.map((priority) => (
                              <Badge key={priority} variant="outline" className="text-xs">
                                {getPriorityDisplayName(priority)}
                              </Badge>
                            ))}
                          </div>
                        </div>
                        
                        <div>
                          <Label className="text-xs text-muted-foreground">Zaman Eşiği</Label>
                          <div className="flex items-center gap-1 mt-1">
                            <Clock className="h-3 w-3 text-muted-foreground" />
                            <span>{getTimeDisplay(rule.timeThresholdMinutes)}</span>
                          </div>
                        </div>
                        
                        <div>
                          <Label className="text-xs text-muted-foreground">Seviye & Öncelik</Label>
                          <div className="flex items-center gap-2 mt-1">
                            <Badge variant="outline" className="text-xs">
                              Lvl {rule.escalationLevel}
                            </Badge>
                            <Badge variant="outline" className="text-xs">
                              #{rule.priority}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center gap-2 ml-4">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleEditRule(rule)}
                      >
                        <Edit2 className="h-4 w-4" />
                      </Button>
                      
                      <AlertDialog>
                        <AlertDialogTrigger asChild>
                          <Button variant="ghost" size="sm" className="text-red-600 hover:text-red-700">
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </AlertDialogTrigger>
                        <AlertDialogContent>
                          <AlertDialogHeader>
                            <AlertDialogTitle>Kuralı Sil</AlertDialogTitle>
                            <AlertDialogDescription>
                              Bu escalation kuralını silmek istediğinizden emin misiniz? Bu işlem geri alınamaz.
                            </AlertDialogDescription>
                          </AlertDialogHeader>
                          <AlertDialogFooter>
                            <AlertDialogCancel>İptal</AlertDialogCancel>
                            <AlertDialogAction onClick={() => handleDeleteRule(rule.id)}>
                              Sil
                            </AlertDialogAction>
                          </AlertDialogFooter>
                        </AlertDialogContent>
                      </AlertDialog>
                    </div>
                  </div>
                </div>
              </Card>
            ))
        )}
      </div>

      {/* Edit Dialog */}
      <Dialog open={isEditDialogOpen} onOpenChange={setIsEditDialogOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Escalation Kuralını Düzenle</DialogTitle>
          </DialogHeader>
          
          {editingRule && (
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Kural Adı</Label>
                  <Input
                    value={editingRule.name}
                    onChange={(e) => setEditingRule({ ...editingRule, name: e.target.value })}
                    placeholder="Escalation kuralı adı"
                  />
                </div>
                <div>
                  <Label>Öncelik</Label>
                  <Input
                    type="number"
                    value={editingRule.priority}
                    onChange={(e) => setEditingRule({ ...editingRule, priority: parseInt(e.target.value) })}
                    placeholder="1 (en yüksek) - 100 (en düşük)"
                  />
                </div>
              </div>

              <div>
                <Label>Açıklama</Label>
                <Textarea
                  value={editingRule.description}
                  onChange={(e) => setEditingRule({ ...editingRule, description: e.target.value })}
                  placeholder="Kuralın açıklaması"
                  rows={2}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label>Olay Türleri</Label>
                  <div className="mt-2 space-y-2">
                    {incidentTypeOptions.map((option) => (
                      <div key={option.value} className="flex items-center space-x-2">
                        <Checkbox
                          checked={editingRule.incidentTypes?.includes(option.value)}
                          onCheckedChange={(checked) => {
                            const types = editingRule.incidentTypes || [];
                            if (checked) {
                              setEditingRule({ ...editingRule, incidentTypes: [...types, option.value] });
                            } else {
                              setEditingRule({ ...editingRule, incidentTypes: types.filter(t => t !== option.value) });
                            }
                          }}
                        />
                        <Label className="text-sm">{option.label}</Label>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <Label>Öncelik Seviyeleri</Label>
                  <div className="mt-2 space-y-2">
                    {priorityOptions.map((option) => (
                      <div key={option.value} className="flex items-center space-x-2">
                        <Checkbox
                          checked={editingRule.incidentPriorities?.includes(option.value)}
                          onCheckedChange={(checked) => {
                            const priorities = editingRule.incidentPriorities || [];
                            if (checked) {
                              setEditingRule({ ...editingRule, incidentPriorities: [...priorities, option.value] });
                            } else {
                              setEditingRule({ ...editingRule, incidentPriorities: priorities.filter(p => p !== option.value) });
                            }
                          }}
                        />
                        <Label className="text-sm">{option.label}</Label>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label>Zaman Eşiği (dakika)</Label>
                  <Input
                    type="number"
                    value={editingRule.timeThresholdMinutes}
                    onChange={(e) => setEditingRule({ ...editingRule, timeThresholdMinutes: parseInt(e.target.value) })}
                    placeholder="15"
                  />
                </div>
                <div>
                  <Label>Escalation Seviyesi</Label>
                  <Input
                    type="number"
                    value={editingRule.escalationLevel}
                    onChange={(e) => setEditingRule({ ...editingRule, escalationLevel: parseInt(e.target.value) })}
                    placeholder="0"
                  />
                </div>
                <div>
                  <Label>Aksiyon</Label>
                  <Select
                    value={editingRule.action}
                    onValueChange={(value: any) => setEditingRule({ ...editingRule, action: value })}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {actionOptions.map((option) => (
                        <SelectItem key={option.value} value={option.value}>
                          {option.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <Checkbox
                  checked={editingRule.isActive}
                  onCheckedChange={(checked) => setEditingRule({ ...editingRule, isActive: !!checked })}
                />
                <Label>Kural aktif</Label>
              </div>

              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setIsEditDialogOpen(false)}>
                  İptal
                </Button>
                <Button onClick={handleUpdateRule}>
                  Güncelle
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default EscalationRulesManager;