import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Textarea } from './ui/textarea';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from './ui/dialog';
import { Clock, MapPin, User, AlertTriangle, CheckCircle, Image } from 'lucide-react';
import type { Incident } from '../App';

interface IncidentDashboardProps {
  incidents: Incident[];
  onUpdateStatus: (id: string, status: Incident['status'], assignedTo?: string, notes?: string) => void;
  getIncidentTypeIcon: (type: Incident['type']) => string;
  getStatusColor: (status: Incident['status']) => string;
  getPriorityColor: (priority: Incident['priority']) => string;
}

const statusLabels = {
  reported: 'Bildirildi',
  acknowledged: 'Onaylandı',
  responding: 'Müdahale Ediliyor',
  resolved: 'Çözüldü'
};

const priorityLabels = {
  low: 'Düşük',
  medium: 'Orta', 
  high: 'Yüksek',
  critical: 'Kritik'
};

const teams = {
  health: ['Sağlık Ekibi', 'Dr. Mehmet Yılmaz', 'Hemşire Ayşe Kaya'],
  fire: ['İtfaiye Ekibi', 'Yangın Güvenlik Ekibi', 'Teknik Ekip'],
  security: ['Güvenlik Ekibi', 'Güvenlik Amiri', 'Polis'],
  technical: ['Teknik Ekip', 'Elektrikçi', 'Tesisatçı'],
  cleaning: ['Temizlik Ekibi', 'Temizlik Sorumlusu', 'Hijyen Uzmanı'],
  other: ['Genel Ekip', 'Yönetim', 'Temizlik Ekibi']
};

