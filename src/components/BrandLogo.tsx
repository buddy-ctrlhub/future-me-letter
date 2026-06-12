'use client'

import Link from 'next/link'

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg'
  showText?: boolean
  className?: string
}

export function BrandLogo({ size = 'md', showText = true, className = '' }: BrandLogoProps) {
  const sizes = {
    sm: { icon: 'h-8 w-12', text: 'text-base', badge: 'w-[3.25rem] h-9' },
    md: { icon: 'h-9 w-14', text: 'text-xl', badge: 'w-[3.75rem] h-10' },
    lg: { icon: 'h-12 w-20', text: 'text-2xl', badge: 'w-[5.5rem] h-14' },
  }

  const s = sizes[size]

  return (
    <Link href="/" className={`group flex items-center gap-3 ${className}`} aria-label="Message Future Me">
      <div
        className={`${s.badge} relative flex items-center justify-center transition-transform duration-300 group-hover:-translate-y-0.5`}
        style={{
          background: 'radial-gradient(circle at 42% 35%, rgba(255,255,255,0.72), rgba(248,238,219,0.25) 48%, rgba(114,47,55,0.08) 100%)',
          borderRadius: 10,
        }}
      >
        <svg
          className={s.icon}
          viewBox="0 0 80 52"
          fill="none"
          aria-hidden="true"
        >
          <g transform="translate(5 15) rotate(-7 22 15)">
            <rect x="0" y="0" width="39" height="28" rx="3.5" fill="#F8EEDB" stroke="#722F37" strokeWidth="2.2" />
            <path d="M2.2 3.6 19.5 16.2 36.8 3.6" stroke="#722F37" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M2.4 25.2 14.7 13.4M36.6 25.2 24.3 13.4" stroke="#B77A61" strokeWidth="1.7" strokeLinecap="round" />
          </g>
          <g transform="translate(42 3) rotate(9 16 22)">
            <path
              d="M25.4 2.8c7.2 7.2 4.9 20.6-5.2 30.7-5.1 5.1-11.2 8-16.8 8.4 2.6-4.9 6.6-10.8 11.6-16.9 3.9-4.8 7.7-9.4 10.4-22.2Z"
              fill="#7C3440"
            />
            <path
              d="M25.4 2.8c7.2 7.2 4.9 20.6-5.2 30.7-5.1 5.1-11.2 8-16.8 8.4 2.6-4.9 6.6-10.8 11.6-16.9 3.9-4.8 7.7-9.4 10.4-22.2Z"
              stroke="#4A3428"
              strokeWidth="1.8"
              strokeLinejoin="round"
            />
            <path d="M5.5 39.8C12.4 30.4 20.2 22.1 26 7.4" stroke="#F8EEDB" strokeWidth="1.5" strokeLinecap="round" />
            <path d="M12.5 30.1c3.3.2 7.2-.6 10.2-2.3M17.1 23.4c2.7.1 5.8-.8 8.2-2.4" stroke="#D4A574" strokeWidth="1.2" strokeLinecap="round" />
          </g>
        </svg>
      </div>
      {showText && (
        <span
          className={`${s.text} font-semibold tracking-normal transition-colors duration-300 group-hover:text-primary`}
          style={{ color: '#4A3428', fontFamily: "'Cormorant Garamond', Georgia, serif" }}
        >
          Message Future Me
        </span>
      )}
    </Link>
  )
}
