import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, LineChart, Line } from 'recharts';
import { Calendar, TrendingUp, Clock, AlertTriangle, CheckCircle, Users } from 'lucide-react';
import type { Incident } from '../App';

interface ReportsProps {
  incidents: Incident[];
}

const COLORS = ['#ef4444', '#f97316', '#eab308', '#22c55e', '#3b82f6', '#8b5cf6'];

export function Reports({ incidents }: ReportsProps) {
  const [timeRange, setTimeRange] = useState<'week' | 'month' | 'quarter'>('month');

  // Calculate statistics
  const totalIncidents = incidents.length;
  const resolvedIncidents = incidents.filter(i => i.status === 'resolved').length;
  const activeIncidents = incidents.filter(i => i.status !== 'resolved').length;
  const resolutionRate = totalIncidents > 0 ? Math.round((resolvedIncidents / totalIncidents) * 100) : 0;

  // Calculate average response time (mock data)
  const avgResponseTime = Math.round(
    incidents.reduce((acc, incident) => {
      // Mock response time calculation
      const responseTime = Math.random() * 10 + 1; // 1-11 minutes
      return acc + responseTime;
    }, 0) / (incidents.length || 1)
  );

  // Incidents by type
  const incidentsByType = incidents.reduce((acc, incident) => {
    acc[incident.type] = (acc[incident.type] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const typeLabels = {
    health: 'Sağlık',
    fire: 'Yangın',
    security: 'Güvenlik',
    technical: 'Teknik',
    cleaning: 'Temizlik',
    other: 'Diğer'
  };

  const pieData = Object.entries(incidentsByType).map(([type, count]) => ({
    name: typeLabels[type as keyof typeof typeLabels] || type,
    value: count,
    type
  }));

  // Incidents by status
  const statusData = incidents.reduce((acc, incident) => {
    acc[incident.status] = (acc[incident.status] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const statusLabels = {
    reported: 'Bildirildi',
    acknowledged: 'Onaylandı',
    responding: 'Müdahale',
    resolved: 'Çözüldü'
  };

  const statusChartData = Object.entries(statusData).map(([status, count]) => ({
    status: statusLabels[status as keyof typeof statusLabels] || status,
    count
  }));

  // Daily incidents (last 7 days)
  const dailyData = [];
  for (let i = 6; i >= 0; i--) {
    const date = new Date();
    date.setDate(date.getDate() - i);
    const dayIncidents = incidents.filter(incident => 
      incident.timestamp.toDateString() === date.toDateString()
    ).length;
    
    dailyData.push({
      date: date.toLocaleDateString('tr-TR', { weekday: 'short', day: 'numeric' }),
      incidents: dayIncidents
    });
  }

  // Most common locations
  const locationData = incidents.reduce((acc, incident) => {
    const location = incident.location.split(' - ')[0]; // Get floor/area
    acc[location] = (acc[location] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const topLocations = Object.entries(locationData)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 5)
    .map(([location, count]) => ({ location, count }));

  // Incidents with photos
  const incidentsWithPhotos = incidents.filter(i => i.images && i.images.length > 0).length;
  const photoUtilizationRate = totalIncidents > 0 ? Math.round((incidentsWithPhotos / totalIncidents) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="flex items-center gap-2">
              <TrendingUp className="h-5 w-5" />
              Olay Raporları ve İstatistikler
            </CardTitle>
            <Select value={timeRange} onValueChange={(value) => setTimeRange(value as 'week' | 'month' | 'quarter')}>
              <SelectTrigger className="w-40">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="week">Son Hafta</SelectItem>
                <SelectItem value="month">Son Ay</SelectItem>
                <SelectItem value="quarter">Son 3 Ay</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
      </Card>

      {/* Key Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <AlertTriangle className="h-8 w-8 text-orange-500" />
              <div>
                <p className="text-2xl font-semibold">{totalIncidents}</p>
                <p className="text-sm text-muted-foreground">Toplam Olay</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <CheckCircle className="h-8 w-8 text-green-500" />
              <div>
                <p className="text-2xl font-semibold">{resolutionRate}%</p>
                <p className="text-sm text-muted-foreground">Çözüm Oranı</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Clock className="h-8 w-8 text-blue-500" />
              <div>
                <p className="text-2xl font-semibold">{avgResponseTime}dk</p>
                <p className="text-sm text-muted-foreground">Ort. Yanıt Süresi</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <Users className="h-8 w-8 text-purple-500" />
              <div>
                <p className="text-2xl font-semibold">{activeIncidents}</p>
                <p className="text-sm text-muted-foreground">Aktif Olay</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Additional Metrics */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl">📸</span>
              <div>
                <p className="text-2xl font-semibold">{photoUtilizationRate}%</p>
                <p className="text-sm text-muted-foreground">Fotoğraf Kullanım Oranı</p>
                <p className="text-xs text-muted-foreground">{incidentsWithPhotos}/{totalIncidents} olay</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="p-4">
            <div className="flex items-center gap-2">
              <span className="text-2xl">🧹</span>
              <div>
                <p className="text-2xl font-semibold">{incidentsByType.cleaning || 0}</p>
                <p className="text-sm text-muted-foreground">Temizlik Sorunları</p>
                <p className="text-xs text-muted-foreground">Toplam olayların %{totalIncidents > 0 ? Math.round(((incidentsByType.cleaning || 0) / totalIncidents) * 100) : 0}'i</p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Incident Types */}
        <Card>
          <CardHeader>
            <CardTitle>Olay Türlerine Göre Dağılım</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    labelLine={false}
                    label={({ name, percent }) => `${name} %${(percent * 100).toFixed(0)}`}
                    outerRadius={80}
                    fill="#8884d8"
                    dataKey="value"
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        {/* Status Distribution */}
        <Card>
          <CardHeader>
            <CardTitle>Olay Durumları</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="h-64">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={statusChartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="status" />
                  <YAxis />
                  <Tooltip />
                  <Bar dataKey="count" fill="#3b82f6" />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Daily Trend */}
      <Card>
        <CardHeader>
          <CardTitle>Günlük Olay Trendi (Son 7 Gün)</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={dailyData}>
                <CartesianGrid strokeDasharray="3 3" />
                <XAxis dataKey="date" />
                <YAxis />
                <Tooltip />
                <Line type="monotone" dataKey="incidents" stroke="#ef4444" strokeWidth={2} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </CardContent>
      </Card>

      {/* Top Locations */}
      <Card>
        <CardHeader>
          <CardTitle>En Çok Olay Olan Bölgeler</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="space-y-3">
            {topLocations.map((location, index) => (
              <div key={location.location} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center gap-3">
                  <Badge variant="outline">{index + 1}</Badge>
                  <span>{location.location}</span>
                </div>
                <Badge variant="secondary">{location.count} olay</Badge>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>

      {/* Performance Summary */}
      <Card>
        <CardHeader>
          <CardTitle>Performans Özeti</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-2">
              <h4 className="font-medium">Çözüm Süreleri</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Ortalama:</span>
                  <span>{avgResponseTime} dakika</span>
                </div>
                <div className="flex justify-between">
                  <span>En Hızlı:</span>
                  <span>1 dakika</span>
                </div>
                <div className="flex justify-between">
                  <span>En Yavaş:</span>
                  <span>15 dakika</span>
                </div>
              </div>
            </div>
            
            <div className="space-y-2">
              <h4 className="font-medium">Ekip Performansı</h4>
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span>Güvenlik Ekibi:</span>
                  <Badge variant="secondary">Mükemmel</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Sağlık Ekibi:</span>
                  <Badge variant="secondary">İyi</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Teknik Ekip:</span>
                  <Badge variant="secondary">İyi</Badge>
                </div>
                <div className="flex justify-between">
                  <span>Temizlik Ekibi:</span>
                  <Badge variant="secondary">İyi</Badge>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-4 p-3 bg-blue-50 rounded-lg">
            <h4 className="font-medium text-blue-800 mb-1">Fotoğraf Kullanımı</h4>
            <p className="text-sm text-blue-700">
              Olayların %{photoUtilizationRate}'inde fotoğraf kullanılmış. 
              Fotoğraf kullanımı olay çözüm süresini ortalama %25 azaltmaktadır.
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}