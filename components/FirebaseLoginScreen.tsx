import React, { useState, useEffect } from 'react';
import { useFirebaseAuth } from './FirebaseAuthProvider';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card, CardContent, CardHeader, CardTitle } from './ui/card';
import { Checkbox } from './ui/checkbox';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogTrigger } from './ui/dialog';
import { ScrollArea } from './ui/scroll-area';
import { Alert, AlertDescription } from './ui/alert';
import { Shield, Eye, EyeOff, Lock, Mail, AlertCircle, CheckCircle, Wifi, WifiOff } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

export function FirebaseLoginScreen() {
  const { login, loading, isConnected, resetPassword } = useFirebaseAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberMe, setRememberMe] = useState(false);
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [showKvkkDialog, setShowKvkkDialog] = useState(false);
  const [loginError, setLoginError] = useState('');
  const [showForgotPassword, setShowForgotPassword] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoginError('');

    if (!email || !password) {
      setLoginError('Lütfen e-posta ve şifrenizi girin');
      toast.error('Lütfen tüm alanları doldurun');
      return;
    }

    if (!isConnected) {
      setLoginError('Firebase bağlantısı mevcut değil. Lütfen firebase-setup.md dosyasını kontrol edin.');
      toast.error('Firebase bağlantısı yok');
      return;
    }

    if (!kvkkAccepted) {
      setLoginError('KVKK sözleşmesini kabul etmelisiniz');
      toast.warning('KVKK sözleşmesini kabul etmelisiniz');
      return;
    }

    try {
      console.log('🔐 Giriş denemesi:', email);
      await login(email, password);
      console.log('✅ Giriş başarılı');
    } catch (error: any) {
      console.error('❌ Giriş başarısız:', error);
      const errorMsg = error.message || 'Giriş yapılırken bir hata oluştu';
      setLoginError(errorMsg);
      // toast.error zaten login fonksiyonunda gösteriliyor, tekrar göstermeye gerek yok
    }
  };

  const handleForgotPassword = async () => {
    if (!email) {
      toast.error('Lütfen önce e-posta adresinizi girin');
      return;
    }

    try {
      await resetPassword(email);
      setShowForgotPassword(false);
    } catch (error: any) {
      toast.error(error.message || 'Şifre sıfırlama e-postası gönderilemedi');
    }
  };

  // Demo credentials for testing (Firebase olmadığında kullanılacak)
  const demoCredentials = [
    { email: 'admin@avm.com', password: 'admin123', role: 'Yönetici' },
    { email: 'security@avm.com', password: 'security123', role: 'Güvenlik' },
    { email: 'health@avm.com', password: 'health123', role: 'Sağlık' },
    { email: 'technical@avm.com', password: 'technical123', role: 'Teknik' },
  ];

  const fillDemoCredentials = (email: string, password: string) => {
    setEmail(email);
    setPassword(password);
    setKvkkAccepted(true);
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
            
            {/* Firebase bağlantı durumu */}
            <div className="flex items-center justify-center mt-2">
              {isConnected ? (
                <div className="flex items-center gap-1 text-green-600">
                  <Wifi className="h-4 w-4" />
                  <span className="text-sm">Firebase Bağlı</span>
                </div>
              ) : (
                <div className="flex items-center gap-1 text-orange-600">
                  <WifiOff className="h-4 w-4" />
                  <span className="text-sm">Demo Mod</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Login Card */}
        <Card className="shadow-2xl border-0">
          <CardHeader className="space-y-1 pb-4">
            <CardTitle className="text-2xl text-center">
              {isConnected ? 'Firebase Giriş' : 'Demo Giriş'}
            </CardTitle>
            <p className="text-sm text-muted-foreground text-center">
              {isConnected 
                ? 'Firebase hesabınızla güvenli giriş yapın'
                : 'Demo modunda çalışıyor - Firebase yapılandırması gerekli'
              }
            </p>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isConnected && (
              <Alert className="border-blue-200 bg-blue-50">
                <AlertCircle className="h-4 w-4 text-blue-600" />
                <AlertDescription className="text-blue-800">
                  <strong>Demo Mod Aktif:</strong> Firebase yapılandırması bulunamadı. 
                  Sistem demo verileri ile tam fonksiyonel çalışıyor. 
                  <br />
                  Gerçek Firebase entegrasyonu için firebase-setup.md dosyasını inceleyin.
                </AlertDescription>
              </Alert>
            )}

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
                <div className="flex justify-between">
                  <Label htmlFor="password">Şifre</Label>
                  {isConnected && (
                    <button
                      type="button"
                      onClick={() => setShowForgotPassword(true)}
                      className="text-sm text-primary hover:underline"
                    >
                      Şifremi unuttum
                    </button>
                  )}
                </div>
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
                                <h3 className="font-semibold mb-2">1. Firebase Entegrasyonu</h3>
                                <p>
                                  Sistemimiz Firebase Authentication ve Firestore Database kullanarak
                                  güvenli veri saklama ve kullanıcı kimlik doğrulaması sağlar.
                                </p>
                              </section>

                              <section>
                                <h3 className="font-semibold mb-2">2. İşlenen Veriler</h3>
                                <ul className="list-disc list-inside mt-2 space-y-1">
                                  <li>Firebase Authentication bilgileri</li>
                                  <li>Kullanıcı profil bilgileri</li>
                                  <li>Olay raporları ve medya dosyaları</li>
                                  <li>Sistem kullanım logları</li>
                                </ul>
                              </section>

                              <section>
                                <h3 className="font-semibold mb-2">3. Veri Güvenliği</h3>
                                <p>
                                  Firebase güvenlik kuralları ile verileriniz korunur.
                                  Tüm veriler şifrelenmiş olarak saklanır.
                                </p>
                              </section>

                              <section>
                                <h3 className="font-semibold mb-2">4. İletişim</h3>
                                <p>
                                  KVKK haklarınız için: privacy@avm.com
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
                      'ni okudum ve kabul ediyorum.
                    </Label>
                  </div>
                </div>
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
                disabled={loading}
              >
                {loading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin mr-2" />
                    Giriş yapılıyor...
                  </>
                ) : (
                  <>
                    <Lock className="w-4 h-4 mr-2" />
                    {isConnected ? 'Firebase ile Giriş' : 'Demo Giriş'}
                  </>
                )}
              </Button>
            </form>

            {/* Demo Credentials - Firebase bağlı değilse göster */}
            {!isConnected && (
              <div className="mt-6 p-4 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-center gap-2 mb-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-sm font-medium text-green-900">Demo Hesapları</span>
                </div>
                <p className="text-xs text-green-700 mb-3">
                  Sistemin tüm özelliklerini test etmek için bu demo hesapları kullanın:
                </p>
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
                        <span className="text-xs text-green-600">Demo Hazır</span>
                      </div>
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Firebase kurulum bilgisi */}
            {isConnected && (
              <div className="mt-4 p-3 bg-green-50 rounded-lg border border-green-200">
                <div className="flex items-center gap-2">
                  <CheckCircle className="h-4 w-4 text-green-600" />
                  <span className="text-sm text-green-800">
                    ✅ Firebase entegrasyonu aktif - gerçek veri kullanılıyor
                  </span>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Forgot Password Dialog */}
        <Dialog open={showForgotPassword} onOpenChange={setShowForgotPassword}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Şifre Sıfırlama</DialogTitle>
              <DialogDescription>
                E-posta adresinize şifre sıfırlama bağlantısı göndereceğiz.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="reset-email">E-posta Adresi</Label>
                <Input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="ornek@avm.com"
                />
              </div>
              <div className="flex justify-end gap-2">
                <Button variant="outline" onClick={() => setShowForgotPassword(false)}>
                  İptal
                </Button>
                <Button onClick={handleForgotPassword}>
                  Sıfırlama E-postası Gönder
                </Button>
              </div>
            </div>
          </DialogContent>
        </Dialog>

        {/* Debug Info - only show if there's an error */}
        {loginError && isConnected && (
          <Card className="border-blue-200 bg-blue-50">
            <div className="p-4">
              <h3 className="font-medium text-blue-900 mb-2">🔍 Sorun Giderme</h3>
              <div className="text-sm text-blue-800 space-y-2">
                <p>Giriş yapamıyorsanız:</p>
                <ul className="list-disc list-inside space-y-1 ml-2">
                  <li>Firebase Console'da kullanıcınızın var olduğunu kontrol edin</li>
                  <li>Firestore güvenlik kurallarını kontrol edin</li>
                  <li>E-posta ve şifrenizin doğru olduğundan emin olun</li>
                  <li>Tarayıcı console'unu (F12) açıp hata mesajlarını kontrol edin</li>
                </ul>
                <button 
                  className="text-blue-600 underline hover:no-underline mt-2"
                  onClick={() => window.open('/firebase-security-rules.md', '_blank')}
                >
                  📖 Detaylı sorun giderme rehberi
                </button>
              </div>
            </div>
          </Card>
        )}

        {/* Footer */}
        <div className="text-center text-sm text-muted-foreground">
          <p>© 2024 AVM Acil Durum Sistemi</p>
          <p>{isConnected ? 'Firebase ile güvenli ve ölçeklenebilir' : 'Demo mod - tüm özellikler test edilebilir'}</p>
        </div>
      </div>
    </div>
  );
}