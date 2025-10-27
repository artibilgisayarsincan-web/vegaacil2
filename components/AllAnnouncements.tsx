import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { ScrollArea } from './ui/scroll-area';
import { Input } from './ui/input';
import { 
  Megaphone, Clock, User, AlertCircle, Info, AlertTriangle,
  ChevronRight, Calendar, ArrowLeft, Search, Filter
} from 'lucide-react';
import type { Announcement, AuthUser } from '../App';

interface AllAnnouncementsProps {
  announcements: Announcement[];
  currentUser: AuthUser;
  onBack: () => void;
  onMarkAsRead: (announcementId: string, userId: string) => Promise<void>;
}

export function AllAnnouncements({ announcements, currentUser, onBack, onMarkAsRead }: AllAnnouncementsProps) {
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'urgent' | 'high' | 'normal'>('all');

  const getPriorityIcon = (priority: Announcement['priority']) => {
    switch (priority) {
      case 'urgent': return <AlertTriangle className="h-4 w-4 text-red-600" />;
      case 'high': return <AlertCircle className="h-4 w-4 text-orange-600" />;
      case 'normal': return <Info className="h-4 w-4 text-blue-600" />;
      default: return <Info className="h-4 w-4 text-blue-600" />;
    }
  };

  const getPriorityColor = (priority: Announcement['priority']) => {
    switch (priority) {
      case 'urgent': return 'destructive';
      case 'high': return 'default';
      case 'normal': return 'secondary';
      default: return 'secondary';
    }
  };

  const getPriorityLabel = (priority: Announcement['priority']) => {
    switch (priority) {
      case 'urgent': return 'Acil';
      case 'high': return 'Yüksek';
      case 'normal': return 'Normal';
      default: return 'Normal';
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
    if (diffDays < 7) return `${diffDays} gün önce`;
    return date.toLocaleDateString('tr-TR');
  };

  const truncateText = (text: string, maxLength: number = 150) => {
    if (text.length <= maxLength) return text;
    return text.substring(0, maxLength).trim() + '...';
  };

  const openAnnouncementDetail = async (announcement: Announcement) => {
    setSelectedAnnouncement(announcement);
    setIsDetailOpen(true);
    
    // Mark as read when opening
    if (!announcement.readBy.includes(currentUser.id)) {
      await onMarkAsRead(announcement.id, currentUser.id);
    }
  };

  const closeAnnouncementDetail = () => {
    setIsDetailOpen(false);
    setSelectedAnnouncement(null);
  };

  // Filter announcements based on search and priority
  const filteredAnnouncements = announcements.filter(announcement => {
    const matchesSearch = announcement.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         announcement.content.toLowerCase().includes(searchQuery.toLowerCase()) ||
                         announcement.author.toLowerCase().includes(searchQuery.toLowerCase());
    
    const matchesPriority = priorityFilter === 'all' || announcement.priority === priorityFilter;
    
    return matchesSearch && matchesPriority;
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
            <h2 className="text-2xl font-semibold text-gray-900">Tüm Duyurular</h2>
            <p className="text-sm text-muted-foreground">
              {filteredAnnouncements.length} duyuru bulundu
            </p>
          </div>
        </div>

        {/* Search and Filter */}
        <div className="space-y-3">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Duyuru ara..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10"
            />
          </div>
          
          <div className="flex gap-2 overflow-x-auto pb-2">
            <Button
              variant={priorityFilter === 'all' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setPriorityFilter('all')}
              className="whitespace-nowrap"
            >
              <Filter className="h-3 w-3 mr-1" />
              Tümü ({announcements.length})
            </Button>
            <Button
              variant={priorityFilter === 'urgent' ? 'destructive' : 'outline'}
              size="sm"
              onClick={() => setPriorityFilter('urgent')}
              className="whitespace-nowrap"
            >
              <AlertTriangle className="h-3 w-3 mr-1" />
              Acil ({announcements.filter(a => a.priority === 'urgent').length})
            </Button>
            <Button
              variant={priorityFilter === 'high' ? 'default' : 'outline'}
              size="sm"
              onClick={() => setPriorityFilter('high')}
              className="whitespace-nowrap"
            >
              <AlertCircle className="h-3 w-3 mr-1" />
              Yüksek ({announcements.filter(a => a.priority === 'high').length})
            </Button>
            <Button
              variant={priorityFilter === 'normal' ? 'secondary' : 'outline'}
              size="sm"
              onClick={() => setPriorityFilter('normal')}
              className="whitespace-nowrap"
            >
              <Info className="h-3 w-3 mr-1" />
              Normal ({announcements.filter(a => a.priority === 'normal').length})
            </Button>
          </div>
        </div>

        {/* Announcements List */}
        <div className="space-y-4">
          {filteredAnnouncements.length === 0 ? (
            <Card className="p-8 text-center">
              <div className="text-muted-foreground">
                <Megaphone className="h-12 w-12 mx-auto mb-4 opacity-50" />
                <p>Aradığınız kriterlere uygun duyuru bulunamadı.</p>
              </div>
            </Card>
          ) : (
            filteredAnnouncements.map((announcement) => {
              const isRead = announcement.readBy.includes(currentUser.id);
              return (
              <Card key={announcement.id} className={`hover:shadow-lg transition-shadow duration-200 ${
                !isRead ? 'bg-blue-50/50 border-blue-200' : ''
              }`}>
                <CardContent className="p-4">
                  <div 
                    onClick={() => openAnnouncementDetail(announcement)}
                    className="cursor-pointer"
                  >
                    <div className="flex items-start justify-between mb-3">
                      <div className="flex items-center gap-3 flex-1 min-w-0">
                        {getPriorityIcon(announcement.priority)}
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <h3 className={`font-medium truncate mb-1 ${
                              !isRead ? 'text-blue-900 font-semibold' : 'text-gray-900'
                            }`}>
                              {announcement.title}
                            </h3>
                            {!isRead && (
                              <div className="w-2 h-2 bg-blue-600 rounded-full animate-pulse-soft flex-shrink-0" />
                            )}
                          </div>
                          <div className="flex items-center gap-2">
                            <Badge variant={getPriorityColor(announcement.priority) as any} className="text-xs">
                              {getPriorityLabel(announcement.priority)}
                            </Badge>
                          </div>
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0 ml-2" />
                    </div>
                    
                    <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                      {truncateText(announcement.content.replace(/\n/g, ' '))}
                    </p>
                    
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-gray-500">
                      <div className="flex items-center gap-1">
                        <User className="h-3 w-3" />
                        <span className="truncate">{announcement.author}</span>
                      </div>
                      <div className="flex items-center gap-1">
                        <Clock className="h-3 w-3" />
                        <span>{getTimeAgo(announcement.createdAt)}</span>
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            );})
          )}
        </div>
      </div>

      {/* Announcement Detail Dialog */}
      <Dialog open={isDetailOpen} onOpenChange={closeAnnouncementDetail}>
        <DialogContent className="max-w-2xl max-h-[80vh]" aria-describedby="announcement-detail-description">
          <DialogHeader>
            <div className="flex items-center gap-2 mb-2">
              {selectedAnnouncement && getPriorityIcon(selectedAnnouncement.priority)}
              <DialogTitle className="text-xl">
                {selectedAnnouncement?.title}
              </DialogTitle>
              {selectedAnnouncement && (
                <Badge variant={getPriorityColor(selectedAnnouncement.priority) as any}>
                  {getPriorityLabel(selectedAnnouncement.priority)}
                </Badge>
              )}
            </div>
            <DialogDescription id="announcement-detail-description">
              Duyuru detayları ve tam içeriği
            </DialogDescription>
          </DialogHeader>
          
          {selectedAnnouncement && (
            <div className="space-y-4">
              {/* Announcement Meta */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 bg-gray-50 rounded-lg border">
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <User className="h-4 w-4" />
                  <span className="font-medium">{selectedAnnouncement.author}</span>
                </div>
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar className="h-4 w-4" />
                  <span>{selectedAnnouncement.createdAt.toLocaleDateString('tr-TR', {
                    year: 'numeric',
                    month: 'long',
                    day: 'numeric',
                    hour: '2-digit',
                    minute: '2-digit'
                  })}</span>
                </div>
              </div>

              {/* Announcement Content */}
              <ScrollArea className="max-h-96">
                <div className="pr-4">
                  <div className="prose prose-sm max-w-none">
                    {selectedAnnouncement.content.split('\n').map((paragraph, index) => {
                      if (paragraph.trim() === '') {
                        return <br key={index} />;
                      }
                      
                      // Check for special formatting
                      if (paragraph.startsWith('📋') || paragraph.startsWith('⚠️') || paragraph.startsWith('•')) {
                        return (
                          <p key={index} className="font-medium text-gray-800 my-2">
                            {paragraph}
                          </p>
                        );
                      }
                      
                      return (
                        <p key={index} className="text-gray-700 mb-3 leading-relaxed">
                          {paragraph}
                        </p>
                      );
                    })}
                  </div>
                </div>
              </ScrollArea>

              {/* Action Buttons */}
              <div className="flex gap-2 pt-4 border-t">
                <Button 
                  variant="outline" 
                  onClick={closeAnnouncementDetail}
                  className="flex-1"
                >
                  Kapat
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}