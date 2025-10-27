import React, { useState, useMemo } from 'react';
import { Revenue } from '../hooks/useFirebaseRevenue';
import { AuthUser } from '../App';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from './ui/table';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { ArrowLeft, TrendingUp, TrendingDown, DollarSign, Store, Calendar, Download, Filter, BarChart3 } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, PieChart, Pie, Cell } from 'recharts';

interface RevenueReportsProps {
  revenues: Revenue[];
  currentUser: AuthUser;
  onBack: () => void;
}

const COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ef4444', '#8b5cf6', '#06b6d4'];

export function RevenueReports({ revenues, currentUser, onBack }: RevenueReportsProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<'all' | Revenue['period']>('all');
  const [selectedStore, setSelectedStore] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<string>(new Date().toISOString().slice(0, 7));
  const [searchTerm, setSearchTerm] = useState('');

  // Get unique stores
  const stores = useMemo(() => {
    const uniqueStores = Array.from(new Set(revenues.map(r => r.storeId)))
      .map(storeId => {
        const revenue = revenues.find(r => r.storeId === storeId);
        return {
          id: storeId,
          name: revenue?.storeName || 'Bilinmeyen'
        };
      });
    return uniqueStores;
  }, [revenues]);

  // Filter revenues based on user role and selections
  const filteredRevenues = useMemo(() => {
    let filtered = revenues;

    // Role-based filtering
    if (currentUser.role !== 'admin' && currentUser.role !== 'manager') {
      // Staff can only see their own store's data or department-related stores
      filtered = filtered.filter(revenue => 
        revenue.reportedBy === currentUser.name ||
        revenue.storeName.toLowerCase().includes(currentUser.department.toLowerCase()) ||
        currentUser.department === 'İşletme'
      );
    }

    // Period filter
    if (selectedPeriod !== 'all') {
      filtered = filtered.filter(revenue => revenue.period === selectedPeriod);
    }

    // Store filter
    if (selectedStore !== 'all') {
      filtered = filtered.filter(revenue => revenue.storeId === selectedStore);
    }

    // Month filter
    if (selectedMonth) {
      const [year, month] = selectedMonth.split('-').map(Number);
      filtered = filtered.filter(revenue => 
        revenue.year === year && revenue.month === month
      );
    }

    // Search filter
    if (searchTerm) {
      filtered = filtered.filter(revenue =>
        revenue.storeName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        revenue.reportedBy.toLowerCase().includes(searchTerm.toLowerCase()) ||
        revenue.notes?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    return filtered.sort((a, b) => b.reportedAt.getTime() - a.reportedAt.getTime());
  }, [revenues, currentUser, selectedPeriod, selectedStore, selectedMonth, searchTerm]);

  // Calculate statistics
  const stats = useMemo(() => {
    const totalRevenue = filteredRevenues.reduce((sum, revenue) => sum + revenue.amount, 0);
    const dailyRevenues = filteredRevenues.filter(r => r.period === 'daily');
    const weeklyRevenues = filteredRevenues.filter(r => r.period === 'weekly');
    const monthlyRevenues = filteredRevenues.filter(r => r.period === 'monthly');

    const averageDaily = dailyRevenues.length > 0 
      ? dailyRevenues.reduce((sum, r) => sum + r.amount, 0) / dailyRevenues.length 
      : 0;

    const storeStats = stores.map(store => {
      const storeRevenues = filteredRevenues.filter(r => r.storeId === store.id);
      const storeTotal = storeRevenues.reduce((sum, r) => sum + r.amount, 0);
      return {
        storeId: store.id,
        storeName: store.name,
        total: storeTotal,
        count: storeRevenues.length
      };
    }).sort((a, b) => b.total - a.total);

    return {
      totalRevenue,
      totalCount: filteredRevenues.length,
      dailyCount: dailyRevenues.length,
      weeklyCount: weeklyRevenues.length,
      monthlyCount: monthlyRevenues.length,
      averageDaily,
      storeStats
    };
  }, [filteredRevenues, stores]);

  // Prepare chart data
  const chartData = useMemo(() => {
    // Daily trend chart data
    const dailyData = filteredRevenues
      .filter(r => r.period === 'daily')
      .reduce((acc, revenue) => {
        const dateKey = revenue.date.toISOString().split('T')[0];
        acc[dateKey] = (acc[dateKey] || 0) + revenue.amount;
        return acc;
      }, {} as Record<string, number>);

    const dailyTrend = Object.entries(dailyData)
      .map(([date, amount]) => ({
        date: new Date(date).toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' }),
        amount
      }))
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14); // Last 14 days

    // Store comparison data
    const storeComparison = stats.storeStats.slice(0, 6).map((store, index) => ({
      name: store.storeName,
      amount: store.total,
      fill: COLORS[index % COLORS.length]
    }));

    return { dailyTrend, storeComparison };
  }, [filteredRevenues, stats.storeStats]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getPeriodDisplayName = (period: Revenue['period']) => {
    switch (period) {
      case 'daily': return 'Günlük';
      case 'weekly': return 'Haftalık';
      case 'monthly': return 'Aylık';
      default: return period;
    }
  };

  const exportToCSV = () => {
    const headers = ['Mağaza', 'Periyot', 'Tutar', 'Tarih', 'Raporlayan', 'Kayıt Tarihi', 'Notlar'];
    const csvData = filteredRevenues.map(revenue => [
      revenue.storeName,
      getPeriodDisplayName(revenue.period),
      revenue.amount,
      revenue.date.toLocaleDateString('tr-TR'),
      revenue.reportedBy,
      revenue.reportedAt.toLocaleDateString('tr-TR'),
      revenue.notes || ''
    ]);

    const csvContent = [headers, ...csvData]
      .map(row => row.map(field => `"${field}"`).join(','))
      .join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `ciro_raporu_${new Date().toISOString().split('T')[0]}.csv`;
    link.click();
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
        <div className="flex-1">
          <h2 className="text-2xl font-bold gradient-text">Ciro Raporları</h2>
          <p className="text-muted-foreground">Detaylı ciro analizi ve raporlar</p>
        </div>
        <Button onClick={exportToCSV} variant="outline" className="gap-2">
          <Download className="h-4 w-4" />
          Excel İndir
        </Button>
      </div>

      {/* Filters */}
      <Card className="border-0 shadow-medium">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-lg">
            <Filter className="h-5 w-5" />
            Filtreler
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="space-y-2">
              <Label>Periyot</Label>
              <Select value={selectedPeriod} onValueChange={(value) => setSelectedPeriod(value as 'all' | Revenue['period'])}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tümü</SelectItem>
                  <SelectItem value="daily">Günlük</SelectItem>
                  <SelectItem value="weekly">Haftalık</SelectItem>
                  <SelectItem value="monthly">Aylık</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Mağaza</Label>
              <Select value={selectedStore} onValueChange={setSelectedStore}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tüm Mağazalar</SelectItem>
                  {stores.map(store => (
                    <SelectItem key={store.id} value={store.id}>
                      {store.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label>Ay</Label>
              <Input
                type="month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
              />
            </div>

            <div className="space-y-2">
              <Label>Arama</Label>
              <Input
                placeholder="Mağaza, personel ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Statistics Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-0 shadow-medium bg-gradient-to-br from-blue-50 to-indigo-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl">
                <DollarSign className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Toplam Ciro</p>
                <p className="text-xl font-bold text-blue-700">
                  {formatCurrency(stats.totalRevenue)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-medium bg-gradient-to-br from-green-50 to-emerald-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
                <BarChart3 className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Toplam Kayıt</p>
                <p className="text-xl font-bold text-green-700">{stats.totalCount}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-medium bg-gradient-to-br from-purple-50 to-violet-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl">
                <TrendingUp className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Günlük Ort.</p>
                <p className="text-xl font-bold text-purple-700">
                  {formatCurrency(stats.averageDaily)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-medium bg-gradient-to-br from-orange-50 to-red-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl">
                <Store className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Aktif Mağaza</p>
                <p className="text-xl font-bold text-orange-700">{stores.length}</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Daily Trend Chart */}
        <Card className="border-0 shadow-medium">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Günlük Ciro Trendi (Son 14 Gün)
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={chartData.dailyTrend}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis 
                    tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
                    fontSize={12}
                  />
                  <Tooltip 
                    formatter={(value: number) => [formatCurrency(value), 'Ciro']}
                    labelStyle={{ color: '#374151' }}
                  />
                  <Line 
                    type="monotone" 
                    dataKey="amount" 
                    stroke="#3b82f6" 
                    strokeWidth={3}
                    dot={{ fill: '#3b82f6', strokeWidth: 2, r: 4 }}
                  />
                </LineChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Store Comparison Chart */}
        <Card className="border-0 shadow-medium">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Store className="h-5 w-5" />
              Mağaza Karşılaştırması
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData.storeComparison}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis 
                    dataKey="name" 
                    fontSize={12}
                    angle={-45}
                    textAnchor="end"
                    height={80}
                  />
                  <YAxis 
                    tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
                    fontSize={12}
                  />
                  <Tooltip 
                    formatter={(value: number) => [formatCurrency(value), 'Ciro']}
                    labelStyle={{ color: '#374151' }}
                  />
                  <Bar dataKey="amount" radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Detailed Table */}
      <Card className="border-0 shadow-medium">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Calendar className="h-5 w-5" />
            Detaylı Ciro Listesi
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mağaza</TableHead>
                  <TableHead>Periyot</TableHead>
                  <TableHead className="text-right">Tutar</TableHead>
                  <TableHead>Tarih</TableHead>
                  <TableHead>Raporlayan</TableHead>
                  <TableHead>Kayıt Tarihi</TableHead>
                  <TableHead>Notlar</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRevenues.map((revenue) => (
                  <TableRow key={revenue.id}>
                    <TableCell className="font-medium">
                      <div className="flex items-center gap-2">
                        <Store className="h-4 w-4 text-muted-foreground" />
                        {revenue.storeName}
                      </div>
                    </TableCell>
                    <TableCell>
                      <Badge variant="secondary">
                        {getPeriodDisplayName(revenue.period)}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-right font-semibold">
                      {formatCurrency(revenue.amount)}
                    </TableCell>
                    <TableCell>
                      {revenue.date.toLocaleDateString('tr-TR')}
                    </TableCell>
                    <TableCell>{revenue.reportedBy}</TableCell>
                    <TableCell>
                      {revenue.reportedAt.toLocaleDateString('tr-TR')} {revenue.reportedAt.toLocaleTimeString('tr-TR', { hour: '2-digit', minute: '2-digit' })}
                    </TableCell>
                    <TableCell>
                      {revenue.notes && (
                        <div className="max-w-xs truncate" title={revenue.notes}>
                          {revenue.notes}
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            
            {filteredRevenues.length === 0 && (
              <div className="text-center py-8 text-muted-foreground">
                <Store className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Seçilen kriterlere uygun ciro kaydı bulunamadı</p>
              </div>
            )}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}