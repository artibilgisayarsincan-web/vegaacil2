import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Badge } from './ui/badge';
import { Button } from './ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { ScrollArea } from './ui/scroll-area';
import { 
  Megaphone, Clock, User, AlertCircle, Info, AlertTriangle,
  ChevronRight, Calendar
} from 'lucide-react';
import type { Announcement, AuthUser } from '../App';

interface AnnouncementsListProps {
  announcements: Announcement[];
  currentUser: AuthUser;
  onViewAll: () => void;
  onMarkAsRead: (announcementId: string, userId: string) => Promise<void>;
}

export function AnnouncementsList({ announcements, currentUser, onViewAll, onMarkAsRead }: AnnouncementsListProps) {
  const [selectedAnnouncement, setSelectedAnnouncement] = useState<Announcement | null>(null);
  const [isDetailOpen, setIsDetailOpen] = useState(false);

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

  const truncateText = (text: string, maxLength: number = 120) => {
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

  if (announcements.length === 0) {
    return null;
  }

  // Show only the latest announcement
  const latestAnnouncement = announcements[0];
  const isLatestRead = latestAnnouncement?.readBy.includes(currentUser.id) || false;
  const unreadCount = announcements.filter(a => !a.readBy.includes(currentUser.id)).length;

  return (
    <>
      <Card className="border-0 shadow-medium bg-gradient-to-br from-blue-50 via-blue-100/80 to-indigo-100/60 hover-lift animate-slide-up relative">
        <CardHeader className="pb-2">
          <CardTitle className="flex items-center gap-2 text-blue-900 text-lg">
            <div className="w-8 h-8 bg-gradient-to-br from-blue-600 to-indigo-700 rounded-lg flex items-center justify-center shadow-soft">
              <Megaphone className="h-4 w-4 text-white" />
            </div>
            <span className="gradient-text">Son Duyuru</span>
            {!isLatestRead && (
              <div className="w-2 h-2 bg-red-500 rounded-full animate-pulse-soft ml-1" />
            )}
            {unreadCount > 0 && (
              <Badge variant="destructive" className="ml-auto text-xs animate-pulse-soft">
                {unreadCount} yeni
              </Badge>
            )}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3 pt-0">
          {/* Latest Announcement - Compact */}
          <div
            onClick={() => openAnnouncementDetail(latestAnnouncement)}
            className={`group p-3 bg-white/90 backdrop-blur-sm rounded-lg border cursor-pointer transition-all duration-300 hover:shadow-medium animate-scale-in hover-lift ${
              !isLatestRead ? 'border-blue-300 bg-blue-50/50' : 'border-white/50 hover:border-blue-200'
            }`}
          >
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-2 flex-1 min-w-0">
                <div className="w-6 h-6 bg-gradient-to-br from-blue-100 to-indigo-100 rounded-md flex items-center justify-center flex-shrink-0">
                  {getPriorityIcon(latestAnnouncement.priority)}
                </div>
                <h4 className={`font-medium line-clamp-1 flex-1 text-sm group-hover:text-blue-900 transition-colors duration-300 ${
                  !isLatestRead ? 'text-blue-900 font-semibold' : 'text-gray-900'
                }`}>
                  {latestAnnouncement.title}
                </h4>
                {!isLatestRead && (
                  <div className="w-2 h-2 bg-blue-600 rounded-full flex-shrink-0 animate-pulse-soft" />
                )}
              </div>
              <ChevronRight className="h-4 w-4 text-gray-400 flex-shrink-0 ml-1 group-hover:text-blue-600 transition-colors duration-300" />
            </div>
            
            <p className="text-xs text-gray-600 mb-2 line-clamp-2 leading-relaxed">
              {truncateText(latestAnnouncement.content.replace(/\n/g, ' '), 100)}
            </p>
            
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-1 text-gray-500">
                <User className="h-3 w-3" />
                <span className="truncate max-w-20">{latestAnnouncement.author}</span>
              </div>
              <div className="flex items-center gap-1 text-gray-500">
                <Clock className="h-3 w-3" />
                <span>{getTimeAgo(latestAnnouncement.createdAt)}</span>
              </div>
            </div>
          </div>
          
          {/* View All Button - Compact */}
          {announcements.length > 1 && (
            <Button 
              variant="outline" 
              onClick={onViewAll}
              className="w-full h-8 bg-gradient-to-r from-white to-blue-50 hover:from-blue-50 hover:to-blue-100 border-blue-200 text-blue-700 hover:text-blue-800 shadow-soft rounded-lg text-xs transition-all duration-300 hover-scale"
            >
              <Megaphone className="h-3 w-3 mr-1" />
              Tüm Duyuruları Gör ({announcements.length})
              {unreadCount > 1 && (
                <Badge variant="destructive" className="ml-2 text-xs h-4 px-1">
                  {unreadCount - 1}
                </Badge>
              )}
            </Button>
          )}
        </CardContent>
      </Card>

      {/* Announcement Detail Dialog */}
      <Dialog open={isDetailOpen} onOpenChange={closeAnnouncementDetail}>
        <DialogContent className="max-w-2xl max-h-[85vh] shadow-2xl border-0" aria-describedby="announcement-detail-description">
          <DialogHeader className="pb-4">
            <div className="flex items-center gap-3 mb-3">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center shadow-soft">
                {selectedAnnouncement && getPriorityIcon(selectedAnnouncement.priority)}
              </div>
              <div className="flex-1">
                <DialogTitle className="text-2xl gradient-text leading-tight">
                  {selectedAnnouncement?.title}
                </DialogTitle>
                {selectedAnnouncement && (
                  <Badge variant={getPriorityColor(selectedAnnouncement.priority) as any} className="mt-1 shadow-soft">
                    {getPriorityLabel(selectedAnnouncement.priority)} Öncelik
                  </Badge>
                )}
              </div>
            </div>
            <DialogDescription id="announcement-detail-description" className="text-muted-foreground">
              Duyuru detayları ve tam içeriği
            </DialogDescription>
          </DialogHeader>
          
          {selectedAnnouncement && (
            <div className="space-y-5 animate-fade-in">
              {/* Announcement Meta */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 bg-gradient-to-r from-gray-50 to-blue-50/50 rounded-xl border shadow-soft">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-green-100 rounded-lg flex items-center justify-center">
                    <User className="h-4 w-4 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Yayınlayan</p>
                    <p className="font-semibold text-gray-800">{selectedAnnouncement.author}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                    <Calendar className="h-4 w-4 text-blue-600" />
                  </div>
                  <div className="text-right">
                    <p className="text-sm text-gray-500">Tarih</p>
                    <p className="font-semibold text-gray-800">{selectedAnnouncement.createdAt.toLocaleDateString('tr-TR', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric'
                    })}</p>
                    <p className="text-xs text-gray-500">{selectedAnnouncement.createdAt.toLocaleTimeString('tr-TR', {
                      hour: '2-digit',
                      minute: '2-digit'
                    })}</p>
                  </div>
                </div>
              </div>

              {/* Announcement Content */}
              <div className="bg-gradient-to-br from-white to-gray-50/50 rounded-xl p-5 border shadow-soft">
                <ScrollArea className="max-h-96">
                  <div className="pr-4">
                    <div className="prose prose-sm max-w-none">
                      {selectedAnnouncement.content.split('\n').map((paragraph, index) => {
                        if (paragraph.trim() === '') {
                          return <div key={index} className="h-3" />;
                        }
                        
                        // Check for special formatting
                        if (paragraph.startsWith('📋') || paragraph.startsWith('⚠️') || paragraph.startsWith('•')) {
                          return (
                            <div key={index} className="flex items-start gap-2 my-3 p-2 bg-blue-50 rounded-lg">
                              <span className="text-lg">{paragraph.charAt(0)}</span>
                              <p className="font-medium text-gray-800 flex-1">
                                {paragraph.substring(1).trim()}
                              </p>
                            </div>
                          );
                        }
                        
                        return (
                          <p key={index} className="text-gray-700 mb-4 leading-relaxed">
                            {paragraph}
                          </p>
                        );
                      })}
                    </div>
                  </div>
                </ScrollArea>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2 border-t border-gray-200">
                <Button 
                  variant="outline" 
                  onClick={closeAnnouncementDetail}
                  className="flex-1 h-12 shadow-soft hover:shadow-medium rounded-xl font-semibold"
                >
                  ✅ Anladım
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </>
  );
}