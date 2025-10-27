import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from './ui/dialog';
import { Clock, MapPin, User, Search, Filter, Image, Eye } from 'lucide-react';
import type { Incident } from '../App';

interface IncidentListProps {
  incidents: Incident[];
  onUpdateStatus: (id: string, status: Incident['status'], assignedTo?: string, notes?: string) => void;
  getIncidentTypeIcon: (type: Incident['type']) => string;
  getStatusColor: (status: Incident['status']) => string;
}

const statusLabels = {
  reported: 'Bildirildi',
  acknowledged: 'Onaylandı',
  responding: 'Müdahale Ediliyor',
  resolved: 'Çözüldü'
};

const typeLabels = {
  health: 'Sağlık Acil Durumu',
  fire: 'Yangın',
  security: 'Güvenlik Sorunu',
  technical: 'Elektrik-Su Arızası',
  cleaning: 'Temizlik Sorunu',
  other: 'Diğer'
};

export function IncidentList({ incidents, onUpdateStatus, getIncidentTypeIcon, getStatusColor }: IncidentListProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [typeFilter, setTypeFilter] = useState<string>('all');
  const [sortBy, setSortBy] = useState<'timestamp' | 'status'>('timestamp');
  const [selectedImages, setSelectedImages] = useState<string[]>([]);
  const [isImageDialogOpen, setIsImageDialogOpen] = useState(false);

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

  const filteredIncidents = incidents
    .filter(incident => {
      const matchesSearch = incident.description.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           incident.location.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           incident.reporter.toLowerCase().includes(searchTerm.toLowerCase());
      
      const matchesStatus = statusFilter === 'all' || incident.status === statusFilter;
      const matchesType = typeFilter === 'all' || incident.type === typeFilter;
      
      return matchesSearch && matchesStatus && matchesType;
    })
    .sort((a, b) => {
      if (sortBy === 'timestamp') {
        return new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime();
      } else {
        const statusOrder = ['reported', 'acknowledged', 'responding', 'resolved'];
        return statusOrder.indexOf(a.status) - statusOrder.indexOf(b.status);
      }
    });

  const quickStatusUpdate = (incident: Incident, newStatus: Incident['status']) => {
    onUpdateStatus(incident.id, newStatus);
  };

  const openImageDialog = (images: string[]) => {
    setSelectedImages(images);
    setIsImageDialogOpen(true);
  };

  return (
    <div className="space-y-4">
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Filter className="h-5 w-5" />
            Tüm Olaylar ({incidents.length})
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Search and Filters */}
          <div className="space-y-3">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-gray-400" />
              <Input
                placeholder="Olay açıklaması, konum veya kişi ara..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10"
              />
            </div>
            
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
              <Select value={statusFilter} onValueChange={setStatusFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Durum filtresi" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tüm Durumlar</SelectItem>
                  <SelectItem value="reported">Bildirildi</SelectItem>
                  <SelectItem value="acknowledged">Onaylandı</SelectItem>
                  <SelectItem value="responding">Müdahale Ediliyor</SelectItem>
                  <SelectItem value="resolved">Çözüldü</SelectItem>
                </SelectContent>
              </Select>

              <Select value={typeFilter} onValueChange={setTypeFilter}>
                <SelectTrigger>
                  <SelectValue placeholder="Tür filtresi" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">Tüm Türler</SelectItem>
                  <SelectItem value="health">Sağlık Acil Durumu</SelectItem>
                  <SelectItem value="fire">Yangın</SelectItem>
                  <SelectItem value="security">Güvenlik Sorunu</SelectItem>
                  <SelectItem value="technical">Elektrik-Su Arızası</SelectItem>
                  <SelectItem value="cleaning">Temizlik Sorunu</SelectItem>
                  <SelectItem value="other">Diğer</SelectItem>
                </SelectContent>
              </Select>

              <Select value={sortBy} onValueChange={(value) => setSortBy(value as 'timestamp' | 'status')}>
                <SelectTrigger>
                  <SelectValue placeholder="Sıralama" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="timestamp">Zamana Göre</SelectItem>
                  <SelectItem value="status">Duruma Göre</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Incidents List */}
      <div className="space-y-3">
        {filteredIncidents.length === 0 ? (
          <Card>
            <CardContent className="text-center py-8">
              <p className="text-muted-foreground">
                {searchTerm || statusFilter !== 'all' || typeFilter !== 'all' 
                  ? 'Filtrelere uygun olay bulunamadı'
                  : 'Henüz hiç olay kaydedilmemiş'
                }
              </p>
            </CardContent>
          </Card>
        ) : (
          filteredIncidents.map((incident) => (
            <Card key={incident.id} className="hover:shadow-md transition-shadow">
              <CardContent className="p-4">
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <span className="text-xl">{getIncidentTypeIcon(incident.type)}</span>
                    <div>
                      <Badge variant={getStatusColor(incident.status) as any}>
                        {statusLabels[incident.status]}
                      </Badge>
                      <p className="text-xs text-muted-foreground mt-1">
                        {typeLabels[incident.type]}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-sm text-muted-foreground">
                    <Clock className="h-3 w-3" />
                    {getTimeAgo(incident.timestamp)}
                  </div>
                </div>

                <h3 className="font-medium mb-2">{incident.description}</h3>
                
                <div className="space-y-1 text-sm text-muted-foreground mb-3">
                  <div className="flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    {incident.location}
                  </div>
                  <div className="flex items-center gap-1">
                    <User className="h-3 w-3" />
                    {incident.reporter}
                  </div>
                  {incident.assignedTo && (
                    <div className="flex items-center gap-1">
                      <span className="h-3 w-3 text-center">👤</span>
                      Atanan: {incident.assignedTo}
                    </div>
                  )}
                  {incident.notes && (
                    <div className="mt-2 p-2 bg-gray-50 rounded text-xs">
                      <strong>Notlar:</strong> {incident.notes}
                    </div>
                  )}
                </div>

                {/* Display images if available */}
                {incident.images && incident.images.length > 0 && (
                  <div className="mb-3">
                    <div className="flex items-center justify-between mb-2">
                      <div className="flex items-center gap-1 text-sm text-muted-foreground">
                        <Image className="h-3 w-3" />
                        {incident.images.length} fotoğraf
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => openImageDialog(incident.images!)}
                        className="h-6 px-2 text-xs"
                      >
                        <Eye className="h-3 w-3 mr-1" />
                        Görüntüle
                      </Button>
                    </div>
                    <div className="flex gap-2 overflow-x-auto">
                      {incident.images.map((image, index) => (
                        <img
                          key={index}
                          src={image}
                          alt={`Olay fotoğrafı ${index + 1}`}
                          className="w-16 h-16 object-cover rounded border flex-shrink-0 cursor-pointer"
                          onClick={() => openImageDialog(incident.images!)}
                        />
                      ))}
                    </div>
                  </div>
                )}

                {/* Quick Status Actions */}
                {incident.status !== 'resolved' && (
                  <div className="flex gap-2 flex-wrap">
                    {incident.status === 'reported' && (
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => quickStatusUpdate(incident, 'acknowledged')}
                      >
                        Onayla
                      </Button>
                    )}
                    
                    {(incident.status === 'reported' || incident.status === 'acknowledged') && (
                      <Button 
                        size="sm" 
                        variant="outline"
                        onClick={() => quickStatusUpdate(incident, 'responding')}
                      >
                        Müdahale Et
                      </Button>
                    )}
                    
                    {incident.status === 'responding' && (
                      <Button 
                        size="sm" 
                        variant="outline"
                        className="text-green-600 border-green-600"
                        onClick={() => quickStatusUpdate(incident, 'resolved')}
                      >
                        Çöz
                      </Button>
                    )}
                  </div>
                )}

                {incident.status === 'resolved' && (
                  <div className="flex items-center gap-1 text-sm text-green-600">
                    <span>✓</span>
                    Olay çözüldü - {incident.timestamp.toLocaleDateString('tr-TR')}
                  </div>
                )}
              </CardContent>
            </Card>
          ))
        )}
      </div>

      {/* Image View Dialog */}
      <Dialog open={isImageDialogOpen} onOpenChange={setIsImageDialogOpen}>
        <DialogContent className="max-w-2xl" aria-describedby="image-dialog-description">
          <DialogHeader>
            <DialogTitle>Olay Fotoğrafları</DialogTitle>
            <DialogDescription id="image-dialog-description">
              Olay ile ilgili çekilmiş fotoğrafları büyük boyutta görüntüleyebilirsiniz.
            </DialogDescription>
          </DialogHeader>
          <div className="grid grid-cols-1 gap-4 max-h-96 overflow-y-auto">
            {selectedImages.map((image, index) => (
              <img
                key={index}
                src={image}
                alt={`Olay fotoğrafı ${index + 1}`}
                className="w-full rounded-lg border"
              />
            ))}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}