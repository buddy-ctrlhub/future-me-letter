'use client'

interface PremiumEnvelopeProps {
  insertProgress: number
  closeProgress: number
  flapAngle: number
  topFlapOpen: number
}

export function PremiumEnvelope({
  insertProgress,
  closeProgress,
  flapAngle,
  topFlapOpen,
}: PremiumEnvelopeProps) {
  return (
    <>
      {/* Premium drop shadow with layers */}
      <div
        className="absolute bottom-[12%] left-[10%] h-[18%] w-[80%] rounded-full blur-3xl"
        style={{
          background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.25), transparent 70%)',
        }}
      />

      {/* Main envelope body - premium appearance */}
      <div className="relative h-[58%] w-[86%] sm:h-[58%] sm:w-[78%]">
        {/* Premium envelope gradient background */}
        <div
          className="absolute inset-0 z-[1] rounded-[6px]"
          style={{
            background: `
              linear-gradient(
                135deg,
                rgba(250,246,238,1) 0%,
                rgba(245,232,213,1) 20%,
                rgba(238,220,195,1) 50%,
                rgba(228,205,175,1) 80%,
                rgba(218,195,160,1) 100%
              )
            `,
            boxShadow: `
              0 24px 48px rgba(0,0,0,0.18),
              0 8px 16px rgba(0,0,0,0.12),
              inset 0 1px 0 rgba(255,255,255,0.5),
              inset 0 -1px 2px rgba(0,0,0,0.05)
            `,
          }}
        />

        {/* Subtle paper fiber texture */}
        <div
          className="absolute inset-0 z-[2] opacity-25"
          style={{
            backgroundImage: `
              repeating-linear-gradient(
                0deg,
                transparent,
                transparent 1px,
                rgba(100,80,60,0.02) 1px,
                rgba(100,80,60,0.02) 2px
              ),
              repeating-linear-gradient(
                90deg,
                transparent,
                transparent 2px,
                rgba(100,80,60,0.01) 2px,
                rgba(100,80,60,0.01) 4px
              )
            `,
            pointerEvents: 'none',
          }}
        />

        {/* Left edge shadow - creates 3D depth */}
        <div
          className="absolute bottom-0 left-0 top-0 z-[2] w-[3%]"
          style={{
            background: `linear-gradient(
              90deg,
              rgba(80,50,25,0.35) 0%,
              rgba(80,50,25,0.15) 50%,
              transparent 100%
            )`,
          }}
        />

        {/* Right edge shadow */}
        <div
          className="absolute bottom-0 right-0 top-0 z-[2] w-[2%]"
          style={{
            background: `linear-gradient(
              90deg,
              transparent 0%,
              rgba(60,35,15,0.25) 100%
            )`,
          }}
        />

        {/* Envelope fold highlight - center crease light */}
        <div
          className="absolute left-1/2 top-0 z-[3] h-full w-px opacity-30"
          style={{
            background: `linear-gradient(
              180deg,
              rgba(255,255,255,0.6) 0%,
              rgba(255,255,255,0.2) 40%,
              transparent 60%,
              rgba(0,0,0,0.1) 100%
            )`,
          }}
        />

        {/* Paper inside (visible during insert/pull) */}
        <div className="absolute left-[16%] top-[-22%] z-[4] h-[76%] w-[68%] overflow-hidden rounded-t-[4px]">
          <div
            className="absolute inset-0 overflow-hidden rounded px-5 py-4 sm:px-7 sm:py-5"
            style={{
              backgroundColor: 'var(--ritual-paper)',
              backgroundImage: `
                linear-gradient(
                  90deg,
                  rgba(94,72,43,.1) 1px,
                  transparent 1px
                ),
                linear-gradient(
                  180deg,
                  var(--ritual-paper) 0%,
                  var(--ritual-paper-muted) 100%
                )
              `,
              backgroundSize: '28px 28px, auto',
              transform: `translateY(${-56 + insertProgress * 88}%) scale(${1 - insertProgress * 0.04})`,
              opacity: Math.max(0, 1 - insertProgress * 1.15),
              transition: 'opacity 0.35s cubic-bezier(0.34, 1.56, 0.64, 1)',
              boxShadow: `
                0 10px 26px rgba(46,31,17,0.22),
                inset 0 1px 0 rgba(255,255,255,0.3)
              `,
            }}
          >
            <p
              className="mb-4 truncate font-serif text-lg sm:text-xl font-medium tracking-wide"
              style={{ color: 'rgba(112, 80, 50, 0.85)' }}
            >
              Dear Future Me,
            </p>
            <div className="space-y-2">
              <div className="h-2.5 w-[90%] rounded-full" style={{ backgroundColor: 'rgba(112, 92, 60, 0.15)' }} />
              <div className="h-2.5 w-[76%] rounded-full" style={{ backgroundColor: 'rgba(112, 92, 60, 0.12)' }} />
              <div className="h-2.5 w-[84%] rounded-full" style={{ backgroundColor: 'rgba(112, 92, 60, 0.1)' }} />
            </div>
          </div>
        </div>

        {/* Top envelope shadow - subtle highlight */}
        <div
          className="absolute left-[8%] top-[1%] z-[5] h-[20%] w-[84%] rounded-t-[4px]"
          style={{
            background: `linear-gradient(
              180deg,
              rgba(70,50,35,0.08) 0%,
              transparent 100%
            )`,
            filter: 'blur(1px)',
          }}
        />

        {/* Center paper fold highlight - the crease line */}
        <div
          className="absolute left-[10%] top-[18%] z-[5] h-[31%] w-[80%] shadow-inner"
          style={{
            clipPath: 'polygon(0 0, 100% 0, 78% 100%, 22% 100%)',
            background: `linear-gradient(
              180deg,
              rgba(248,240,220,0.98) 0%,
              rgba(225,210,180,0.92) 50%,
              rgba(215,195,155,0.9) 100%
            )`,
            boxShadow: `
              inset 0 2px 4px rgba(255,255,255,0.3),
              inset 0 -2px 4px rgba(0,0,0,0.05)
            `,
          }}
        />

        {/* Envelope flap with 3D perspective - the "lid" */}
        <div
          className="absolute left-0 top-0 z-[9] h-full w-full origin-top drop-shadow-lg"
          style={{
            transform: `perspective(900px) rotateX(${-142 * topFlapOpen}deg)`,
            transformOrigin: '50% 0%',
            transformStyle: 'preserve-3d',
            pointerEvents: 'none',
          }}
        >
          <div
            className="absolute inset-0 rounded-t-[6px]"
            style={{
              clipPath: 'polygon(0 0, 100% 0, 50% 50%)',
              background: `
                linear-gradient(
                  180deg,
                  rgba(255,255,255,0.3) 0%,
                  transparent 40%
                ),
                linear-gradient(
                  145deg,
                  #f5ead8 0%,
                  #d4c4a0 50%,
                  #b8a678 100%
                )
              `,
              backfaceVisibility: 'hidden',
              boxShadow: `
                inset 0 1px 2px rgba(255,255,255,0.4),
                inset 0 -2px 4px rgba(0,0,0,0.1)
              `,
            }}
          />
        </div>

        {/* Envelope sides - left fold gradient */}
        <div
          className="absolute inset-0 z-[10]"
          style={{
            clipPath: 'polygon(0 0,50% 50%,0 100%)',
            background: `linear-gradient(
              to right,
              rgba(200,150,90,0.25) 0%,
              rgba(200,150,90,0.12) 50%,
              transparent 100%
            )`,
            pointerEvents: 'none',
          }}
        />

        {/* Envelope sides - right fold gradient */}
        <div
          className="absolute inset-0 z-[10]"
          style={{
            clipPath: 'polygon(100% 0,50% 50%,100% 100%)',
            background: `linear-gradient(
              to left,
              rgba(150,100,50,0.2) 0%,
              rgba(150,100,50,0.08) 50%,
              transparent 100%
            )`,
            pointerEvents: 'none',
          }}
        />

        {/* Envelope bottom fold gradient */}
        <div
          className="absolute inset-0 z-[11]"
          style={{
            clipPath: 'polygon(0 100%,50% 50%,100% 100%)',
            background: `linear-gradient(
              to bottom,
              rgba(140,100,60,0.15) 0%,
              rgba(100,70,40,0.25) 100%
            )`,
            pointerEvents: 'none',
          }}
        />
      </div>
    </>
  )
}
