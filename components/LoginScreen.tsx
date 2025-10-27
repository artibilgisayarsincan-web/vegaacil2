import React, { useState, useEffect } from 'react';
import { useAuth } from './AuthProvider';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Checkbox } from './ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from './ui/dialog';
import { ScrollArea } from './ui/scroll-area';
import { Alert, AlertDescription } from './ui/alert';
import { Shield, Eye, EyeOff, Lock, Mail, AlertCircle, CheckCircle } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

// Mock user database - Same as in AuthProvider for KVKK check
const mockUsers = [
  {
    id: '1',
    email: 'admin@avm.com',
    password: 'admin123',
    name: 'Ali Yılmaz',
    role: 'admin' as const,
    department: 'Güvenlik',
    permissions: ['read_incidents', 'write_incidents', 'manage_users', 'view_reports', 'admin_access'],
    isActive: true,
    kvkkConsent: true,
    requiresPasswordChange: false
  },
  {
    id: '2',
    email: 'mehmet.kaya@avm.com',
    password: 'doktor123',
    name: 'Dr. Mehmet Kaya',
    role: 'health' as const,
    department: 'Sağlık',
    permissions: ['read_incidents', 'write_incidents', 'health_response'],
    isActive: true,
    kvkkConsent: true,
    requiresPasswordChange: false
  },
  {
    id: '3',
    email: 'ayse.demir@avm.com',
    password: 'mudur123',
    name: 'Ayşe Demir',
    role: 'manager' as const,
    department: 'İşletme',
    permissions: ['read_incidents', 'view_reports', 'assign_staff'],
    isActive: true,
    kvkkConsent: true,
    requiresPasswordChange: false
  },
  {
    id: '4',
    email: 'cemil.ozkan@avm.com',
    password: 'teknik123',
    name: 'Cemil Özkan',
    role: 'technical' as const,
    department: 'Teknik',
    permissions: ['read_incidents', 'write_incidents', 'technical_response'],
    isActive: true,
    kvkkConsent: true,
    requiresPasswordChange: false
  },
  {
    id: '5',
    email: 'fatma.yildiz@avm.com',
    password: 'temizlik123',
    name: 'Fatma Yıldız',
    role: 'staff' as const,
    department: 'Temizlik',
    permissions: ['read_incidents', 'write_incidents'],
    isActive: true,
    kvkkConsent: true,
    requiresPasswordChange: false
  },
  {
    id: '6',
    email: 'kemal.arslan@avm.com',
    password: 'guvenlik123',
    name: 'Kemal Arslan',
    role: 'security' as const,
    department: 'Güvenlik',
    permissions: ['read_incidents', 'write_incidents', 'security_response'],
    isActive: true,
    kvkkConsent: false, // Bu kullanıcı henüz KVKK onayı vermemiş
    requiresPasswordChange: false
  },
  {
    id: '7',
    email: 'yeni.kullanici@avm.com',
    password: 'yeni123',
    name: 'Yeni Kullanıcı',
    role: 'staff' as const,
    department: 'Genel',
    permissions: ['read_incidents', 'write_incidents'],
    isActive: true,
    kvkkConsent: false, // Yeni kullanıcı - KVKK onayı gerekli
    requiresPasswordChange: false
  }
];

