import React, { useState, useRef, useCallback } from 'react';
import { Button } from './ui/button';
// import { uploadIncidentPhoto } from '../hooks/useIncidents';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Textarea } from './ui/textarea';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from './ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from './ui/dialog';
import { Badge } from './ui/badge';
import { Alert, AlertDescription } from './ui/alert';
import { MapPin, User, Clock, AlertTriangle, Camera, X, ArrowLeft, AlertCircle } from 'lucide-react';
import { toast } from 'sonner@2.0.3';
import type { Incident, AuthUser } from '../App';

interface EmergencyReportFormProps {
  onSubmit: (incident: Omit<Incident, 'id' | 'timestamp' | 'status'>) => Promise<void>;
  onCancel: () => void;
  currentUser: AuthUser;
}

const incidentTypes = [
  { id: 'health', label: 'Sağlık Acil Durumu', icon: '🏥', priority: 'high' },
  { id: 'fire', label: 'Yangın', icon: '🔥', priority: 'critical' },
  { id: 'security', label: 'Güvenlik Sorunu', icon: '🚨', priority: 'high' },
  { id: 'technical', label: 'Elektrik-Su Arızası', icon: '⚡', priority: 'medium' },
  { id: 'cleaning', label: 'Temizlik Sorunu', icon: '🧹', priority: 'low' },
  { id: 'other', label: 'Diğer', icon: '📝', priority: 'medium' }
];

const locations = [
  'Zemin Kat - Ana Giriş',
  'Zemin Kat - Kuzey Kanadı',
  'Zemin Kat - Güney Kanadı',
  'Zemin Kat - Food Court',
  '1. Kat - Kuzey Kanadı',
  '1. Kat - Güney Kanadı',
  '1. Kat - Sinema Önü',
  '1. Kat - Erkek Tuvaleti',
  '1. Kat - Kadın Tuvaleti',
  '2. Kat - Kuzey Kanadı',
  '2. Kat - Güney Kanadı',
  '2. Kat - Teras',
  'Bodrum Kat - Otopark',
  'Bodrum Kat - Teknik Alan',
  'Çatı Katı - Restoran Alanı'
];

