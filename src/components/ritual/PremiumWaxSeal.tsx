'use client'

import { motion } from 'framer-motion'

interface PremiumWaxSealProps {
  stampProgress: number
  waxScratchProgress: number
  mode: 'seal' | 'unlock'
  phase: string
  date: string
}

export function PremiumWaxSeal({
  stampProgress,
  waxScratchProgress,
  mode,
  phase,
  date,
}: PremiumWaxSealProps) {
  const opacity = mode === 'unlock' && phase === 'breakWax'
    ? Math.max(0.18, 1 - waxScratchProgress * 0.9)
    : stampProgress

  const scratchRotate = waxScratchProgress * 22
  const scratchX = waxScratchProgress * 38

  return (
    <motion.div
      className="pointer-events-none absolute left-1/2 top-1/2 z-[30] h-[clamp(66px,16vw,98px)] w-[clamp(66px,16vw,98px)] -translate-x-1/2 -translate-y-1/2"
      initial={false}
      animate={{
        opacity,
        scale: stampProgress ? [0.15, 1.08, 0.98, 1] : 0.72,
        rotate: mode === 'unlock' ? -scratchRotate : 0,
        x: mode === 'unlock' ? scratchX : 0,
        y: mode === 'unlock' && phase !== 'breakWax' ? -10 : -waxScratchProgress * 5,
      }}
      transition={{
        duration: stampProgress ? 0.88 : 0.4,
        ease: [0.34, 1.56, 0.64, 1],
        opacity: { duration: 0.3 }
      }}
    >
      <svg
        viewBox="0 0 200 200"
        className="h-full w-full"
        style={{
          filter: 'drop-shadow(0 12px 28px rgba(0,0,0,0.35)) drop-shadow(0 4px 12px rgba(0,0,0,0.25))',
        }}
      >
        <defs>
          {/* Main wax gradient - premium burgundy with depth */}
          <radialGradient id="premiumWaxBody" cx="38%" cy="24%" r="65%">
            <stop offset="0%" stopColor="#ff5570" stopOpacity="1" />
            <stop offset="20%" stopColor="#e8445b" stopOpacity="1" />
            <stop offset="40%" stopColor="#c83642" stopOpacity="1" />
            <stop offset="65%" stopColor="#a01e2e" stopOpacity="1" />
            <stop offset="85%" stopColor="#7a1420" stopOpacity="1" />
            <stop offset="100%" stopColor="#4a0a12" stopOpacity="1" />
          </radialGradient>

          {/* Highlight shine for premium gloss */}
          <radialGradient id="waxShine" cx="32%" cy="18%" r="35%">
            <stop offset="0%" stopColor="rgba(255,245,235,0.8)" stopOpacity="0.8" />
            <stop offset="20%" stopColor="rgba(255,235,225,0.4)" stopOpacity="0.4" />
            <stop offset="100%" stopColor="rgba(255,230,220,0)" stopOpacity="0" />
          </radialGradient>

          {/* Deep shadow for depth */}
          <radialGradient id="deepShadow" cx="68%" cy="72%" r="50%">
            <stop offset="0%" stopColor="rgba(30,5,10,0.6)" stopOpacity="0.6" />
            <stop offset="50%" stopColor="rgba(15,0,5,0.3)" stopOpacity="0.3" />
            <stop offset="100%" stopColor="rgba(0,0,0,0)" stopOpacity="0" />
          </radialGradient>

          {/* Texture noise filter for realistic wax surface */}
          <filter id="waxTexturePremium">
            <feTurbulence type="fractalNoise" baseFrequency="0.05" numOctaves="5" result="noise" seed="2" />
            <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.5" xChannelSelector="R" yChannelSelector="G" />
            <feGaussianBlur in="SourceGraphic" stdDeviation="0.5" result="blurred" />
          </filter>

          {/* Subtle inner glow */}
          <filter id="innerGlow">
            <feGaussianBlur stdDeviation="1.5" />
            <feComponentTransfer>
              <feFuncA type="linear" slope="0.4"/>
            </feComponentTransfer>
          </filter>

          {/* Edge lighting effect */}
          <filter id="edgeLight">
            <feGaussianBlur in="SourceGraphic" stdDeviation="0.5" />
          </filter>
        </defs>

        {/* Layer 1: Deep base shadow */}
        <ellipse
          cx="100"
          cy="108"
          rx="94"
          ry="92"
          fill="url(#deepShadow)"
          opacity="0.8"
        />

        {/* Layer 2: Main wax seal body with organic shape */}
        <path
          d="M 100 8 C 130 12 158 32 165 65 C 170 85 168 105 160 125 C 145 160 115 185 80 192 C 45 185 15 160 10 125 C 2 105 0 85 5 65 C 12 32 70 12 100 8 Z"
          fill="url(#premiumWaxBody)"
          filter="url(#waxTexturePremium)"
        />

        {/* Layer 3: Shine highlight */}
        <ellipse
          cx="72"
          cy="48"
          rx="42"
          ry="38"
          fill="url(#waxShine)"
        />

        {/* Layer 4: Additional mid-tone shine for dimension */}
        <ellipse
          cx="75"
          cy="52"
          rx="32"
          ry="28"
          fill="rgba(255,240,230,0.25)"
          opacity="0.6"
        />

        {/* Layer 5: Organic border highlights - outer ring */}
        <circle
          cx="100"
          cy="100"
          r="88"
          fill="none"
          stroke="rgba(255,200,180,0.4)"
          strokeWidth="2"
          filter="url(#edgeLight)"
        />

        {/* Inner concentric ring for carved effect */}
        <circle
          cx="100"
          cy="100"
          r="76"
          fill="none"
          stroke="rgba(255,215,195,0.35)"
          strokeWidth="1.5"
          opacity="0.8"
        />

        {/* Deep carved inner ring */}
        <circle
          cx="100"
          cy="100"
          r="65"
          fill="none"
          stroke="rgba(200,54,66,0.3)"
          strokeWidth="1"
          opacity="0.6"
        />

        {/* Center emblem background - carved circle */}
        <circle
          cx="100"
          cy="100"
          r="50"
          fill="rgba(40,5,15,0.3)"
          filter="url(#innerGlow)"
          style={{ boxShadow: 'inset 0 4px 8px rgba(0,0,0,0.4)' }}
        />

        {/* Center emblem inner highlight */}
        <circle
          cx="100"
          cy="100"
          r="45"
          fill="rgba(255,255,255,0.08)"
          opacity="0.5"
        />

        {/* Scratch marks during breakWax phase */}
        {phase === 'breakWax' && waxScratchProgress > 0 && (
          <>
            {/* Scratch line 1 - horizontal */}
            <line
              x1="58"
              y1="92"
              x2="142"
              y2="108"
              stroke="rgba(255,210,190,0.8)"
              strokeWidth="2.5"
              strokeLinecap="round"
              style={{
                opacity: Math.min(1, waxScratchProgress * 1.2),
                strokeDasharray: '30',
                strokeDashoffset: 30 - waxScratchProgress * 30,
              }}
            />
            {/* Scratch line 2 - diagonal */}
            <line
              x1="74"
              y1="58"
              x2="126"
              y2="102"
              stroke="rgba(255,205,185,0.7)"
              strokeWidth="1.8"
              strokeLinecap="round"
              style={{
                opacity: Math.max(0, (waxScratchProgress - 0.25) / 0.75),
              }}
            />
            {/* Scratch line 3 - curved crack */}
            <path
              d="M 88 72 Q 100 85 112 95"
              stroke="rgba(255,200,175,0.6)"
              strokeWidth="1.5"
              fill="none"
              strokeLinecap="round"
              style={{
                opacity: Math.max(0, (waxScratchProgress - 0.5) / 0.5),
              }}
            />
          </>
        )}

        {/* Date text in center - elegant serif */}
        <text
          x="100"
          y="103"
          textAnchor="middle"
          dominantBaseline="central"
          style={{
            fontSize: '13px',
            fontFamily: 'Georgia, serif',
            fill: 'rgba(244,234,215,0.95)',
            fontWeight: 'bold',
            letterSpacing: '0.5px',
            textShadow: '0 2px 4px rgba(0,0,0,0.3)',
            filter: 'drop-shadow(0 1px 2px rgba(0,0,0,0.4))',
          }}
        >
          {date}
        </text>

        {/* Wax texture details - fine lines */}
        <g opacity="0.15">
          <line x1="65" y1="50" x2="75" y2="55" stroke="rgba(0,0,0,1)" strokeWidth="0.3" />
          <line x1="130" y1="70" x2="125" y2="82" stroke="rgba(0,0,0,1)" strokeWidth="0.3" />
          <line x1="85" y1="140" x2="95" y2="135" stroke="rgba(0,0,0,1)" strokeWidth="0.3" />
          <line x1="110" y1="145" x2="120" y2="138" stroke="rgba(0,0,0,1)" strokeWidth="0.3" />
        </g>
      </svg>
    </motion.div>
  )
}