export function LoginScreen() {
  const { login, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [showKvkkDialog, setShowKvkkDialog] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [needsKvkkConsent, setNeedsKvkkConsent] = useState(false);

  // Check if user needs KVKK consent when email changes
  useEffect(() => {
    if (email) {
      const foundUser = mockUsers.find(u => u.email === email);
      if (foundUser) {
        setNeedsKvkkConsent(!foundUser.kvkkConsent);
        // If user already gave consent, automatically set kvkkAccepted to true
        if (foundUser.kvkkConsent) {
          setKvkkAccepted(true);
        } else {
          setKvkkAccepted(false);
        }
      } else {
        // For new users or unknown emails, require KVKK consent
        setNeedsKvkkConsent(true);
        setKvkkAccepted(false);
      }
    } else {
      setNeedsKvkkConsent(false);
      setKvkkAccepted(false);
    }
  }, [email]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!email || !password) {
      setLoginError('Lütfen e-posta ve şifrenizi girin');
      return;
    }

    // Only check KVKK consent for users who haven't given consent before
    if (needsKvkkConsent && !kvkkAccepted) {
      setLoginError('KVKK sözleşmesini kabul etmelisiniz');
      return;
    }

    const success = await login(email, password, kvkkAccepted);
    
    if (!success) {
      setLoginError('Geçersiz e-posta veya şifre. Lütfen tekrar deneyin.');
      toast.error('Giriş başarısız');
    } else {
      toast.success('Başarıyla giriş yaptınız');
    }
  };

  // Demo credentials for testing
  const demoCredentials = [
    { email: 'admin@avm.com', password: 'admin123', role: 'Yönetici', kvkk: '✅ Onaylı' },
    { email: 'mehmet.kaya@avm.com', password: 'doktor123', role: 'Sağlık Personeli', kvkk: '✅ Onaylı' },
    { email: 'ayse.demir@avm.com', password: 'mudur123', role: 'Müdür', kvkk: '✅ Onaylı' },
    { email: 'cemil.ozkan@avm.com', password: 'teknik123', role: 'Teknik Personel', kvkk: '✅ Onaylı' },
    { email: 'fatma.yildiz@avm.com', password: 'temizlik123', role: 'Temizlik Personeli', kvkk: '✅ Onaylı' },
    { email: 'kemal.arslan@avm.com', password: 'guvenlik123', role: 'Güvenlik Personeli', kvkk: '⚠️ Onay Gerekli' },
    { email: 'yeni.kullanici@avm.com', password: 'yeni123', role: 'Yeni Kullanıcı', kvkk: '⚠️ Onay Gerekli' }
  ];

  const fillDemoCredentials = (email: string, password: string) => {
    setEmail(email);
    setPassword(password);
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-orange-50 to-yellow-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md space-y-6">
        {/* Logo and Title */}
        <div className="text-center space-y-4">
          <div className="mx-auto w-20 h-20 bg-gradient-to-br from-red-500 to-red-600 rounded-2xl flex items-center justify-center shadow-lg">
            <Shield className="h-10 w-10 text-white" />
          </div>
          <div>
            <h1 className="text-3xl font-bold bg-gradient-to-r from-red-600 to-orange-600 bg-clip-text text-transparent">
              AVM Emergency
            </h1>
            <p className="text-muted-foreground">Acil Durum Yönetim Sistemi</p>
          </div>
        </div>

        {/* Login Card */}
        <Card className="shadow-2xl border-0">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-2xl text-center">Giriş Yap</CardTitle>
            <p className="text-sm text-muted-foreground text-center">
              Hesabınıza güvenli giriş yapın
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            <form onSubmit={handleSubmit} className="space-y-4">
              {/* Email Field */}
              <div className="space-y-2">
                <Label htmlFor="email">E-posta Adresi</Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="email"
                    type="email"
                    placeholder="ornek@avm.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    className="pl-10"
                    required
                  />
                </div>
              </div>

              {/* Password Field */}
              <div className="space-y-2">
                <Label htmlFor="password">Şifre</Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    placeholder="Şifrenizi girin"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="pl-10 pr-10"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 h-4 w-4 text-muted-foreground hover:text-foreground"
                  >
                    {showPassword ? <EyeOff /> : <Eye />}
                  </button>
                </div>
              </div>

              {/* Remember Me and KVKK */}
              <div className="space-y-3">
                <div className="flex items-center space-x-2">
                  <Checkbox
                    id="remember"
                    checked={rememberMe}
                    onCheckedChange={setRememberMe}
                  />
                  <Label htmlFor="remember" className="text-sm">
                    Beni hatırla
                  </Label>
                </div>

                {needsKvkkConsent && (
                  <div className="flex items-start space-x-2">
                    <Checkbox
                      id="kvkk"
                      checked={kvkkAccepted}
                      onCheckedChange={setKvkkAccepted}
                      className="mt-0.5"
                    />
                    <div className="grid gap-1.5 leading-none">
                      <Label htmlFor="kvkk" className="text-sm leading-relaxed">
                        <Dialog open={showKvkkDialog} onOpenChange={setShowKvkkDialog}>
                          <DialogTrigger asChild>
                            <button type="button" className="text-primary underline hover:no-underline">
                              KVKK Aydınlatma Metni
                            </button>
                          </DialogTrigger>
                          <DialogContent className="max-w-2xl max-h-[80vh]" aria-describedby="kvkk-dialog-description">
                            <DialogHeader>
                              <DialogTitle>KVKK Aydınlatma Metni</DialogTitle>
                              <DialogDescription id="kvkk-dialog-description">
                                Kişisel verilerinizin nasıl işlendiği ve haklarınız hakkında bilgi.
                              </DialogDescription>
                            </DialogHeader>
                            <ScrollArea className="h-96 pr-4">
                              <div className="space-y-4 text-sm">
                                <section>
                                  <h3 className="font-semibold mb-2">1. Veri Sorumlusu</h3>
                                  <p>
                                    AVM Acil Durum Sistemi, 6698 sayılı Kişisel Verilerin Korunması Kanunu ("KVKK") 
                                    kapsamında veri sorumlusu sıfatıyla hareket etmektedir.
                                  </p>
                                </section>

                                <section>
                                  <h3 className="font-semibold mb-2">2. İşlenen Kişisel Veriler</h3>
                                  <p>Sistemimiz aracılığıyla aşağıdaki kişisel verileriniz işlenmektedir:</p>
                                  <ul className="list-disc list-inside mt-2 space-y-1">
                                    <li>Kimlik bilgileri (ad, soyad, e-posta)</li>
                                    <li>İletişim bilgileri (telefon, e-posta)</li>
                                    <li>Çalışan bilgileri (departman, rol, yetki)</li>
                                    <li>Sistem kullanım logları</li>
                                    <li>Olay raporları ve fotoğraflar</li>
                                  </ul>
                                </section>

                                <section>
                                  <h3 className="font-semibold mb-2">3. İşleme Amaçları</h3>
                                  <p>Kişisel verileriniz aşağıdaki amaçlarla işlenmektedir:</p>
                                  <ul className="list-disc list-inside mt-2 space-y-1">
                                    <li>Acil durum yönetimi ve koordinasyonu</li>
                                    <li>Güvenlik ve güvenlik tedbirleri</li>
                                    <li>İstatistik ve raporlama</li>
                                    <li>Yasal yükümlülüklerin yerine getirilmesi</li>
                                    <li>Sistem güvenliği ve denetim</li>
                                  </ul>
                                </section>

                                <section>
                                  <h3 className="font-semibold mb-2">4. Veri Saklama Süresi</h3>
                                  <p>
                                    Kişisel verileriniz, işleme amacının gerektirdiği süre boyunca ve yasal 
                                    düzenlemelerde öngörülen süreler dahilinde saklanacaktır.
                                  </p>
                                </section>

                                <section>
                                  <h3 className="font-semibold mb-2">5. Haklarınız</h3>
                                  <p>KVKK kapsamında sahip olduğunuz haklar:</p>
                                  <ul className="list-disc list-inside mt-2 space-y-1">
                                    <li>Verilerinizin işlenip işlenmediğini öğrenme</li>
                                    <li>İşlenen verileriniz hakkında bilgi talep etme</li>
                                    <li>Verilerin düzeltilmesini isteme</li>
                                    <li>Verilerin silinmesini isteme</li>
                                    <li>İşleme faaliyetine itiraz etme</li>
                                  </ul>
                                </section>

                                <section>
                                  <h3 className="font-semibold mb-2">6. İletişim</h3>
                                  <p>
                                    KVKK kapsamındaki haklarınızı kullanmak için kvkk@avm.com adresine 
                                    başvurabilirsiniz.
                                  </p>
                                </section>
                              </div>
                            </ScrollArea>
                            <div className="flex justify-end gap-2 mt-4">
                              <Button 
                                variant="outline" 
                                onClick={() => setShowKvkkDialog(false)}
                              >
                                Kapat
                              </Button>
                              <Button 
                                onClick={() => {
                                  setKvkkAccepted(true);
                                  setShowKvkkDialog(false);
                                }}
                              >
                                Kabul Et
                              </Button>
                            </div>
                          </DialogContent>
                        </Dialog>
                        {' '}ve{' '}
                        <button type="button" className="text-primary underline hover:no-underline">
                          Gizlilik Politikası
                        </button>
                        'nı okudum ve kabul ediyorum.
                      </Label>
                    </div>
                  </div>
                )}

                {!needsKvkkConsent && email && (
                  <div className="p-3 bg-green-50 rounded-lg border border-green-200">
                    <div className="flex items-center gap-2">
                      <CheckCircle className="h-4 w-4 text-green-600" />
                      <span className="text-sm text-green-800">
                        KVKK onayınız mevcut - tekrar onay vermenize gerek yok.
                      </span>
                    </div>
                  </div>
                )}
              </div>

              {/* Error Alert */}
              {loginError && (
                <Alert variant="destructive">
                  <AlertCircle className="h-4 w-4" />
                  <AlertDescription>{loginError}</AlertDescription>
                </Alert>
              )}

              {/* Login Button */}
              <Button 
                type="submit" 
                className="w-full h-11 bg-gradient-to-r from-red-600 to-red-700 hover:from-red-700 hover:to-red-800"
                disabled={isLoading}
              >
                {isLoading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                    Giriş yapılıyor...
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 mr-2" />
                    Giriş Yap
                  </>
                )}
              </Button>
            </form>

            {/* Demo Credentials */}
            <div className="mt-6 p-4 bg-blue-50 rounded-lg border border-blue-200">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle className="h-4 w-4 text-blue-600" />
                <span className="text-sm font-medium text-blue-900">Demo Hesapları</span>
              </div>
              <p className="text-xs text-blue-700 mb-3">Test için aşağıdaki hesapları kullanabilirsiniz:</p>
              <div className="space-y-2">
                {demoCredentials.map((cred, index) => (
                  <button
                    key={index}
                    type="button"
                    onClick={() => fillDemoCredentials(cred.email, cred.password)}
                    className="w-full text-left p-2 text-xs bg-white rounded border hover:bg-blue-50 transition-colors"
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-mono text-xs">{cred.email}</span>
                      <span className="text-blue-600 text-xs">{cred.role}</span>
                    </div>
                    <div className="flex justify-between items-center mt-1">
                      <span className="text-gray-500">Şifre: {cred.password}</span>
                      <span className="text-xs">{cred.kvkk}</span>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Footer */}
        <div className="text-center text-sm text-muted-foreground">
          <p>© 2024 AVM Acil Durum Sistemi</p>
          <p>Güvenli ve hızlı acil durum yönetimi</p>
        </div>
      </div>
    </div>
  );
}