export function EmergencyReportForm({ onSubmit, onCancel, currentUser }: EmergencyReportFormProps) {
  const [formData, setFormData] = useState({
    type: '' as Incident['type'] | '',
    description: '',
    location: '',
    reporter: `${currentUser?.name || 'Bilinmeyen'} - ${currentUser?.department || 'Bilinmeyen'}`,
    images: [] as string[],
    priority: 'medium' as Incident['priority']
  });

  const [useGPS, setUseGPS] = useState(false);
  const [gpsLocation, setGpsLocation] = useState<string>('');
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const [isCapturing, setIsCapturing] = useState(false);
  const [cameraError, setCameraError] = useState<string>('');
  
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const startCamera = useCallback(async () => {
    setCameraError('');
    
    // Check if camera API is supported
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      const errorMessage = 'Bu tarayıcıda kamera desteği bulunmuyor.';
      setCameraError(errorMessage);
      toast.error(errorMessage);
      return;
    }

    // Kamera ayarları sırası: Arka kamera -> Ön kamera -> Herhangi bir kamera
    const cameraConfigs = [
      {
        video: { 
          facingMode: 'environment',
          width: { ideal: 1920, min: 640 },
          height: { ideal: 1080, min: 480 }
        }
      },
      {
        video: { 
          facingMode: 'user',
          width: { ideal: 1280, min: 640 },
          height: { ideal: 720, min: 480 }
        }
      },
      {
        video: true
      }
    ];

    for (let i = 0; i < cameraConfigs.length; i++) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia(cameraConfigs[i]);
        
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          streamRef.current = stream;
        }
        return; // Başarılı olursa fonksiyondan çık
      } catch (error) {
        // Son deneme de başarısızsa hata göster
        if (i === cameraConfigs.length - 1) {
          console.error('Error accessing camera:', error);
          let errorMessage = 'Kameraya erişim sağlanamadı.';
          let userFriendlyMessage = '';
          
          if (error instanceof Error) {
            if (error.name === 'NotAllowedError') {
              errorMessage = 'Kamera izni reddedildi.';
              userFriendlyMessage = 'Kamera özelliğini kullanmak için tarayıcı ayarlarından kamera iznini aktifleştirin ve sayfayı yenileyin.';
            } else if (error.name === 'NotFoundError') {
              errorMessage = 'Kamera bulunamadı.';
              userFriendlyMessage = 'Cihazınızda kamera olmayabilir veya başka bir uygulama tarafından kullanılıyor olabilir.';
            } else if (error.name === 'NotReadableError') {
              errorMessage = 'Kamera erişilemez durumda.';
              userFriendlyMessage = 'Kamera başka bir uygulama tarafından kullanılıyor olabilir. Diğer uygulamaları kapatıp tekrar deneyin.';
            } else if (error.name === 'OverconstrainedError') {
              errorMessage = 'Kamera ayarları desteklenmiyor.';
              userFriendlyMessage = 'Cihazınız bu kamera ayarlarını desteklemiyor.';
            }
          }
          
          setCameraError(`${errorMessage} ${userFriendlyMessage}`);
          toast.error(errorMessage);
        }
      }
    }
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
  }, []);

  const capturePhoto = useCallback(() => {
    if (!videoRef.current || !canvasRef.current) return;
    
    if (formData.images.length >= 3) {
      toast.error('En fazla 3 resim ekleyebilirsiniz.');
      return;
    }

    setIsCapturing(true);
    
    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');
    
    if (context) {
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      const imageData = canvas.toDataURL('image/jpeg', 0.8);
      
      setFormData(prev => ({
        ...prev,
        images: [...prev.images, imageData]
      }));
      
      toast.success('Fotoğraf başarıyla eklendi');
    }
    
    setTimeout(() => setIsCapturing(false), 200);
  }, [formData.images.length]);

  const removeImage = (index: number) => {
    setFormData(prev => ({
      ...prev,
      images: prev.images.filter((_, i) => i !== index)
    }));
    toast.success('Fotoğraf kaldırıldı');
  };

  const openCamera = () => {
    setIsCameraOpen(true);
    startCamera();
  };

  const closeCamera = () => {
    setIsCameraOpen(false);
    stopCamera();
    setCameraError('');
  };

  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.type || !formData.description || (!formData.location && !gpsLocation)) {
      toast.error('Lütfen tüm zorunlu alanları doldurun');
      return;
    }

    setIsSubmitting(true);

    try {
      const selectedIncidentType = incidentTypes.find(t => t.id === formData.type);
      const priorityToUse = selectedIncidentType?.priority || 'medium';

      const incidentData = {
        type: formData.type as Incident['type'],
        description: formData.description,
        location: useGPS ? gpsLocation : formData.location,
        reporter: formData.reporter,
        images: formData.images.length > 0 ? formData.images : [],
        priority: priorityToUse as Incident['priority']
      };

      await onSubmit(incidentData);

      // Note: Photo upload would be implemented here with the incident ID from server response
      if (formData.images.length > 0) {
        console.log(`Photos to upload: ${formData.images.length} photos for future incident`);
      }
    } catch (error) {
      console.error('Failed to submit incident:', error);
      toast.error('Olay bildirimi başarısız oldu. Lütfen tekrar deneyin.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGetGPS = () => {
    setUseGPS(true);
    // Simulate GPS detection with more realistic behavior
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          const { latitude, longitude } = position.coords;
          setGpsLocation(`GPS Konumu (${latitude.toFixed(4)}, ${longitude.toFixed(4)}) - 1. Kat Yaklaşık`);
        },
        (error) => {
          console.warn('GPS konum alınamadı:', error?.message || 'Konum servisi kullanılamıyor');
          
          // User-friendly error message
          let errorMessage = 'GPS konumu alınamadı';
          if (error?.code === error?.PERMISSION_DENIED) {
            errorMessage = 'Konum izni reddedildi';
          } else if (error?.code === error?.POSITION_UNAVAILABLE) {
            errorMessage = 'Konum bilgisi mevcut değil';
          } else if (error?.code === error?.TIMEOUT) {
            errorMessage = 'Konum alma zaman aşımına uğradı';
          }
          
          toast.warning(`${errorMessage}. Manuel konum seçimi kullanılıyor.`);
          setUseGPS(false);
          
          // Don't set fallback GPS location, let user choose manually
        }
      );
    } else {
      // Fallback for browsers without geolocation
      setTimeout(() => {
        setGpsLocation('1. Kat - Güney Kanadı - GPS Konumu (41.0082, 28.9784)');
      }, 1500);
    }
  };

  const handleTypeSelect = (typeId: string) => {
    const selectedType = incidentTypes.find(t => t.id === typeId);
    setFormData(prev => ({ 
      ...prev, 
      type: typeId as Incident['type'],
      priority: (selectedType?.priority as Incident['priority']) || 'medium'
    }));
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'critical': return 'bg-red-100 text-red-800 border-red-200';
      case 'high': return 'bg-orange-100 text-orange-800 border-orange-200';
      case 'medium': return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'low': return 'bg-gray-100 text-gray-800 border-gray-200';
      default: return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="sm" onClick={onCancel}>
          <ArrowLeft className="h-4 w-4 mr-1" />
          Geri
        </Button>
        <h1 className="text-2xl font-semibold">Acil Durum Bildirimi</h1>
      </div>

      <form onSubmit={handleSubmit} className="space-y-8">
        {/* Incident Type Selection - Grid Layout */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-600">
              <AlertTriangle className="h-5 w-5" />
              Olay Türü Seçin *
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="grid grid-cols-3 gap-3 sm:gap-4">
              {incidentTypes.map((type, index) => (
                <button
                  key={type.id}
                  type="button"
                  onClick={() => handleTypeSelect(type.id)}
                  className={`relative p-3 sm:p-4 lg:p-5 rounded-2xl border-2 text-center ${
                    formData.type === type.id
                      ? 'border-red-500 bg-gradient-to-br from-red-50 to-red-100 shadow-xl-custom'
                      : 'border-gray-200 bg-gradient-to-br from-white to-gray-50 hover:border-gray-300 hover:shadow-medium'
                  }`}
                >
                  {/* Priority indicator */}
                  <div className={`absolute top-2 right-2 px-2 py-1 rounded-lg text-xs font-medium border shadow-soft ${getPriorityColor(type.priority)}`}>
                    {type.priority === 'critical' ? 'Kritik' : 
                     type.priority === 'high' ? 'Yüksek' : 
                     type.priority === 'medium' ? 'Orta' : 'Düşük'}
                  </div>

                  <div className="flex flex-col items-center space-y-2 sm:space-y-3">
                    <div className="text-3xl sm:text-4xl lg:text-5xl">
                      {type.icon}
                    </div>
                    <h3 className={`font-semibold text-xs sm:text-sm lg:text-base leading-tight ${
                      formData.type === type.id ? 'text-red-700' : 'text-gray-900'
                    }`}>
                      {type.label}
                    </h3>
                  </div>

                  {/* Selection indicator */}
                  {formData.type === type.id && (
                    <div className="absolute inset-0 border-2 border-red-500 rounded-2xl bg-gradient-to-br from-red-500/10 to-red-600/15 flex items-center justify-center">
                      <div className="bg-gradient-to-r from-red-500 to-red-600 text-white rounded-full p-2 shadow-medium">
                        <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                          <path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" />
                        </svg>
                      </div>
                    </div>
                  )}
                </button>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Location Selection */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <MapPin className="h-5 w-5" />
              Konum *
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex gap-3">
              <Button 
                type="button"
                variant="outline" 
                onClick={handleGetGPS}
                disabled={useGPS}
                className="flex-1"
              >
                <MapPin className="h-4 w-4 mr-2" />
                {useGPS ? 'GPS Alınıyor...' : 'GPS Konumu Al'}
              </Button>
            </div>

            {useGPS ? (
              <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
                <p className="text-green-700 font-medium">
                  {gpsLocation || 'GPS konumu alınıyor...'}
                </p>
              </div>
            ) : (
              <Select value={formData.location} onValueChange={(value) => setFormData(prev => ({ ...prev, location: value }))}>
                <SelectTrigger className="h-12">
                  <SelectValue placeholder="Manuel konum seçin..." />
                </SelectTrigger>
                <SelectContent>
                  {locations.map((location) => (
                    <SelectItem key={location} value={location}>
                      {location}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            )}
          </CardContent>
        </Card>

        {/* Description */}
        <Card>
          <CardHeader>
            <CardTitle>Olay Açıklaması *</CardTitle>
          </CardHeader>
          <CardContent>
            <Textarea
              placeholder="Olayı kısaca ve net bir şekilde açıklayın..."
              value={formData.description}
              onChange={(e) => setFormData(prev => ({ ...prev, description: e.target.value }))}
              rows={4}
              className="resize-none text-base"
            />
          </CardContent>
        </Card>

        {/* Photos */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Camera className="h-5 w-5" />
              Fotoğraflar (En fazla 3 adet)
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
              <p className="text-sm text-blue-800">
                📸 Mobil cihazınızın arka kamerası ile olay fotoğrafı çekebilirsiniz. 
                Çektiğiniz fotoğrafları istediğiniz zaman silebilir ve tekrar çekebilirsiniz.
              </p>
            </div>
            
            <div className="flex items-center justify-between">
              <Button 
                type="button"
                variant="outline"
                onClick={openCamera}
                disabled={formData.images.length >= 3}
                className="flex items-center gap-2"
              >
                <Camera className="h-4 w-4" />
                {formData.images.length >= 3 ? 'Maksimum 3 resim' : 'Arka Kamera ile Çek'}
              </Button>
              <Badge variant="secondary" className="text-sm">
                {formData.images.length}/3
              </Badge>
            </div>

            {formData.images.length > 0 && (
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {formData.images.map((image, index) => (
                  <div key={index} className="relative group">
                    <img 
                      src={image} 
                      alt={`Fotoğraf ${index + 1}`}
                      className="w-full h-32 object-cover rounded-lg border shadow-sm"
                    />
                    <button
                      type="button"
                      onClick={() => removeImage(index)}
                      className="absolute top-2 right-2 bg-red-500 text-white rounded-full p-1 opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Reporter Info */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-xl">
              <User className="h-5 w-5 text-gray-500" />
              <div>
                <p className="font-medium">Bildiren</p>
                <p className="text-sm text-gray-600">{formData.reporter}</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Timestamp */}
        <div className="flex items-center gap-3 p-4 bg-blue-50 rounded-xl">
          <Clock className="h-5 w-5 text-blue-600" />
          <div>
            <p className="font-medium text-blue-900">Bildirim Zamanı</p>
            <p className="text-sm text-blue-700">{new Date().toLocaleString('tr-TR')}</p>
          </div>
        </div>

        {/* Submit Buttons */}
        <div className="flex gap-4 pt-4">
          <Button 
            type="submit"
            className="flex-1 h-14 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800 text-white rounded-xl text-lg font-semibold"
            disabled={!formData.type || !formData.description || (!formData.location && !gpsLocation) || isSubmitting}
          >
            {isSubmitting ? 'BİLDİRİLİYOR...' : 'ACİL DURUM BİLDİR'}
          </Button>
          <Button 
            type="button"
            variant="outline"
            onClick={onCancel}
            className="h-14 px-8 rounded-xl"
          >
            İptal
          </Button>
        </div>
      </form>

      {/* Camera Dialog */}
      <Dialog open={isCameraOpen} onOpenChange={closeCamera}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Fotoğraf Çek</DialogTitle>
            <DialogDescription>
              Cihazınızın arka kamerasını kullanarak olay fotoğrafı çekin. Fotoğrafı çektikten sonra istediğiniz zaman silebilir ve tekrar çekebilirsiniz.
            </DialogDescription>
          </DialogHeader>
          
          <div className="space-y-4">
            {cameraError ? (
              <div className="space-y-3">
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>
                    {cameraError}
                  </AlertDescription>
                </Alert>
                <div className="p-3 bg-blue-50 border border-blue-200 rounded-lg">
                  <h4 className="font-medium text-blue-900 mb-2">💡 Kamera İzni Nasıl Verilir?</h4>
                  <div className="text-sm text-blue-800 space-y-1">
                    <p><strong>Chrome/Edge:</strong> Adres çubuğundaki kamera ikonuna tıklayın</p>
                    <p><strong>Firefox:</strong> Adres çubuğundaki güvenlik kalkanına tıklayın</p>
                    <p><strong>Safari:</strong> Safari menüsünden "Bu Website için Ayarlar"ı seçin</p>
                    <p className="mt-2 font-medium">İzin verdikten sonra sayfayı yenilemeniz gerekebilir.</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="relative">
                <video
                  ref={videoRef}
                  autoPlay
                  playsInline
                  className="w-full rounded-lg"
                  style={{ aspectRatio: '4/3' }}
                />
                <canvas
                  ref={canvasRef}
                  className="hidden"
                />
                
                {isCapturing && (
                  <div className="absolute inset-0 bg-white bg-opacity-75 flex items-center justify-center rounded-lg">
                    <div className="text-2xl">📸</div>
                  </div>
                )}
              </div>
            )}
            
            <div className="flex gap-3">
              {cameraError ? (
                <Button 
                  onClick={startCamera}
                  className="flex-1 h-12"
                  variant="outline"
                >
                  🔄 Tekrar Dene
                </Button>
              ) : (
                <Button 
                  onClick={capturePhoto}
                  disabled={formData.images.length >= 3}
                  className="flex-1 h-12"
                >
                  <Camera className="h-4 w-4 mr-2" />
                  Çek
                </Button>
              )}
              <Button 
                variant="outline"
                onClick={closeCamera}
                className="h-12 px-6"
              >
                Kapat
              </Button>
            </div>
            
            <p className="text-sm text-muted-foreground text-center">
              {formData.images.length}/3 fotoğraf çekildi
            </p>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}