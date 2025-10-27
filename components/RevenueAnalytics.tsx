import React, { useState, useMemo } from 'react';
import { Revenue } from '../hooks/useFirebaseRevenue';
import { RevenueTarget } from '../hooks/useFirebaseTargets';
import { AuthUser } from '../App';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Button } from './ui/button';
import { Badge } from './ui/badge';
import { Tabs, TabsContent, TabsList, TabsTrigger } from './ui/tabs';
import { Progress } from './ui/progress';
import { Alert, AlertDescription } from './ui/alert';
import { ArrowLeft, Target, TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Calendar, BarChart3, Bell, RefreshCw } from 'lucide-react';
import { LineChart, Line, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ComposedChart, Area, AreaChart } from 'recharts';

interface RevenueAnalyticsProps {
  revenues: Revenue[];
  targets: RevenueTarget[];
  currentUser: AuthUser;
  onBack: () => void;
  onSetTargets: () => void;
}

export function RevenueAnalytics({ revenues, targets, currentUser, onBack, onSetTargets }: RevenueAnalyticsProps) {
  const [selectedPeriod, setSelectedPeriod] = useState<'daily' | 'weekly' | 'monthly'>('monthly');
  const [comparisonPeriod, setComparisonPeriod] = useState<'previous' | 'year-over-year'>('previous');

  // Calculate current period performance and targets
  const analytics = useMemo(() => {
    const now = new Date();
    const currentYear = now.getFullYear();
    const currentMonth = now.getMonth() + 1;
    const currentWeek = Math.ceil(now.getDate() / 7);

    // Filter current period revenues
    const currentRevenues = revenues.filter(r => {
      if (selectedPeriod === 'monthly') {
        return r.year === currentYear && r.month === currentMonth && r.period === 'monthly';
      } else if (selectedPeriod === 'weekly') {
        return r.year === currentYear && r.month === currentMonth && r.week === currentWeek && r.period === 'weekly';
      } else {
        return r.year === currentYear && r.month === currentMonth && r.period === 'daily';
      }
    });

    // Filter current targets
    const currentTargets = targets.filter(t => {
      if (selectedPeriod === 'monthly') {
        return t.year === currentYear && t.month === currentMonth && t.period === 'monthly' && t.isActive;
      } else if (selectedPeriod === 'weekly') {
        return t.year === currentYear && t.month === currentMonth && t.period === 'weekly' && t.isActive;
      } else {
        return t.year === currentYear && t.month === currentMonth && t.period === 'daily' && t.isActive;
      }
    });

    // Calculate store performance vs targets
    const storePerformance = Array.from(new Set(revenues.map(r => r.storeId))).map(storeId => {
      const storeRevenues = currentRevenues.filter(r => r.storeId === storeId);
      const storeTarget = currentTargets.find(t => t.storeId === storeId);
      const totalRevenue = storeRevenues.reduce((sum, r) => sum + r.amount, 0);
      const storeName = storeRevenues[0]?.storeName || 'Bilinmeyen';

      let targetAchievement = 0;
      if (storeTarget) {
        targetAchievement = (totalRevenue / storeTarget.targetAmount) * 100;
      }

      return {
        storeId,
        storeName,
        totalRevenue,
        target: storeTarget?.targetAmount || 0,
        targetAchievement,
        hasTarget: !!storeTarget,
        revenueCount: storeRevenues.length
      };
    });

    // Calculate comparison data
    const getComparisonRevenues = () => {
      if (comparisonPeriod === 'previous') {
        if (selectedPeriod === 'monthly') {
          const prevMonth = currentMonth === 1 ? 12 : currentMonth - 1;
          const prevYear = currentMonth === 1 ? currentYear - 1 : currentYear;
          return revenues.filter(r => r.year === prevYear && r.month === prevMonth && r.period === 'monthly');
        } else if (selectedPeriod === 'weekly') {
          const prevWeek = currentWeek === 1 ? 4 : currentWeek - 1;
          return revenues.filter(r => r.year === currentYear && r.month === currentMonth && r.week === prevWeek && r.period === 'weekly');
        } else {
          const yesterday = new Date(now);
          yesterday.setDate(yesterday.getDate() - 1);
          return revenues.filter(r => 
            r.year === yesterday.getFullYear() && 
            r.month === yesterday.getMonth() + 1 && 
            r.day === yesterday.getDate() && 
            r.period === 'daily'
          );
        }
      } else {
        // Year over year
        return revenues.filter(r => {
          if (selectedPeriod === 'monthly') {
            return r.year === currentYear - 1 && r.month === currentMonth && r.period === 'monthly';
          } else if (selectedPeriod === 'weekly') {
            return r.year === currentYear - 1 && r.month === currentMonth && r.week === currentWeek && r.period === 'weekly';
          } else {
            return r.year === currentYear - 1 && r.month === currentMonth && r.day === now.getDate() && r.period === 'daily';
          }
        });
      }
    };

    const comparisonRevenues = getComparisonRevenues();
    const currentTotal = currentRevenues.reduce((sum, r) => sum + r.amount, 0);
    const comparisonTotal = comparisonRevenues.reduce((sum, r) => sum + r.amount, 0);
    const growthRate = comparisonTotal > 0 ? ((currentTotal - comparisonTotal) / comparisonTotal) * 100 : 0;

    // Generate forecast based on trend
    const generateForecast = () => {
      const last30Days = revenues.filter(r => {
        const revenueDate = new Date(r.date);
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
        return revenueDate >= thirtyDaysAgo && r.period === 'daily';
      }).sort((a, b) => a.date.getTime() - b.date.getTime());

      if (last30Days.length < 7) return [];

      const dailyTotals = last30Days.reduce((acc, rev) => {
        const dateKey = rev.date.toISOString().split('T')[0];
        acc[dateKey] = (acc[dateKey] || 0) + rev.amount;
        return acc;
      }, {} as Record<string, number>);

      const values = Object.values(dailyTotals);
      const trend = values.length > 1 ? (values[values.length - 1] - values[0]) / values.length : 0;
      
      const forecast = [];
      const lastValue = values[values.length - 1] || 0;
      
      for (let i = 1; i <= 7; i++) {
        const forecastDate = new Date();
        forecastDate.setDate(forecastDate.getDate() + i);
        const forecastValue = Math.max(0, lastValue + (trend * i));
        
        forecast.push({
          date: forecastDate.toLocaleDateString('tr-TR', { day: '2-digit', month: '2-digit' }),
          predicted: forecastValue,
          confidence: Math.max(0.6, 1 - (i * 0.05)) // Confidence decreases over time
        });
      }

      return forecast;
    };

    const forecastData = generateForecast();

    // Check for missing reports and reminders
    const missingReports = storePerformance.filter(store => {
      if (selectedPeriod === 'daily') {
        const today = new Date().toDateString();
        return !currentRevenues.some(r => r.storeId === store.storeId && r.date.toDateString() === today);
      } else if (selectedPeriod === 'weekly') {
        return store.revenueCount === 0;
      } else {
        return store.revenueCount === 0;
      }
    });

    return {
      storePerformance,
      currentTotal,
      comparisonTotal,
      growthRate,
      forecastData,
      missingReports,
      totalTargets: currentTargets.reduce((sum, t) => sum + t.targetAmount, 0),
      achievedTargets: storePerformance.filter(s => s.targetAchievement >= 100).length,
      totalStoresWithTargets: storePerformance.filter(s => s.hasTarget).length
    };
  }, [revenues, targets, selectedPeriod, comparisonPeriod]);

  const formatCurrency = (amount: number) => {
    return new Intl.NumberFormat('tr-TR', {
      style: 'currency',
      currency: 'TRY',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(amount);
  };

  const getTargetStatus = (achievement: number) => {
    if (achievement >= 100) return { color: 'text-green-600', icon: CheckCircle, label: 'Hedef Ulaşıldı' };
    if (achievement >= 80) return { color: 'text-yellow-600', icon: TrendingUp, label: 'Hedefe Yakın' };
    if (achievement >= 50) return { color: 'text-orange-600', icon: BarChart3, label: 'Orta Performans' };
    return { color: 'text-red-600', icon: TrendingDown, label: 'Düşük Performans' };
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
          <h2 className="text-2xl font-bold gradient-text">Gelişmiş Ciro Analizi</h2>
          <p className="text-muted-foreground">Hedef takibi, karşılaştırma ve tahminleme</p>
        </div>
        <Button onClick={onSetTargets} variant="outline" className="gap-2">
          <Target className="h-4 w-4" />
          Hedef Yönetimi
        </Button>
      </div>

      {/* Period Selection */}
      <Card className="border-0 shadow-medium">
        <CardContent className="p-4">
          <div className="flex flex-wrap gap-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Analiz Periyodu</label>
              <Tabs value={selectedPeriod} onValueChange={(value) => setSelectedPeriod(value as any)}>
                <TabsList>
                  <TabsTrigger value="daily">Günlük</TabsTrigger>
                  <TabsTrigger value="weekly">Haftalık</TabsTrigger>
                  <TabsTrigger value="monthly">Aylık</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Karşılaştırma</label>
              <Tabs value={comparisonPeriod} onValueChange={(value) => setComparisonPeriod(value as any)}>
                <TabsList>
                  <TabsTrigger value="previous">Önceki Dönem</TabsTrigger>
                  <TabsTrigger value="year-over-year">Geçen Yıl</TabsTrigger>
                </TabsList>
              </Tabs>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Reminders and Alerts */}
      {analytics.missingReports.length > 0 && (
        <Alert className="border-amber-200 bg-gradient-to-r from-amber-50 to-yellow-50">
          <Bell className="h-4 w-4" />
          <AlertDescription>
            <div className="flex items-center justify-between">
              <div>
                <strong>{analytics.missingReports.length} mağaza</strong> henüz {selectedPeriod === 'daily' ? 'bugünkü' : selectedPeriod === 'weekly' ? 'haftalık' : 'aylık'} ciro bildirimi yapmadı.
                <div className="text-sm mt-1">
                  {analytics.missingReports.map(store => store.storeName).join(', ')}
                </div>
              </div>
              <Badge variant="secondary" className="bg-amber-100 text-amber-800">
                <AlertTriangle className="h-3 w-3 mr-1" />
                Bekleyen
              </Badge>
            </div>
          </AlertDescription>
        </Alert>
      )}

      {/* Performance Overview */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="border-0 shadow-medium bg-gradient-to-br from-blue-50 to-indigo-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl">
                <BarChart3 className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Toplam Ciro</p>
                <p className="text-xl font-bold text-blue-700">
                  {formatCurrency(analytics.currentTotal)}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-medium bg-gradient-to-br from-green-50 to-emerald-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-green-500 to-green-600 rounded-xl">
                <Target className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Hedef Başarısı</p>
                <p className="text-xl font-bold text-green-700">
                  {analytics.totalStoresWithTargets > 0 ? 
                    `${analytics.achievedTargets}/${analytics.totalStoresWithTargets}` : 
                    'Hedef Yok'
                  }
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-medium bg-gradient-to-br from-purple-50 to-violet-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl">
                {analytics.growthRate >= 0 ? 
                  <TrendingUp className="h-6 w-6 text-white" /> : 
                  <TrendingDown className="h-6 w-6 text-white" />
                }
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Büyüme Oranı</p>
                <p className={`text-xl font-bold ${analytics.growthRate >= 0 ? 'text-green-700' : 'text-red-700'}`}>
                  {analytics.growthRate >= 0 ? '+' : ''}{analytics.growthRate.toFixed(1)}%
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="border-0 shadow-medium bg-gradient-to-br from-orange-50 to-red-50">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-3 bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl">
                <RefreshCw className="h-6 w-6 text-white" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">Tahmin (7 Gün)</p>
                <p className="text-xl font-bold text-orange-700">
                  {analytics.forecastData.length > 0 ? 
                    formatCurrency(analytics.forecastData.reduce((sum, f) => sum + f.predicted, 0)) :
                    'Veri Yetersiz'
                  }
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Store Performance vs Targets */}
      <Card className="border-0 shadow-medium">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Target className="h-5 w-5" />
            Mağaza Hedef Performansı
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-4">
            {analytics.storePerformance.map((store) => {
              const status = getTargetStatus(store.targetAchievement);
              const IconComponent = status.icon;
              
              return (
                <div key={store.storeId} className="p-4 border rounded-xl bg-gradient-to-r from-gray-50 to-white">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <h3 className="font-semibold">{store.storeName}</h3>
                      {store.hasTarget && (
                        <Badge variant="secondary" className={status.color}>
                          <IconComponent className="h-3 w-3 mr-1" />
                          {status.label}
                        </Badge>
                      )}
                      {!store.hasTarget && (
                        <Badge variant="outline">
                          <AlertTriangle className="h-3 w-3 mr-1" />
                          Hedef Belirlenmedi
                        </Badge>
                      )}
                    </div>
                    <div className="text-right">
                      <p className="font-bold">{formatCurrency(store.totalRevenue)}</p>
                      {store.hasTarget && (
                        <p className="text-sm text-muted-foreground">
                          Hedef: {formatCurrency(store.target)}
                        </p>
                      )}
                    </div>
                  </div>
                  
                  {store.hasTarget && (
                    <div className="space-y-2">
                      <div className="flex justify-between text-sm">
                        <span>Hedef Başarısı</span>
                        <span className={status.color}>
                          {store.targetAchievement.toFixed(1)}%
                        </span>
                      </div>
                      <Progress 
                        value={Math.min(store.targetAchievement, 100)} 
                        className="h-2"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Forecast Chart */}
      {analytics.forecastData.length > 0 && (
        <Card className="border-0 shadow-medium">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              7 Günlük Ciro Tahmini
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={analytics.forecastData}>
                  <CartesianGrid strokeDasharray="3 3" opacity={0.3} />
                  <XAxis dataKey="date" fontSize={12} />
                  <YAxis 
                    tickFormatter={(value) => `${(value / 1000).toFixed(0)}K`}
                    fontSize={12}
                  />
                  <Tooltip 
                    formatter={(value: number, name) => [formatCurrency(value), name === 'predicted' ? 'Tahmin' : name]}
                    labelStyle={{ color: '#374151' }}
                  />
                  <Area 
                    type="monotone" 
                    dataKey="predicted" 
                    stroke="#8b5cf6" 
                    fill="#8b5cf6" 
                    fillOpacity={0.2}
                    strokeWidth={2}
                  />
                </AreaChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-4 p-3 bg-gradient-to-r from-purple-50 to-violet-50 rounded-lg">
              <p className="text-sm text-purple-800">
                <strong>Not:</strong> Tahminler son 30 günlük veriye dayanmaktadır. 
                Güvenilirlik oranı zamanla azalır.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Comparison Analysis */}
      <Card className="border-0 shadow-medium">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Dönemsel Karşılaştırma
          </CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-4">
              <h4 className="font-semibold">Ciro Karşılaştırması</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center p-3 bg-blue-50 rounded-lg">
                  <span>Bu Dönem</span>
                  <span className="font-bold text-blue-700">
                    {formatCurrency(analytics.currentTotal)}
                  </span>
                </div>
                <div className="flex justify-between items-center p-3 bg-gray-50 rounded-lg">
                  <span>
                    {comparisonPeriod === 'previous' ? 'Önceki Dönem' : 'Geçen Yıl'}
                  </span>
                  <span className="font-bold text-gray-700">
                    {formatCurrency(analytics.comparisonTotal)}
                  </span>
                </div>
                <div className={`flex justify-between items-center p-3 rounded-lg ${
                  analytics.growthRate >= 0 ? 'bg-green-50' : 'bg-red-50'
                }`}>
                  <span>Değişim</span>
                  <span className={`font-bold flex items-center gap-1 ${
                    analytics.growthRate >= 0 ? 'text-green-700' : 'text-red-700'
                  }`}>
                    {analytics.growthRate >= 0 ? 
                      <TrendingUp className="h-4 w-4" /> : 
                      <TrendingDown className="h-4 w-4" />
                    }
                    {analytics.growthRate >= 0 ? '+' : ''}{analytics.growthRate.toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="font-semibold">Performans Özeti</h4>
              <div className="space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Toplam Hedef</span>
                  <span className="font-medium">{formatCurrency(analytics.totalTargets)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Hedef Tamamlama</span>
                  <span className="font-medium">
                    {analytics.totalTargets > 0 ? 
                      `${((analytics.currentTotal / analytics.totalTargets) * 100).toFixed(1)}%` : 
                      'Hedef Yok'
                    }
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Başarılı Mağaza</span>
                  <span className="font-medium">
                    {analytics.achievedTargets}/{analytics.totalStoresWithTargets}
                  </span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-sm text-muted-foreground">Bekleyen Rapor</span>
                  <span className="font-medium text-amber-600">
                    {analytics.missingReports.length}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}