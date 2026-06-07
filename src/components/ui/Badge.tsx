'use client'

import { useState, useEffect } from 'react'
import { ReactNode } from 'react'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'
import { Lock, Calendar, Eye, FileText, Send, CheckCircle } from 'lucide-react'
import { useI18n } from '@/lib/i18n'

type BadgeVariant = 'default' | 'success' | 'warning' | 'error' | 'info' | 'sealed' | 'scheduled' | 'ready' | 'draft'

interface BadgeProps {
  children: ReactNode
  variant?: BadgeVariant
  className?: string
  showIcon?: boolean
}

export function Badge({ children, variant = 'default', className, showIcon = false }: BadgeProps) {
  const variants = {
    default: 'bg-parchment text-ink-light',
    success: 'bg-emerald-100 text-emerald-700',
    warning: 'bg-amber-100 text-amber-700',
    error: 'bg-red-100 text-red-700',
    info: 'bg-blue-100 text-blue-700',
    // Status-specific badges
    sealed: 'bg-rose-100 text-rose-700',
    scheduled: 'bg-violet-100 text-violet-700',
    ready: 'bg-emerald-100 text-emerald-700',
    draft: 'bg-amber-100 text-amber-700',
  }

  return (
    <span 
      className={twMerge(
        clsx(
          'inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium',
          variants[variant],
          className
        )
      )}
    >
      {children}
    </span>
  )
}

// Countdown timer component for scheduled capsules
function CountdownTimer({ deliveryDate }: { deliveryDate: string }) {
  const [timeLeft, setTimeLeft] = useState('')
  const { t } = useI18n()
  
  useEffect(() => {
    const calculateTimeLeft = () => {
      const now = new Date()
      const delivery = new Date(deliveryDate)
      const diff = delivery.getTime() - now.getTime()
      
      if (diff <= 0) {
        setTimeLeft(t('statusReadyNow'))
        return
      }
      
      const days = Math.floor(diff / (1000 * 60 * 60 * 24))
      const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60))
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60))
      
      if (days > 0) {
        setTimeLeft(t('timerDaysHours', { days, hours }))
      } else if (hours > 0) {
        setTimeLeft(t('timerHoursMinutes', { hours, minutes }))
      } else {
        setTimeLeft(t('timerMinutes', { minutes }))
      }
    }
    
    calculateTimeLeft()
    const interval = setInterval(calculateTimeLeft, 60000) // Update every minute
    
    return () => clearInterval(interval)
  }, [deliveryDate, t])
  
  return <span className="text-xs font-mono">{timeLeft}</span>
}

// Status-specific badge helper component
export function StatusBadge({ status, deliveryDate }: { status: string; deliveryDate: string }) {
  const { t } = useI18n()
  const now = new Date()
  const delivery = new Date(deliveryDate)
  const isPast = delivery <= now

  if (status === 'draft') {
    return (
      <Badge variant="draft" showIcon>
        <FileText className="w-3 h-3" />
        {t('statusDraft')}
      </Badge>
    )
  }

  if (status === 'sent' || status === 'delivered' || isPast) {
    return (
      <Badge variant="ready" showIcon>
        <Eye className="w-3 h-3" />
        {t('statusReadyRead')}
      </Badge>
    )
  }

  if (status === 'scheduled') {
    return (
      <div className="flex items-center gap-2">
        <Badge variant="scheduled" showIcon>
          <Calendar className="w-3 h-3" />
          {t('statusScheduled')}
        </Badge>
        <CountdownTimer deliveryDate={deliveryDate} />
      </div>
    )
  }

  if (status === 'failed') {
    return (
      <Badge variant="error" showIcon>
        <CheckCircle className="w-3 h-3" />
        {t('statusFailed')}
      </Badge>
    )
  }

  return (
    <Badge variant="default">
      <Lock className="w-3 h-3" />
      {t('statusSealed')}
    </Badge>
  )
}
