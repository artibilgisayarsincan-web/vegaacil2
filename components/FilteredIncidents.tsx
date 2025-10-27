import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { ScrollArea } from './ui/scroll-area';
import { 
  ArrowLeft, Clock, MapPin, User, AlertTriangle, Filter,
  Search, CheckCircle, Clock3, Play, XCircle, Calendar
} from 'lucide-react';
import type { Incident } from '../App';

interface FilteredIncidentsProps {
  incidents: Incident[];
  title: string;
  subtitle: string;
  onUpdateStatus: (id: string, status: Incident['status'], assignedTo?: string, notes?: string) => void;
  getIncidentTypeIcon: (type: Incident['type']) => string;
  getStatusColor: (status: Incident['status']) => string;
  getPriorityColor: (priority: Incident['priority']) => string;
  onBack: () => void;
}

export function FilteredIncidents({ 
  incidents, 
  title, 
  subtitle,
  onUpdateStatus, 
  getIncidentTypeIcon, 
  getStatusColor, 
  getPriorityColor,
  onBack 
}: FilteredIncidentsProps) {
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | Incident['status']>('all');
  const [typeFilter, setTypeFilter] = useState<'all' | Incident['type']>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | Incident['priority']>('all');

  const getStatusLabel = (status: Incident['status']) => {
    switch (status) {
      case 'reported': return 'Bildirildi';
      case 'acknowledged': return 'Onaylandı';
      case 'responding': return 'Müdahale Ediliyor';
      case 'resolved': return 'Çözüldü';
      default: return status;
    }
  };

  const getStatusIcon = (status: Incident['status']) => {
    switch (status) {
      case 'reported': return <AlertTriangle className="h-4 w-4" />;
      case 'acknowledged': return <CheckCircle className="h-4 w-4" />;
      case 'responding': return <Play className="h-4 w-4" />;
      case 'resolved': return <CheckCircle className="h-4 w-4" />;
      default: return <AlertTriangle className="h-4 w-4" />;
    }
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

  const getPriorityLabel = (priority: Incident['priority']) => {
    switch (priority) {
      case 'critical': return 'Kritik';
      case 'high': return 'Yüksek';
      case 'medium': return 'Orta';
      case 'low': return 'Düşük';
      default: return priority || 'Orta';
    }
  };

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
    return date.toLocaleDateString('tr-TR');
  };

  const openIncidentDetail = (incident: Incident) => {
    setSelectedIncident(incident);
    setIsDetailOpen(true);
  };

  const closeIncidentDetail = () => {
    setIsDetailOpen(false);
    setSelectedIncident(null);
  };

  // Filter incidents
  const filteredIncidents = incidents.filter(incident => {
    const matchesSearch = incident.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         incident.location.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         incident.reporter.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesStatus = statusFilter === 'all' || incident.status === statusFilter;
    const matchesType = typeFilter === 'all' || incident.type === typeFilter;
    const matchesPriority = priorityFilter === 'all' || incident.priority === priorityFilter;
    
    return matchesSearch && matchesStatus && matchesType && matchesPriority;
  });

  return (
    <>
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
            <h2 className="text-2xl font-semibold text-gray-900">{title}</h2>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>
        </div>

        {/* Search and Filters */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Olay ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <Select value={statusFilter} onValueChange={(value: any) => setStatusFilter(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Durum Filtresi" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tüm Durumlar</SelectItem>
                <SelectItem value="reported">Bildirildi</SelectItem>
                <SelectItem value="acknowledged">Onaylandı</SelectItem>
                <SelectItem value="responding">Müdahale Ediliyor</SelectItem>
                <SelectItem value="resolved">Çözüldü</SelectItem>
              </SelectContent>
            </Select>

            <Select value={typeFilter} onValueChange={(value: any) => setTypeFilter(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Tür Filtresi" />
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

            <Select value={priorityFilter} onValueChange={(value: any) => setPriorityFilter(value)}>
              <SelectTrigger>
                <SelectValue placeholder="Öncelik Filtresi" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Tüm Öncelikler</SelectItem>
                <SelectItem value="critical">Kritik</SelectItem>
                <SelectItem value="high">Yüksek</SelectItem>
                <SelectItem value="medium">Orta</SelectItem>
                <SelectItem value="low">Düşük</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* Results Summary */}
        <div className="flex items-center justify-between">
          <p className="text-sm text-muted-foreground">
            {filteredIncidents.length} olay bulundu
          </p>
          {(searchQuery || statusFilter !== 'all' || typeFilter !== 'all' || priorityFilter !== 'all') && (
            <Button 
              variant="ghost" 
              size="sm"
              onClick={() => {
                setSearchQuery('');
                setStatusFilter('all');
                setTypeFilter('all');
                setPriorityFilter('all');
              }}
            >
              Filtreleri Temizle
            </Button>
          )}
        </div>

        {/* Incidents List */}
        <div className="space-y-4">
          {filteredIncidents.length === 0 ? (
            <Card className="p-8 text-center">
              <div className="text-muted-foreground">
                <AlertTriangle className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Aradığınız kriterlere uygun olay bulunamadı.</p>
              </div>
            </Card>
          ) : (
            filteredIncidents.map((incident) => (
              <Card key={incident.id} className="hover:shadow-lg transition-shadow duration-200">
                <CardContent className="p-4">
                  <div 
                    onClick={() => openIncidentDetail(incident)}
                    className="cursor-pointer"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3">
                        <div className="text-2xl">
                          {getIncidentTypeIcon(incident.type)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <h3 className="font-medium text-gray-900 mb-1">
                            {incident.description}
                          </h3>
                          <div className="flex flex-wrap items-center gap-2">
                            <Badge variant={getStatusColor(incident.status) as any} className="text-xs">
                              {getStatusIcon(incident.status)}
                              <span className="ml-1">{getStatusLabel(incident.status)}</span>
                            </Badge>
                            <Badge variant={getPriorityColor(incident.priority) as any} className="text-xs">
                              {getPriorityLabel(incident.priority)}
                            </Badge>
                          </div>
                        </div>
                      </div>
                    </div>
                    
                    <div className="space-y-2 text-sm text-gray-600">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4" />
                        <span className="truncate">{incident.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4" />
                        <span className="truncate">{incident.reporter}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock className="h-4 w-4" />
                        <span>{getTimeAgo(incident.timestamp)}</span>
                      </div>
                      {incident.assignedTo && (
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4" />
                          <span className="truncate">Atanan: {incident.assignedTo}</span>
                        </div>
                      )}
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))
          )}
        </div>
      </div>

      {/* Incident Detail Dialog */}
      <Dialog open={isDetailOpen} onOpenChange={closeIncidentDetail}>
        <DialogContent className="max-w-2xl max-h-[80vh]" aria-describedby="incident-detail-description">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-2">
              {selectedIncident && (
                <span className="text-2xl">{getIncidentTypeIcon(selectedIncident.type)}</span>
              )}
              <DialogTitle className="text-xl">
                {selectedIncident?.description}
              </DialogTitle>
            </div>
            <DialogDescription id="incident-detail-description">
              Olay detayları ve durum bilgileri
            </DialogDescription>
          </DialogHeader>
          
          {selectedIncident && (
            <ScrollArea className="max-h-96">
              <div className="space-y-4 pr-4">
                {/* Status and Priority */}
                <div className="flex flex-wrap gap-2">
                  <Badge variant={getStatusColor(selectedIncident.status) as any}>
                    {getStatusIcon(selectedIncident.status)}
                    <span className="ml-1">{getStatusLabel(selectedIncident.status)}</span>
                  </Badge>
                  <Badge variant={getPriorityColor(selectedIncident.priority) as any}>
                    {getPriorityLabel(selectedIncident.priority)}
                  </Badge>
                </div>

                {/* Details */}
                <div className="space-y-3">
                  <div className="p-3 bg-gray-50 rounded-lg">
                    <div className="grid gap-3">
                      <div className="flex items-center gap-2">
                        <MapPin className="h-4 w-4 text-gray-500" />
                        <span className="font-medium">Konum:</span>
                        <span>{selectedIncident.location}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <User className="h-4 w-4 text-gray-500" />
                        <span className="font-medium">Rapor Eden:</span>
                        <span>{selectedIncident.reporter}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Calendar className="h-4 w-4 text-gray-500" />
                        <span className="font-medium">Tarih:</span>
                        <span>{selectedIncident.timestamp.toLocaleString('tr-TR')}</span>
                      </div>
                      {selectedIncident.assignedTo && (
                        <div className="flex items-center gap-2">
                          <CheckCircle className="h-4 w-4 text-gray-500" />
                          <span className="font-medium">Atanan:</span>
                          <span>{selectedIncident.assignedTo}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {selectedIncident.notes && (
                    <div className="p-3 bg-blue-50 rounded-lg">
                      <h4 className="font-medium mb-2">Notlar:</h4>
                      <p className="text-sm text-gray-700">{selectedIncident.notes}</p>
                    </div>
                  )}
                </div>

                {/* Action Buttons */}
                <div className="flex gap-2 pt-4 border-t">
                  <Button 
                    variant="outline" 
                    onClick={closeIncidentDetail}
                    className="flex-1"
                  >
                    Kapat
                  </Button>
                </div>
              </div>
            </ScrollArea>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}