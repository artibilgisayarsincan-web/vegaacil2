import React, { useState } from 'react';
import { useSupabaseAuth } from './SupabaseAuthProvider';
import { Button } from './ui/button';
import { Input } from './ui/input';
import { Label } from './ui/label';
import { Card } from './ui/card';
import { Alert, AlertDescription } from './ui/alert';
import { Shield, AlertCircle, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import { toast } from 'sonner@2.0.3';

export function SupabasePasswordChangeScreen() {
  const { updatePassword, user } = useSupabaseAuth();
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const passwordRequirements = [
    { label: 'En az 8 karakter', valid: newPassword.length >= 8 },
    { label: 'Büyük harf içermeli', valid: /[A-Z]/.test(newPassword) },
    { label: 'Küçük harf içermeli', valid: /[a-z]/.test(newPassword) },
    { label: 'Rakam içermeli', valid: /[0-9]/.test(newPassword) },
    { label: 'Özel karakter içermeli (!@#$%^&*)', valid: /[!@#$%^&*]/.test(newPassword) },
  ];

  const isPasswordValid = passwordRequirements.every(req => req.valid);
  const doPasswordsMatch = newPassword === confirmPassword && confirmPassword !== '';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!newPassword || !confirmPassword) {
      setError('Lütfen tüm alanları doldurun');
      return;
    }

    if (!isPasswordValid) {
      setError('Şifre güvenlik gereksinimlerini karşılamıyor');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Şifreler eşleşmiyor');
      return;
    }

    setLoading(true);

    try {
      await updatePassword(newPassword);
      toast.success('Şifreniz başarıyla değiştirildi! Giriş ekranına yönlendiriliyorsunuz...');
    } catch (err: any) {
      console.error('Password change error:', err);
      setError(err.message || 'Şifre değiştirilemedi');
      toast.error('Şifre değiştirilemedi');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 via-blue-50/30 to-indigo-50/50 flex items-center justify-center p-4">
      <Card className="w-full max-w-md glass-morphism shadow-xl-custom border-0">
        <div className="p-8 space-y-6">
          {/* Header */}
          <div className="text-center space-y-3">
            <div className="relative mb-6">
              <div className="w-20 h-20 bg-gradient-to-br from-orange-600 via-red-600 to-pink-600 rounded-2xl flex items-center justify-center shadow-medium mx-auto">
                <Shield className="h-10 w-10 text-white" />
              </div>
              <div className="absolute -inset-4 bg-gradient-to-r from-orange-600/20 to-pink-600/20 rounded-full blur-lg -z-10"></div>
            </div>
            <h1 className="text-3xl font-bold gradient-text">
              Şifre Değiştirme
            </h1>
            <p className="text-muted-foreground">
              Güvenliğiniz için şifrenizi değiştirmeniz gerekiyor
            </p>
            {user && (
              <p className="text-sm text-primary font-medium">
                {user.name} ({user.email})
              </p>
            )}
          </div>

          {/* Error Alert */}
          {error && (
            <Alert variant="destructive" className="shadow-soft">
              <AlertCircle className="h-4 w-4" />
              <AlertDescription>{error}</AlertDescription>
            </Alert>
          )}

          {/* Password Change Form */}
          <form onSubmit={handleSubmit} className="space-y-5">
            {/* New Password */}
            <div className="space-y-2">
              <Label htmlFor="newPassword" className="text-foreground">
                Yeni Şifre
              </Label>
              <div className="relative">
                <Input
                  id="newPassword"
                  type={showNewPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••"
                  disabled={loading}
                  className="h-11 bg-white/50 border-gray-200 focus:border-primary shadow-soft pr-10"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowNewPassword(!showNewPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                >
                  {showNewPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="space-y-2">
              <Label htmlFor="confirmPassword" className="text-foreground">
                Yeni Şifre (Tekrar)
              </Label>
              <div className="relative">
                <Input
                  id="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="••••••••"
                  disabled={loading}
                  className="h-11 bg-white/50 border-gray-200 focus:border-primary shadow-soft pr-10"
                  autoComplete="new-password"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  tabIndex={-1}
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              </div>
            </div>

            {/* Password Requirements */}
            <div className="space-y-2 p-4 bg-gray-50 border border-gray-200 rounded-xl">
              <p className="text-sm font-medium text-foreground mb-2">Şifre Gereksinimleri:</p>
              <div className="space-y-1.5">
                {passwordRequirements.map((req, index) => (
                  <div key={index} className="flex items-center gap-2 text-sm">
                    {req.valid ? (
                      <CheckCircle2 className="h-4 w-4 text-green-600" />
                    ) : (
                      <div className="h-4 w-4 rounded-full border-2 border-gray-300" />
                    )}
                    <span className={req.valid ? 'text-green-700' : 'text-muted-foreground'}>
                      {req.label}
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Password Match Indicator */}
            {confirmPassword && (
              <div className={`flex items-center gap-2 text-sm p-3 rounded-xl ${
                doPasswordsMatch 
                  ? 'bg-green-50 border border-green-200 text-green-700' 
                  : 'bg-red-50 border border-red-200 text-red-700'
              }`}>
                {doPasswordsMatch ? (
                  <>
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Şifreler eşleşiyor</span>
                  </>
                ) : (
                  <>
                    <AlertCircle className="h-4 w-4" />
                    <span>Şifreler eşleşmiyor</span>
                  </>
                )}
              </div>
            )}

            {/* Submit Button */}
            <Button
              type="submit"
              disabled={!isPasswordValid || !doPasswordsMatch || loading}
              className="w-full h-12 bg-gradient-to-r from-orange-600 via-red-600 to-pink-600 hover:from-orange-700 hover:via-red-700 hover:to-pink-700 text-white shadow-medium border-0 rounded-xl"
            >
              {loading ? (
                <div className="flex items-center gap-2">
                  <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></div>
                  <span>Şifre değiştiriliyor...</span>
                </div>
              ) : (
                <span className="font-medium">Şifreyi Değiştir</span>
              )}
            </Button>
          </form>

          {/* Info */}
          <div className="pt-4 border-t">
            <p className="text-xs text-center text-muted-foreground leading-relaxed">
              Şifrenizi değiştirdikten sonra yeni şifrenizle giriş yapabilirsiniz.
            </p>
          </div>
        </div>
      </Card>
    </div>
  );
}
