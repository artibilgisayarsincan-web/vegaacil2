import React, { useState } from 'react';
import { RevenueTarget } from '../hooks/useFirebaseTargets';
import { AuthUser } from '../App';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Badge } from './ui/badge';
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from './ui/dialog';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { ArrowLeft, Target, Plus, Edit, Trash2, Save, X, TrendingUp } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface RevenueTargetsProps {
  targets: RevenueTarget[];
  onAddTarget: (target: Omit<RevenueTarget, 'id' | 'createdAt'>) => Promise<void>;
  onUpdateTarget: (id: string, updates: Partial<RevenueTarget>) => Promise<void>;
  onDeleteTarget: (id: string) => Promise<void>;
  currentUser: AuthUser;
  onBack: () => void;
}

// Demo store data
const STORES = [
  { id: 'store1', name: 'Teknosa', category: 'Elektronik' },
  { id: 'store2', name: 'LC Waikiki', category: 'Giyim' },
  { id: 'store3', name: 'Starbucks', category: 'Kafe' },
  { id: 'store4', name: 'Burger King', category: 'Restoran' },
  { id: 'store5', name: 'Koton', category: 'Giyim' },
  { id: 'store6', name: 'MediaMarkt', category: 'Elektronik' },
];

export function RevenueTargets({ targets, onAddTarget, onUpdateTarget, onDeleteTarget, currentUser, onBack }: RevenueTargetsProps) {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTarget, setEditingTarget] = useState<RevenueTarget | null>(null);
  const [formData, setFormData] = useState({
    storeId: '',
    period: 'monthly' as RevenueTarget['period'],
    targetAmount: '',
    year: new Date().getFullYear().toString(),
    month: (new Date().getMonth() + 1).toString(),
    week: '',
    notes: '',
    isActive: true
  });

  const hasAdminAccess = currentUser?.role === 'admin' || currentUser?.role === 'manager';

  const resetForm = () => {
    setFormData({
      storeId: '',
      period: 'monthly',
      targetAmount: '',
      year: new Date().getFullYear().toString(),
      month: (new Date().getMonth() + 1).toString(),
      week: '',
      notes: '',
      isActive: true
    });
    setEditingTarget(null);
  };

  const openEditDialog = (target: RevenueTarget) => {
    setEditingTarget(target);
    setFormData({
      storeId: target.storeId,
      period: target.period,
      targetAmount: target.targetAmount.toString(),
      year: target.year.toString(),
      month: target.month?.toString() || '',
      week: target.week?.toString() || '',
      notes: target.notes || '',
      isActive: target.isActive
    });
    setIsDialogOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.storeId || !formData.targetAmount || !formData.year) {
      toast.error('Lütfen zorunlu alanları doldurun');
      return;
    }

    const numericAmount = parseFloat(formData.targetAmount.replace(/[^\d.-]/g, ''));
    if (isNaN(numericAmount) || numericAmount <= 0) {
      toast.error('Geçerli bir hedef tutarı giriniz');
      return;
    }

    try {
      const selectedStore = STORES.find(s => s.id === formData.storeId);
      
      const targetData: Omit<RevenueTarget, 'id' | 'createdAt'> = {
        storeId: formData.storeId,
        storeName: selectedStore?.name || 'Bilinmeyen Mağaza',
        period: formData.period,
        targetAmount: numericAmount,
        year: parseInt(formData.year),
        createdBy: currentUser.name,
        isActive: formData.isActive,
        ...(formData.period !== 'yearly' && formData.month && { month: parseInt(formData.month) }),
        ...(formData.period === 'weekly' && formData.week && { week: parseInt(formData.week) }),
        ...(formData.notes.trim() && { notes: formData.notes.trim() }),
      };

      if (editingTarget) {
        await onUpdateTarget(editingTarget.id, targetData);
        toast.success('Hedef başarıyla güncellendi');
      } else {
        await onAddTarget(targetData);
        toast.success('Hedef başarıyla eklendi');
      }

      setIsDialogOpen(false);
      resetForm();
    } catch (error) {
      console.error('Error submitting target:', error);
      toast.error('Hedef kaydedilirken bir hata oluştu');
    }
  };

  const handleDelete = async (id: string) => {
    if (window.confirm('Bu hedefi silmek istediğinizden emin misiniz?')) {
      try {
        await onDeleteTarget(id);
        toast.success('Hedef başarıyla silindi');
      } catch (error) {
        console.error('Error deleting target:', error);
        toast.error('Hedef silinirken bir hata oluştu');
      }
    }
  };

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const handleAmountChange = (value: string) => {
    const numericValue = value.replace(/[^\d]/g, '');
    const formatted = new Intl.NumberFormat('tr-TR').format(parseInt(numericValue) || 0);
    setFormData(prev => ({ ...prev, targetAmount: formatted }));
  };

  const getPeriodDisplayName = (period: RevenueTarget['period']) => {
    switch (period) {
      case 'daily': return 'Günlük';
      case 'weekly': return 'Haftalık';
      case 'monthly': return 'Aylık';
      case 'yearly': return 'Yıllık';
      default: return period;
    }
  };

  const activeTargets = targets.filter(t => t.isActive);
  const currentTargets = activeTargets.filter(t => {
    const now = new Date();
    return t.year === now.getFullYear() && 
           (t.period === 'yearly' || t.month === now.getMonth() + 1);
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center gap-4">
        <Button 
          variant="ghost" 
          onClick={onBack}
          className="p-2 h-10 w-10 rounded-xl"
        >
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div className="flex-1">
          <h2 className="text-2xl font-bold gradient-text">Ciro Hedefleri</h2>
          <p className="text-muted-foreground">Mağaza ciro hedeflerini yönetin ve takip edin</p>
        </div>
        {hasAdminAccess && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="gap-2 bg-gradient-to-r from-blue-600 to-blue-700">
                <Plus className="h-4 w-4" />
                Yeni Hedef
              </Button>
            </DialogTrigger>
            <DialogContent className="max-w-md">
              <DialogHeader>
                <DialogTitle>
                  {editingTarget ? 'Hedef Düzenle' : 'Yeni Hedef Oluştur'}
                </DialogTitle>
                <DialogDescription>
                  {editingTarget ? 'Mevcut hedefi düzenlemek için formu kullanın' : 'Yeni bir ciro hedefi oluşturmak için aşağıdaki formu doldurun'}
                </DialogDescription>
              </DialogHeader>
              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="store">Mağaza *</Label>
                  <Select value={formData.storeId} onValueChange={(value) => setFormData(prev => ({ ...prev, storeId: value }))}>
                    <SelectTrigger>
                      <SelectValue placeholder="Mağaza seçiniz" />
                    </SelectTrigger>
                    <SelectContent>
                      {STORES.map((store) => (
                        <SelectItem key={store.id} value={store.id}>
                          <div className="flex items-center gap-2">
                            <span>{store.name}</span>
                            <Badge variant="secondary" className="text-xs">
                              {store.category}
                            </Badge>
                          </div>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="period">Periyot *</Label>
                  <Select value={formData.period} onValueChange={(value) => setFormData(prev => ({ ...prev, period: value as RevenueTarget['period'] }))}>
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="daily">Günlük</SelectItem>
                      <SelectItem value="weekly">Haftalık</SelectItem>
                      <SelectItem value="monthly">Aylık</SelectItem>
                      <SelectItem value="yearly">Yıllık</SelectItem>
                    </SelectContent>
                  </Select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="year">Yıl *</Label>
                    <Input
                      id="year"
                      type="number"
                      value={formData.year}
                      onChange={(e) => setFormData(prev => ({ ...prev, year: e.target.value }))}
                      min="2020"
                      max="2030"
                    />
                  </div>
                  
                  {formData.period !== 'yearly' && (
                    <div className="space-y-2">
                      <Label htmlFor="month">Ay</Label>
                      <Select value={formData.month} onValueChange={(value) => setFormData(prev => ({ ...prev, month: value }))}>
                        <SelectTrigger>
                          <SelectValue placeholder="Ay" />
                        </SelectTrigger>
                        <SelectContent>
                          {Array.from({ length: 12 }, (_, i) => (
                            <SelectItem key={i + 1} value={(i + 1).toString()}>
                              {new Date(2024, i).toLocaleDateString('tr-TR', { month: 'long' })}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  )}
                </div>

                {formData.period === 'weekly' && (
                  <div className="space-y-2">
                    <Label htmlFor="week">Hafta (Opsiyonel)</Label>
                    <Select value={formData.week} onValueChange={(value) => setFormData(prev => ({ ...prev, week: value }))}>
                      <SelectTrigger>
                        <SelectValue placeholder="Hafta seçiniz" />
                      </SelectTrigger>
                      <SelectContent>
                        <SelectItem value="1">1. Hafta</SelectItem>
                        <SelectItem value="2">2. Hafta</SelectItem>
                        <SelectItem value="3">3. Hafta</SelectItem>
                        <SelectItem value="4">4. Hafta</SelectItem>
                      </SelectContent>
                    </Select>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="targetAmount">Hedef Tutar (TL) *</Label>
                  <div className="relative">
                    <Input
                      id="targetAmount"
                      type="text"
                      value={formData.targetAmount}
                      onChange={(e) => handleAmountChange(e.target.value)}
                      placeholder="0"
                      className="pr-10"
                    />
                    <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                      <span className="text-muted-foreground">₺</span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">Notlar</Label>
                  <Textarea
                    id="notes"
                    value={formData.notes}
                    onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
                    placeholder="Hedef ile ilgili notlar..."
                    rows={2}
                  />
                </div>

                <div className="flex gap-3 pt-4">
                  <Button type="submit" className="flex-1">
                    <Save className="h-4 w-4 mr-2" />
                    {editingTarget ? 'Güncelle' : 'Kaydet'}
                  </Button>
                  <Button 
                    type="button" 
                    variant="outline" 
                    onClick={() => {
                      setIsDialogOpen(false);
                      resetForm();
                    }}
                  >
                    <X className="h-4 w-4 mr-2" />
                    İptal
                  </Button>
                </div>
              </form>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {/* Current Period Summary */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-medium bg-gradient-to-br from-blue-50 to-indigo-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl">
                <Target className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Aktif Hedefler</p>
                <p className="text-2xl font-bold text-blue-700">{activeTargets.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-medium bg-gradient-to-br from-green-50 to-emerald-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
                <TrendingUp className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Bu Ay Hedefleri</p>
                <p className="text-2xl font-bold text-green-700">{currentTargets.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-medium bg-gradient-to-br from-purple-50 to-violet-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl">
                <Target className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Toplam Hedef</p>
                <p className="text-xl font-bold text-purple-700">
                  {formatCurrency(currentTargets.reduce((sum, t) => sum + t.targetAmount, 0))}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Targets Table */}
      <Card className="border-0 shadow-medium">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Hedef Listesi
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mağaza</TableHead>
                  <TableHead>Periyot</TableHead>
                  <TableHead>Dönem</TableHead>
                  <TableHead className="text-right">Hedef Tutar</TableHead>
                  <TableHead>Durum</TableHead>
                  <TableHead>Oluşturan</TableHead>
                  <TableHead>Notlar</TableHead>
                  {hasAdminAccess && <TableHead className="text-center">İşlemler</TableHead>}
                </TableRow>
              </TableHeader>
              <TableBody>
                {targets.map((target) => (
                  <TableRow key={target.id}>
                    <TableCell className="font-medium">{target.storeName}</TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {getPeriodDisplayName(target.period)}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {target.period === 'yearly' 
                        ? target.year
                        : `${target.month?.toString().padStart(2, '0')}/${target.year}`
                      }
                      {target.week && ` (${target.week}. Hafta)`}
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(target.targetAmount)}
                    </TableCell>
                    <TableCell>
                      <Badge variant={target.isActive ? 'default' : 'secondary'}>
                        {target.isActive ? 'Aktif' : 'Pasif'}
                      </Badge>
                    </TableCell>
                    <TableCell>{target.createdBy}</TableCell>
                    <TableCell>
                      {target.notes && (
                        <div className="max-w-xs truncate" title={target.notes}>
                          {target.notes}
                        </div>
                      )}
                    </TableCell>
                    {hasAdminAccess && (
                      <TableCell>
                        <div className="flex items-center gap-2 justify-center">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditDialog(target)}
                            className="h-8 w-8 p-0"
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(target.id)}
                            className="h-8 w-8 p-0 text-red-600 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </Button>
                        </div>
                      </TableCell>
                    )}
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            
            {targets.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <Target className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Henüz hedef belirlenmemiş</p>
                {hasAdminAccess && (
                  <p className="text-sm mt-2">Yeni hedef eklemek için "Yeni Hedef" butonunu kullanın</p>
                )}
              </div>
            )}
          </div>
        </CardContent>
      </Card>

      {/* Help Information */}
      <Card className="border-blue-200 bg-gradient-to-r from-blue-50 to-indigo-50">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="p-1 bg-blue-500 rounded-full mt-1">
              <span className="block w-2 h-2 bg-white rounded-full"></span>
            </div>
            <div>
              <h4 className="font-medium text-blue-900 mb-2">Hedef Belirleme Rehberi</h4>
              <ul className="text-sm text-blue-800 space-y-1">
                <li>• <strong>Günlük:</strong> Her gün için ayrı hedef belirleyebilirsiniz</li>
                <li>• <strong>Haftalık:</strong> Hafta bazında hedef belirlenir</li>
                <li>• <strong>Aylık:</strong> Ay sonuna kadar ulaşılması gereken toplam tutar</li>
                <li>• <strong>Yıllık:</strong> Tüm yıl için genel hedef</li>
                <li>• Hedefler mağaza performansının değerlendirilmesinde kullanılır</li>
                <li>• Gerçekçi hedefler belirleyerek motivasyonu artırın</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}