import React, { useState } from 'react';
import { useSupabaseAuth } from './SupabaseAuthProvider';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card } from './ui/card';
import { Checkbox } from './ui/checkbox';
import { Alert, AlertDescription } from './ui/alert';
import { Shield, AlertCircle, Eye, EyeOff, CheckCircle } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

export function SupabaseLoginScreen() {
  const { login, loading: authLoading } = useSupabaseAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [kvkkAccepted, setKvkkAccepted] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    // Validation
    if (!email || !password) {
      setError('Lütfen e-posta ve şifre giriniz');
      toast.error('Lütfen tüm alanları doldurun');
      return;
    }

    if (!kvkkAccepted) {
      setError('KVKK aydınlatma metnini kabul etmelisiniz');
      toast.error('KVKK metnini kabul etmelisiniz');
      return;
    }

    setLoading(true);

    try {
      await login(email, password);
      // Success handled by AuthProvider
    } catch (err: any) {
      console.error('Login error:', err);
      
      let errorMessage = 'Giriş başarısız. Lütfen bilgilerinizi kontrol edin.';
      
      if (err.message) {
        if (err.message.includes('Invalid login credentials')) {
          errorMessage = 'E-posta veya şifre hatalı';
        } else if (err.message.includes('Email not confirmed')) {
          errorMessage = 'E-posta adresi doğrulanmamış';
        } else if (err.message.includes('User not found')) {
          errorMessage = 'Kullanıcı bulunamadı';
        } else if (err.message.includes('deactivated')) {
          errorMessage = 'Hesabınız devre dışı bırakılmış';
        } else if (err.message.includes('KVKK')) {
          errorMessage = err.message;
        } else {
          errorMessage = err.message;
        }
      }
      
      setError(errorMessage);
      toast.error(errorMessage);
    } finally {
      setLoading(false);
    }
  };

  const isFormValid = email && password && kvkkAccepted;

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-indigo-50/50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md glass-morphism shadow-xl-custom border-0">
        <div className="p-8 space-y-6">
          {/* Header */}
          <div className="text-center space-y-3">
            <div className="relative mb-6">
              <div className="w-20 h-20 bg-gradient-to-br from-blue-600 via-blue-700 to-indigo-700 rounded-2xl flex items-center justify-center shadow-medium mx-auto">
                <Shield className="h-10 w-10 text-white" />
              </div>
              <div className="absolute -inset-4 bg-gradient-to-r from-blue-600/20 to-indigo-600/20 rounded-full blur-lg -z-10"></div>
            </div>
            <h1 className="text-3xl font-bold gradient-text">
              AVM Emergency System
            </h1>
            <p className="text-muted-foreground">
              Acil Durum Yönetim Sistemi
            </p>
          </div>

          {/* Supabase Connection Status */}
          <div className="flex items-center justify-center gap-2 p-3 bg-green-50 border border-green-200 rounded-xl">
            <CheckCircle className="h-4 w-4 text-green-600" />
            <span className="text-sm text-green-700 font-medium">
              Supabase Bağlantısı Aktif
            </span>
          </div>

          {/* Error Alert */}
          {error && (
            <Alert variant="destructive" className="shadow-soft">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Login Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email" className="text-foreground">
                E-posta
              </Label>
              <Input
                id="email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="ornek@avm.com"
                disabled={loading}
                className="h-11 bg-white/50 border-gray-200 focus:border-primary shadow-soft"
                autoComplete="email"
              />
            </div>

            {/* Password */}
            <div className="space-y-2">
              <Label htmlFor="password" className="text-foreground">
                Şifre
              </Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••"
                  disabled={loading}
                  className="h-11 bg-white/50 border-gray-200 focus:border-primary shadow-soft pr-10"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                >
                  {showPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* KVKK Consent */}
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-4 bg-blue-50 border border-blue-200 rounded-xl">
                <Checkbox
                  id="kvkk"
                  checked={kvkkAccepted}
                  onCheckedChange={(checked) => setKvkkAccepted(checked as boolean)}
                  disabled={loading}
                  className="mt-0.5"
                />
                <label htmlFor="kvkk" className="text-sm text-blue-900 leading-relaxed cursor-pointer">
                  <span className="font-medium">KVKK Aydınlatma Metni</span>'ni okudum ve kabul ediyorum. 
                  Kişisel verilerimin işlenmesine onay veriyorum.
                </label>
              </div>
            </div>

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={!isFormValid || loading || authLoading}
              className="w-full h-12 bg-gradient-to-r from-blue-600 via-blue-700 to-indigo-700 hover:from-blue-700 hover:via-blue-800 hover:to-indigo-800 text-white shadow-medium border-0 rounded-xl"
            >
              {loading || authLoading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Giriş yapılıyor...</span>
                </div>
              ) : (
                <span className="font-medium">Supabase ile Giriş</span>
              )}
            </Button>
          </form>

          {/* Demo Info */}
          <div className="space-y-3 pt-4 border-t">
            <p className="text-sm text-center text-muted-foreground">
              Test Kullanıcısı
            </p>
            <div className="p-3 bg-gray-50 border border-gray-200 rounded-xl">
              <div className="space-y-1 text-sm">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">E-posta:</span>
                  <span className="font-medium">admin@avm.com</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Şifre:</span>
                  <span className="font-medium">admin123</span>
                </div>
              </div>
            </div>
          </div>

          {/* Setup Info */}
          <div className="pt-4 border-t space-y-2">
            <p className="text-xs text-center text-muted-foreground leading-relaxed">
              İlk kurulum için{' '}
              <a
                href="https://github.com/yourusername/avm-emergency-system/blob/main/QUICK-START.md"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline font-medium"
              >
                ⚡ Hızlı Başlangıç Rehberi
              </a>
              {' '}kontrol edin.
            </p>
            <p className="text-xs text-center text-muted-foreground">
              Veya{' '}
              <a
                href="https://github.com/yourusername/avm-emergency-system/blob/main/SUPABASE-SETUP.md"
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline font-medium"
              >
                📖 Detaylı Kurulum Dokümantasyonu
              </a>
            </p>
          </div>
        </div>
      </Card>

      {/* Version Info */}
      <div className="fixed bottom-4 right-4 text-xs text-muted-foreground">
        Supabase v1.0.0
      </div>
    </div>
  );
}
