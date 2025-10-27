import React, { useState, useEffect } from 'react';
import { Revenue } from '../hooks/useFirebaseRevenue';
import { AuthUser } from '../App';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Badge } from './ui/badge';
import { ArrowLeft, TrendingUp, Calendar, DollarSign, Plus, Save } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

interface RevenueReportingProps {
  onAddRevenue: (revenue: Omit<Revenue, 'id' | 'reportedAt'>) => Promise<void>;
  currentUser: AuthUser;
  onBack: () => void;
}

// Demo store data - in real app this would come from a stores database
const STORES = [
  { id: 'store1', name: 'Teknosa', category: 'Elektronik' },
  { id: 'store2', name: 'LC Waikiki', category: 'Giyim' },
  { id: 'store3', name: 'Starbucks', category: 'Kafe' },
  { id: 'store4', name: 'Burger King', category: 'Restoran' },
  { id: 'store5', name: 'Koton', category: 'Giyim' },
  { id: 'store6', name: 'MediaMarkt', category: 'Elektronik' },
];

export function RevenueReporting({ onAddRevenue, currentUser, onBack }: RevenueReportingProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<Revenue['period']>('daily');
  const [selectedStore, setSelectedStore] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);
  const [notes, setNotes] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Determine available stores based on user role
  const availableStores = currentUser.role === 'admin' || currentUser.role === 'manager' 
    ? STORES 
    : currentUser.role === 'store'
    ? [{ id: 'user-store', name: currentUser.storeName || 'Mağaza', category: 'Kullanıcı Mağazası' }]
    : STORES.filter(store => 
        // For staff, show only stores from their department or a default assignment
        store.name.toLowerCase().includes(currentUser.department.toLowerCase()) ||
        currentUser.department === 'İşletme' // Business operations can see all
      );

  // Auto-select store for store users
  React.useEffect(() => {
    if (currentUser.role === 'store' && currentUser.storeName && !selectedStore) {
      setSelectedStore('user-store');
    }
  }, [currentUser.role, currentUser.storeName, selectedStore]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!selectedStore || !amount || !date) {
      toast.error('Lütfen tüm zorunlu alanları doldurun');
      return;
    }

    const numericAmount = parseFloat(amount.replace(/[^\d.-]/g, ''));
    if (isNaN(numericAmount) || numericAmount <= 0) {
      toast.error('Geçerli bir tutar giriniz');
      return;
    }

    setIsSubmitting(true);

    try {
      let selectedStoreInfo;
      let storeName;
      
      if (currentUser.role === 'store' && selectedStore === 'user-store') {
        // For store users, use their assigned store name
        selectedStoreInfo = { id: 'user-store', name: currentUser.storeName || 'Mağaza', category: 'Kullanıcı Mağazası' };
        storeName = currentUser.storeName || 'Mağaza';
      } else {
        selectedStoreInfo = STORES.find(s => s.id === selectedStore);
        storeName = selectedStoreInfo?.name || 'Bilinmeyen Mağaza';
      }
      
      const revenueDate = new Date(date);
      
      const revenueData: Omit<Revenue, 'id' | 'reportedAt'> = {
        storeId: selectedStore,
        storeName: storeName,
        period: selectedPeriod,
        amount: numericAmount,
        date: revenueDate,
        reportedBy: currentUser.name,
        year: revenueDate.getFullYear(),
        month: revenueDate.getMonth() + 1,
        ...(notes.trim() && { notes: notes.trim() }),
        ...(selectedPeriod === 'weekly' && { week: getWeekNumber(revenueDate) }),
        ...(selectedPeriod === 'daily' && { day: revenueDate.getDate() }),
      };

      await onAddRevenue(revenueData);
      
      // Reset form
      setAmount('');
      setNotes('');
      setDate(new Date().toISOString().split('T')[0]);
      
      toast.success(`${getPeriodDisplayName(selectedPeriod)} ciro başarıyla kaydedildi`);
    } catch (error) {
      console.error('Error submitting revenue:', error);
      toast.error('Ciro kaydedilirken bir hata oluştu');
    } finally {
      setIsSubmitting(false);
    }
  };

  const getPeriodDisplayName = (period: Revenue['period']) => {
    switch (period) {
      case 'daily': return 'Günlük';
      case 'weekly': return 'Haftalık';
      case 'monthly': return 'Aylık';
      default: return period;
    }
  };

  const getWeekNumber = (date: Date) => {
    const firstDayOfYear = new Date(date.getFullYear(), 0, 1);
    const pastDaysOfYear = (date.getTime() - firstDayOfYear.getTime()) / 86400000;
    return Math.ceil((pastDaysOfYear + firstDayOfYear.getDay() + 1) / 7);
  };

  const formatCurrency = (value: string) => {
    const numericValue = value.replace(/[^\d]/g, '');
    return new Intl.NumberFormat('tr-TR').format(parseInt(numericValue) || 0);
  };

  const handleAmountChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const formatted = formatCurrency(e.target.value);
    setAmount(formatted);
  };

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
        <div>
          <h2 className="text-2xl font-bold gradient-text">Ciro Bildirimi</h2>
          <p className="text-muted-foreground">Mağaza ciro bilgilerini kaydedin</p>
        </div>
      </div>

      {/* Info Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <Card className="border-0 shadow-medium bg-gradient-to-br from-blue-50 to-indigo-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg">
                <Calendar className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Bugün</p>
                <p className="font-semibold text-blue-700">
                  {new Date().toLocaleDateString('tr-TR')}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-medium bg-gradient-to-br from-green-50 to-emerald-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-green-500 to-green-600 rounded-lg">
                <TrendingUp className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Raporlama</p>
                <p className="font-semibold text-green-700">Aktif</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-medium bg-gradient-to-br from-purple-50 to-violet-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg">
                <DollarSign className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Kullanıcı</p>
                <p className="font-semibold text-purple-700">{currentUser.name}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Form */}
      <Card className="border-0 shadow-medium">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Plus className="h-5 w-5" />
            Yeni Ciro Kaydı
          </CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleSubmit} className="space-y-6">
            {/* Period Selection */}
            <div className="space-y-3">
              <Label>Raporlama Periyodu</Label>
              <Tabs value={selectedPeriod} onValueChange={(value) => setSelectedPeriod(value as Revenue['period'])}>
                <TabsList className="grid w-full grid-cols-3">
                  <TabsTrigger value="daily">Günlük</TabsTrigger>
                  <TabsTrigger value="weekly">Haftalık</TabsTrigger>
                  <TabsTrigger value="monthly">Aylık</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Store Selection */}
              <div className="space-y-2">
                <Label htmlFor="store">Mağaza *</Label>
                <Select value={selectedStore} onValueChange={setSelectedStore}>
                  <SelectTrigger>
                    <SelectValue placeholder="Mağaza seçiniz" />
                  </SelectTrigger>
                  <SelectContent>
                    {availableStores.map((store) => (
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

              {/* Date Selection */}
              <div className="space-y-2">
                <Label htmlFor="date">
                  {selectedPeriod === 'daily' && 'Tarih *'}
                  {selectedPeriod === 'weekly' && 'Hafta Başlangıç Tarihi *'}
                  {selectedPeriod === 'monthly' && 'Ay *'}
                </Label>
                <Input
                  id="date"
                  type={selectedPeriod === 'monthly' ? 'month' : 'date'}
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full"
                />
              </div>
            </div>

            {/* Amount */}
            <div className="space-y-2">
              <Label htmlFor="amount">Ciro Tutarı (TL) *</Label>
              <div className="relative">
                <Input
                  id="amount"
                  type="text"
                  value={amount}
                  onChange={handleAmountChange}
                  placeholder="0"
                  className="pr-10 text-lg font-semibold"
                />
                <div className="absolute inset-y-0 right-0 flex items-center pr-3">
                  <span className="text-muted-foreground">₺</span>
                </div>
              </div>
              {amount && (
                <p className="text-sm text-muted-foreground">
                  {parseFloat(amount.replace(/[^\d.-]/g, '')) ? 
                    `${parseFloat(amount.replace(/[^\d.-]/g, '')).toLocaleString('tr-TR')} TL` : 
                    '0 TL'
                  }
                </p>
              )}
            </div>

            {/* Notes */}
            <div className="space-y-2">
              <Label htmlFor="notes">Notlar</Label>
              <Textarea
                id="notes"
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Ek bilgiler, özel durumlar vb..."
                rows={3}
              />
            </div>

            {/* Submit Button */}
            <div className="flex gap-3">
              <Button
                type="submit"
                disabled={isSubmitting}
                className="flex-1 bg-gradient-to-r from-green-600 to-green-700 hover:from-green-700 hover:to-green-800"
              >
                <Save className="h-4 w-4 mr-2" />
                {isSubmitting ? 'Kaydediliyor...' : 'Ciro Kaydet'}
              </Button>
              <Button
                type="button"
                variant="outline"
                onClick={onBack}
                disabled={isSubmitting}
              >
                İptal
              </Button>
            </div>
          </form>
        </CardContent>
      </Card>

      {/* Help Information */}
      <Card className="border-amber-200 bg-gradient-to-r from-amber-50 to-yellow-50">
        <CardContent className="p-4">
          <div className="flex items-start gap-3">
            <div className="p-1 bg-amber-500 rounded-full mt-1">
              <span className="block w-2 h-2 bg-white rounded-full"></span>
            </div>
            <div>
              <h4 className="font-medium text-amber-900 mb-2">Ciro Bildirimi Rehberi</h4>
              <ul className="text-sm text-amber-800 space-y-1">
                <li>• <strong>Günlük:</strong> Her gün sonunda günlük satış tutarını bildirin</li>
                <li>• <strong>Haftalık:</strong> Hafta sonunda toplam haftalık ciroyu bildirin</li>
                <li>• <strong>Aylık:</strong> Ay sonunda toplam aylık ciroyu bildirin</li>
                <li>• Tutarları vergi dahil olarak giriniz</li>
                <li>• Özel durumlar varsa notlar kısmına belirtiniz</li>
              </ul>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}