export function IncidentDashboard({ incidents, onUpdateStatus, getIncidentTypeIcon, getStatusColor, getPriorityColor }: IncidentDashboardProps) {
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);
  const [newStatus, setNewStatus] = useState<Incident['status']>('reported');
  const [assignedTo, setAssignedTo] = useState('');
  const [notes, setNotes] = useState('');

  const getTimeAgo = (timestamp: Date) => {
    const now = new Date();
    const diffMs = now.getTime() - timestamp.getTime();
    const diffMins = Math.floor(diffMs / 60000);
    
    if (diffMins < 1) return 'Az önce';
    if (diffMins < 60) return `${diffMins} dakika önce`;
    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours} saat önce`;
    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays} gün önce`;
  };

  const handleUpdateStatus = () => {
    if (selectedIncident) {
      onUpdateStatus(selectedIncident.id, newStatus, assignedTo, notes);
      setSelectedIncident(null);
      setNotes('');
    }
  };

  const openIncidentDialog = (incident: Incident) => {
    setSelectedIncident(incident);
    setNewStatus(incident.status);
    setAssignedTo(incident.assignedTo || '');
    setNotes(incident.notes || '');
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-semibold gradient-text">Son Olaylar</h2>
        <Badge variant="outline" className="shadow-soft">
          {incidents.length} olay
        </Badge>
      </div>

      {incidents.length === 0 ? (
        <Card className="shadow-medium">
          <CardContent className="flex flex-col items-center justify-center py-12">
            <div className="w-16 h-16 bg-gradient-to-br from-green-500 to-emerald-600 rounded-2xl flex items-center justify-center mb-4 shadow-soft">
              <CheckCircle className="h-8 w-8 text-white" />
            </div>
            <p className="text-muted-foreground text-lg">Şu anda aktif olay bulunmuyor</p>
            <p className="text-sm text-muted-foreground mt-1">Harika! Tüm olaylar çözülmüş durumda.</p>
          </CardContent>
        </Card>
      ) : (
        <div className="space-y-4">
          {incidents.map((incident, index) => (
            <Card 
              key={incident.id} 
              className="cursor-pointer shadow-medium border-0"
            >
              <CardContent className="p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-50 to-indigo-100 rounded-xl flex items-center justify-center shadow-soft">
                      <span className="text-2xl">{getIncidentTypeIcon(incident.type)}</span>
                    </div>
                    <div className="flex gap-2 flex-wrap">
                      <Badge variant={getStatusColor(incident.status) as any} className="shadow-soft">
                        {statusLabels[incident.status]}
                      </Badge>
                      {incident.priority && (
                        <Badge variant={getPriorityColor(incident.priority) as any} className="shadow-soft">
                          {priorityLabels[incident.priority]}
                        </Badge>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-2 text-sm text-muted-foreground bg-gray-50 px-3 py-1 rounded-full">
                    <Clock className="h-3 w-3" />
                    {getTimeAgo(incident.timestamp)}
                  </div>
                </div>

                <h3 className="font-semibold mb-3 text-lg">{incident.description}</h3>
                
                <div className="space-y-2 text-sm text-muted-foreground mb-4">
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 bg-blue-100 rounded-lg flex items-center justify-center">
                      <MapPin className="h-3 w-3 text-blue-600" />
                    </div>
                    <span>{incident.location}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="w-5 h-5 bg-green-100 rounded-lg flex items-center justify-center">
                      <User className="h-3 w-3 text-green-600" />
                    </div>
                    <span>{incident.reporter}</span>
                  </div>
                  {incident.assignedTo && (
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 bg-orange-100 rounded-lg flex items-center justify-center">
                        <AlertTriangle className="h-3 w-3 text-orange-600" />
                      </div>
                      <span>Atanan: <span className="font-medium text-foreground">{incident.assignedTo}</span></span>
                    </div>
                  )}
                </div>

                {/* Display images if available */}
                {incident.images && incident.images.length > 0 && (
                  <div className="mb-4 p-3 bg-gray-50 rounded-xl">
                    <div className="flex items-center gap-2 text-sm font-medium text-muted-foreground mb-3">
                      <div className="w-5 h-5 bg-purple-100 rounded-lg flex items-center justify-center">
                        <Image className="h-3 w-3 text-purple-600" />
                      </div>
                      {incident.images.length} fotoğraf
                    </div>
                    <div className="flex gap-2 overflow-x-auto pb-2">
                      {incident.images.map((image, index) => (
                        <div key={index} className="relative flex-shrink-0">
                          <img
                            src={image}
                            alt={`Olay fotoğrafı ${index + 1}`}
                            className="w-20 h-20 object-cover rounded-xl border-2 border-white shadow-soft"
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                <Dialog>
                  <DialogTrigger asChild>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="w-full shadow-soft border-primary/20 hover:border-primary/40 hover:bg-primary/5 rounded-xl"
                      onClick={() => openIncidentDialog(incident)}
                    >
                      <span>Durum Güncelle</span>
                    </Button>
                  </DialogTrigger>
                  <DialogContent aria-describedby="incident-update-description" className="max-w-md mx-auto shadow-xl-custom border-0">
                    <DialogHeader className="text-center">
                      <DialogTitle className="text-xl gradient-text">Olay Durumu Güncelle</DialogTitle>
                      <DialogDescription id="incident-update-description" className="text-muted-foreground">
                        Bu olayın durumunu güncelleyin, ekip atayın ve notlar ekleyin.
                      </DialogDescription>
                    </DialogHeader>
                    
                    {selectedIncident && (
                      <div className="space-y-5">
                        <div className="p-4 bg-gradient-to-br from-gray-50 to-blue-50/50 rounded-xl border">
                          <div className="flex items-start gap-3 mb-2">
                            <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-lg flex items-center justify-center flex-shrink-0">
                              <span className="text-lg text-white">{getIncidentTypeIcon(selectedIncident.type)}</span>
                            </div>
                            <div className="flex-1 min-w-0">
                              <p className="font-semibold text-foreground leading-tight">{selectedIncident.description}</p>
                              <p className="text-sm text-muted-foreground mt-1">{selectedIncident.location}</p>
                            </div>
                          </div>
                          {selectedIncident.priority && (
                            <Badge variant={getPriorityColor(selectedIncident.priority) as any} className="shadow-soft">
                              {priorityLabels[selectedIncident.priority]} Öncelik
                            </Badge>
                          )}
                        </div>

                        {/* Show images in dialog if available */}
                        {selectedIncident.images && selectedIncident.images.length > 0 && (
                          <div className="p-4 bg-gradient-to-br from-purple-50 to-pink-50/50 rounded-xl">
                            <p className="text-sm font-semibold mb-3 flex items-center gap-2">
                              <Image className="h-4 w-4" />
                              Olay Fotoğrafları ({selectedIncident.images.length})
                            </p>
                            <div className="grid grid-cols-2 gap-3">
                              {selectedIncident.images.map((image, index) => (
                                <div key={index} className="relative">
                                  <img
                                    src={image}
                                    alt={`Olay fotoğrafı ${index + 1}`}
                                    className="w-full h-28 object-cover rounded-lg border-2 border-white shadow-soft"
                                  />
                                </div>
                              ))}
                            </div>
                          </div>
                        )}

                        <div className="space-y-3">
                          <label className="text-sm font-semibold text-foreground">Durum</label>
                          <Select value={newStatus} onValueChange={(value) => setNewStatus(value as Incident['status'])}>
                            <SelectTrigger className="h-12 shadow-soft border-gray-200 hover:border-primary/40 focus:ring-2 focus:ring-primary/20 rounded-xl">
                              <SelectValue />
                            </SelectTrigger>
                            <SelectContent className="shadow-xl-custom border-0">
                              <SelectItem value="reported" className="hover-lift">📋 Bildirildi</SelectItem>
                              <SelectItem value="acknowledged" className="hover-lift">✅ Onaylandı</SelectItem>
                              <SelectItem value="responding" className="hover-lift">🚀 Müdahale Ediliyor</SelectItem>
                              <SelectItem value="resolved" className="hover-lift">✨ Çözüldü</SelectItem>
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-3">
                          <label className="text-sm font-semibold text-foreground">Atanan Ekip/Kişi</label>
                          <Select value={assignedTo} onValueChange={setAssignedTo}>
                            <SelectTrigger className="h-12 shadow-soft border-gray-200 hover:border-primary/40 focus:ring-2 focus:ring-primary/20 rounded-xl">
                              <SelectValue placeholder="Ekip seçin..." />
                            </SelectTrigger>
                            <SelectContent className="shadow-xl-custom border-0">
                              {teams[selectedIncident.type]?.map((team) => (
                                <SelectItem key={team} value={team} className="hover-lift">
                                  👥 {team}
                                </SelectItem>
                              ))}
                            </SelectContent>
                          </Select>
                        </div>

                        <div className="space-y-3">
                          <label className="text-sm font-semibold text-foreground">Notlar</label>
                          <Textarea
                            value={notes}
                            onChange={(e) => setNotes(e.target.value)}
                            placeholder="Müdahale notları, ek bilgiler..."
                            rows={3}
                            className="shadow-soft border-gray-200 hover:border-primary/40 focus:ring-2 focus:ring-primary/20 rounded-xl resize-none"
                          />
                        </div>

                        <div className="flex gap-3 pt-2">
                          <Button 
                            onClick={handleUpdateStatus} 
                            className="flex-1 h-12 bg-gradient-to-r from-primary to-blue-700 hover:from-blue-700 hover:to-indigo-700 shadow-medium hover:shadow-lg rounded-xl font-semibold"
                          >
                            ✅ Güncelle
                          </Button>
                          <Button 
                            variant="outline" 
                            onClick={() => setSelectedIncident(null)}
                            className="h-12 px-6 shadow-soft border-gray-200 hover:bg-gray-50 rounded-xl"
                          >
                            ❌ İptal
                          </Button>
                        </div>
                      </div>
                    )}
                  </DialogContent>
                </Dialog>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}