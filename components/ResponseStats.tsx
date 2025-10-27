import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Progress } from './ui/progress';
import { 
  ArrowLeft, Clock, TrendingUp, TrendingDown, Target,
  AlertTriangle, CheckCircle, BarChart3, Calendar, Filter
} from 'lucide-react';
import type { Incident } from '../App';

interface ResponseStatsProps {
  incidents: Incident[];
  onBack: () => void;
}

export function ResponseStats({ incidents, onBack }: ResponseStatsProps) {
  const [timeFilter, setTimeFilter] = useState<'7d' | '30d' | '90d' | 'all'>('30d');
  const [typeFilter, setTypeFilter] = useState<'all' | Incident['type']>('all');

  // Calculate response times (mock data for demonstration)
  const calculateResponseStats = () => {
    const now = new Date();
    const filterDate = new Date();
    
    switch (timeFilter) {
      case '7d':
        filterDate.setDate(now.getDate() - 7);
        break;
      case '30d':
        filterDate.setDate(now.getDate() - 30);
        break;
      case '90d':
        filterDate.setDate(now.getDate() - 90);
        break;
      default:
        filterDate.setFullYear(2000); // All time
    }

    let filteredIncidents = incidents.filter(incident => 
      incident.timestamp >= filterDate &&
      (typeFilter === 'all' || incident.type === typeFilter)
    );

    // Mock response time calculations (in minutes)
    const responseTimes = filteredIncidents.map((incident, index) => {
      // Generate realistic response times based on priority and type
      let baseTime = 5; // 5 minutes base
      
      switch (incident.priority) {
        case 'critical': baseTime = 2; break;
        case 'high': baseTime = 4; break;
        case 'medium': baseTime = 8; break;
        case 'low': baseTime = 15; break;
      }
      
      switch (incident.type) {
        case 'health': baseTime *= 0.8; break;
        case 'fire': baseTime *= 0.6; break;
        case 'security': baseTime *= 0.9; break;
        case 'technical': baseTime *= 1.2; break;
        case 'cleaning': baseTime *= 1.5; break;
      }
      
      // Add some randomness
      const randomFactor = 0.5 + Math.random();
      return Math.round(baseTime * randomFactor * 10) / 10;
    });

    const avgResponseTime = responseTimes.length > 0 
      ? responseTimes.reduce((sum, time) => sum + time, 0) / responseTimes.length 
      : 0;

    const fastResponses = responseTimes.filter(time => time <= 5).length;
    const slowResponses = responseTimes.filter(time => time > 10).length;

    return {
      totalIncidents: filteredIncidents.length,
      avgResponseTime: Math.round(avgResponseTime * 10) / 10,
      fastResponses,
      slowResponses,
      responseTimes,
      onTimePercentage: filteredIncidents.length > 0 ? Math.round((fastResponses / filteredIncidents.length) * 100) : 0
    };
  };

  const getTypeLabel = (type: Incident['type']) => {
    switch (type) {
      case 'health': return 'Sağlık';
      case 'fire': return 'Yangın';
      case 'security': return 'Güvenlik';
      case 'technical': return 'Teknik';
      case 'cleaning': return 'Temizlik';
      case 'other': return 'Diğer';
      default: return type;
    }
  };

  const getTimeFilterLabel = (filter: string) => {
    switch (filter) {
      case '7d': return 'Son 7 Gün';
      case '30d': return 'Son 30 Gün';
      case '90d': return 'Son 90 Gün';
      case 'all': return 'Tüm Zamanlar';
      default: return filter;
    }
  };

  const stats = calculateResponseStats();

  // Performance benchmarks
  const performanceTargets = {
    critical: 2, // 2 minutes
    high: 5,     // 5 minutes
    medium: 10,  // 10 minutes
    low: 20      // 20 minutes
  };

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
          <h2 className="text-2xl font-semibold text-gray-900">Yanıt Süresi İstatistikleri</h2>
          <p className="text-sm text-muted-foreground">
            Acil durum müdahale performansı analizi
          </p>
        </div>
      </div>

      {/* Filters */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <Select value={timeFilter} onValueChange={(value: any) => setTimeFilter(value)}>
          <SelectTrigger>
            <Calendar className="h-4 w-4 mr-2" />
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="7d">Son 7 Gün</SelectItem>
            <SelectItem value="30d">Son 30 Gün</SelectItem>
            <SelectItem value="90d">Son 90 Gün</SelectItem>
            <SelectItem value="all">Tüm Zamanlar</SelectItem>
          </SelectContent>
        </Select>

        <Select value={typeFilter} onValueChange={(value: any) => setTypeFilter(value)}>
          <SelectTrigger>
            <Filter className="h-4 w-4 mr-2" />
            <SelectValue placeholder="Olay Türü" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">Tüm Türler</SelectItem>
            <SelectItem value="health">Sağlık</SelectItem>
            <SelectItem value="fire">Yangın</SelectItem>
            <SelectItem value="security">Güvenlik</SelectItem>
            <SelectItem value="technical">Teknik</SelectItem>
            <SelectItem value="cleaning">Temizlik</SelectItem>
            <SelectItem value="other">Diğer</SelectItem>
          </SelectContent>
        </Select>
      </div>

      {/* Key Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <Card className="bg-gradient-to-br from-blue-50 to-blue-100">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500 rounded-lg">
                <Clock className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-xl font-bold text-blue-700">{stats.avgResponseTime}dk</p>
                <p className="text-sm text-blue-600">Ortalama Yanıt</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-green-50 to-green-100">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-green-500 rounded-lg">
                <Target className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-xl font-bold text-green-700">{stats.onTimePercentage}%</p>
                <p className="text-sm text-green-600">Hedef İçinde</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-emerald-50 to-emerald-100">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-500 rounded-lg">
                <TrendingUp className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-xl font-bold text-emerald-700">{stats.fastResponses}</p>
                <p className="text-sm text-emerald-600">Hızlı Yanıt</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gradient-to-br from-red-50 to-red-100">
          <CardContent className="p-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-red-500 rounded-lg">
                <TrendingDown className="h-5 w-5 text-white" />
              </div>
              <div>
                <p className="text-xl font-bold text-red-700">{stats.slowResponses}</p>
                <p className="text-sm text-red-600">Yavaş Yanıt</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Performance Analysis */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <BarChart3 className="h-5 w-5" />
            Performans Analizi
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Overall Performance */}
          <div>
            <div className="flex justify-between items-center mb-2">
              <span className="text-sm font-medium">Genel Performans</span>
              <span className="text-sm text-muted-foreground">{stats.onTimePercentage}%</span>
            </div>
            <Progress 
              value={stats.onTimePercentage} 
              className="h-2"
            />
          </div>

          {/* Priority-based targets */}
          <div className="space-y-4">
            <h4 className="font-medium">Öncelik Bazlı Hedefler</h4>
            
            {Object.entries(performanceTargets).map(([priority, targetTime]) => {
              const priorityIncidents = incidents.filter(i => i.priority === priority);
              const priorityCount = priorityIncidents.length;
              const successRate = priorityCount > 0 ? Math.max(0, 100 - (stats.avgResponseTime / targetTime) * 20) : 0;
              
              const getPriorityLabel = (p: string) => {
                switch (p) {
                  case 'critical': return 'Kritik';
                  case 'high': return 'Yüksek';
                  case 'medium': return 'Orta';
                  case 'low': return 'Düşük';
                  default: return p;
                }
              };

              const getPriorityColor = (p: string) => {
                switch (p) {
                  case 'critical': return 'text-red-600';
                  case 'high': return 'text-orange-600';
                  case 'medium': return 'text-blue-600';
                  case 'low': return 'text-green-600';
                  default: return 'text-gray-600';
                }
              };

              return (
                <div key={priority} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                  <div className="flex items-center gap-3">
                    <Badge variant="outline" className={getPriorityColor(priority)}>
                      {getPriorityLabel(priority)}
                    </Badge>
                    <span className="text-sm">Hedef: {targetTime} dakika</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm text-muted-foreground">
                      {priorityCount} olay
                    </span>
                    <div className="w-16">
                      <Progress value={Math.round(successRate)} className="h-2" />
                    </div>
                    <span className="text-sm font-medium w-12">
                      {Math.round(successRate)}%
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Recommendations */}
          <div className="p-4 bg-blue-50 rounded-lg border border-blue-200">
            <h4 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
              <CheckCircle className="h-4 w-4" />
              Öneriler
            </h4>
            <ul className="text-sm text-blue-800 space-y-1">
              {stats.avgResponseTime > 5 && (
                <li>• Ortalama yanıt süresini iyileştirmek için ekip sayısını artırın</li>
              )}
              {stats.slowResponses > stats.totalIncidents * 0.2 && (
                <li>• Yavaş yanıt oranı yüksek, süreç optimizasyonu gerekli</li>
              )}
              {stats.onTimePercentage < 80 && (
                <li>• Hedef başarı oranını artırmak için eğitim programları düzenleyin</li>
              )}
              {stats.onTimePercentage >= 90 && (
                <li>• Mükemmel performans! Mevcut süreçleri koruyun</li>
              )}
            </ul>
          </div>
        </CardContent>
      </Card>

      {/* Time Period Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Dönem Özeti ({getTimeFilterLabel(timeFilter)})</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="text-center p-4 bg-gray-50 rounded-lg">
              <p className="text-2xl font-bold text-gray-900">{stats.totalIncidents}</p>
              <p className="text-sm text-gray-600">Toplam Olay</p>
            </div>
            <div className="text-center p-4 bg-green-50 rounded-lg">
              <p className="text-2xl font-bold text-green-700">{stats.fastResponses}</p>
              <p className="text-sm text-green-600">Hızlı Müdahale (&le;5dk)</p>
            </div>
            <div className="text-center p-4 bg-red-50 rounded-lg">
              <p className="text-2xl font-bold text-red-700">{stats.slowResponses}</p>
              <p className="text-sm text-red-600">Yavaş Müdahale (&gt;10dk)</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}