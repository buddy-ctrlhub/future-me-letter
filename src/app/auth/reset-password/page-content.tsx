'use client'

import { useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Input'
import { Lock, Feather, AlertCircle, CheckCircle2 } from 'lucide-react'
import { useI18n } from '@/lib/i18n'

export function ResetPasswordContent() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { t } = useI18n()
  const [password, setPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState(false)
  
  const code = searchParams.get('code')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    
    if (password !== confirmPassword) {
      setError(t('resetMismatch'))
      return
    }
    
    if (password.length < 6) {
      setError(t('resetMin'))
      return
    }
    
    setLoading(true)
    setError('')
    
    try {
      const supabase = createClient()
      
      const { error } = await supabase.auth.updateUser({
        password: password
      })
      
      if (error) throw error
      
      setSuccess(true)
      setTimeout(() => router.push('/auth'), 3000)
    } catch (err: any) {
      setError(err.message || t('resetFallback'))
    } finally {
      setLoading(false)
    }
  }

  if (!code) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'linear-gradient(135deg, #FDF8F3 0%, #F5EDE4 100%)' }}>
        <div className="max-w-md text-center">
          <div 
            className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
            style={{ background: '#FEF2F2' }}
          >
            <AlertCircle className="w-10 h-10" style={{ color: '#DC2626' }} />
          </div>
          <h1 className="text-2xl font-bold mb-4" style={{ color: '#4A3428' }}>
            {t('resetInvalidTitle')}
          </h1>
          <p className="mb-6" style={{ color: '#6B5B4F' }}>
            {t('resetInvalidText')}
          </p>
          <Link href="/auth">
            <Button>{t('resetBackLogin')}</Button>
          </Link>
        </div>
      </div>
    )
  }

  if (success) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6" style={{ background: 'linear-gradient(135deg, #FDF8F3 0%, #F5EDE4 100%)' }}>
        <div className="max-w-md text-center">
          <div 
            className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
            style={{ background: '#D1FAE5' }}
          >
            <CheckCircle2 className="w-10 h-10" style={{ color: '#10B981' }} />
          </div>
          <h1 className="text-2xl font-bold mb-4" style={{ color: '#4A3428' }}>
            {t('resetSuccessTitle')}
          </h1>
          <p className="mb-6" style={{ color: '#6B5B4F' }}>
            {t('resetSuccessText')}
          </p>
          <Link href="/auth">
            <Button>{t('resetContinue')}</Button>
          </Link>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative overflow-hidden" style={{ background: 'linear-gradient(135deg, #FDF8F3 0%, #F5EDE4 100%)' }}>
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div 
          className="absolute top-[-20%] right-[-10%] w-[50vw] h-[50vw] rounded-full opacity-10"
          style={{ 
            background: 'radial-gradient(circle, #722F37 0%, transparent 70%)',
            filter: 'blur(80px)'
          }}
        />
      </div>

      <div className="relative z-10 w-full max-w-md mx-auto pt-20 px-6">
        <div 
          className="rounded-3xl p-8 border"
          style={{ 
            background: '#FFFBF7', 
            boxShadow: '0 25px 50px -12px rgba(74, 52, 40, 0.1)',
            borderColor: 'rgba(237, 228, 216, 0.8)'
          }}
        >
          <div className="flex items-center gap-3 mb-8">
            <div 
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #722F37 0%, #8B3A44 100%)' }}
            >
              <Feather className="w-5 h-5 text-white" />
            </div>
            <span className="text-xl font-semibold" style={{ color: '#4A3428' }}>
              {t('resetTitle')}
            </span>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                type="password"
              label={t('resetNewPassword')}
              placeholder="••••••••"
              icon={<Lock className="w-5 h-5" />}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
              minLength={8}
            />

            <Input
              type="password"
              label={t('resetConfirmPassword')}
              placeholder="••••••••"
              icon={<Lock className="w-5 h-5" />}
              value={confirmPassword}
              onChange={(e) => setConfirmPassword(e.target.value)}
              required
              minLength={8}
            />

            {error && (
              <div 
                className="p-4 rounded-xl border flex items-start gap-3"
                style={{ 
                  background: '#FEF2F2', 
                  borderColor: '#FCA5A5',
                  color: '#DC2626'
                }}
              >
                <AlertCircle className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <p className="text-sm">{error}</p>
              </div>
            )}

            <Button type="submit" className="w-full" loading={loading}>
              {t('resetSubmit')}
            </Button>
          </form>
        </div>
      </div>
    </div>
  )
}

