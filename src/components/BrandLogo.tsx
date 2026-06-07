'use client'

import Link from 'next/link'
import { Feather } from 'lucide-react'

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg'
  showText?: boolean
  className?: string
}

export function BrandLogo({ size = 'md', showText = true, className = '' }: BrandLogoProps) {
  const sizes = {
    sm: { icon: 'w-7 h-7', text: 'text-base', badge: 'w-8 h-8' },
    md: { icon: 'w-6 h-6', text: 'text-xl', badge: 'w-10 h-10' },
    lg: { icon: 'w-8 h-8', text: 'text-2xl', badge: 'w-14 h-14' },
  }

  const s = sizes[size]

  return (
    <Link href="/" className={`flex items-center gap-3 group ${className}`}>
      <div className="relative">
        <div 
          className={`${s.badge} rounded-xl flex items-center justify-center transition-transform group-hover:scale-105`}
          style={{ background: 'linear-gradient(135deg, #722F37 0%, #8B3A44 100%)' }}
        >
          <Feather className={`${s.icon} text-white`} />
        </div>
        <div 
          className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-20 transition-opacity"
          style={{ background: '#722F37', filter: 'blur(8px)' }}
        />
      </div>
      {showText && (
        <span 
          className={`${s.text} font-semibold tracking-tight transition-opacity group-hover:opacity-80`}
          style={{ color: '#4A3428', fontFamily: "'Cormorant Garamond', Georgia, serif" }}
        >
          Message Future Me
        </span>
      )}
    </Link>
  )
}
