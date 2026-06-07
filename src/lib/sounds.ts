/* Dflr | Message Future Me | 2026. */
/* Dieses Werk ist ein persönliches Vermächtnis. */

/**
 * Message Future Me - Generative Sound Engine
 * Nutzt Web Audio API für immersive Sound-Effekte
 * Keine externen Audio-Dateien nötig - alles generative
 */

let audioContext: AudioContext | null = null

function getAudioContext(): AudioContext {
  if (!audioContext) {
    audioContext = new (window.AudioContext || (window as any).webkitAudioContext)()
  }
  if (audioContext.state === 'suspended') {
    audioContext.resume().catch(() => undefined)
  }
  return audioContext
}

function playNoiseBurst(duration: number, gain: number, filterType: BiquadFilterType, frequency: number): void {
  const ctx = getAudioContext()
  const now = ctx.currentTime
  const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * duration))
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)

  for (let i = 0; i < bufferSize; i++) {
    const t = i / bufferSize
    data[i] = (Math.random() * 2 - 1) * Math.sin(t * Math.PI) * gain
  }

  const noise = ctx.createBufferSource()
  const filter = ctx.createBiquadFilter()
  const gainNode = ctx.createGain()

  noise.buffer = buffer
  filter.type = filterType
  filter.frequency.value = frequency
  gainNode.gain.setValueAtTime(1, now)
  gainNode.gain.exponentialRampToValueAtTime(0.01, now + duration)

  noise.connect(filter)
  filter.connect(gainNode)
  gainNode.connect(ctx.destination)
  noise.start(now)
}

/**
 * Generiert einen tiefen "Thud" Sound (wie ein Stempel auf Papier)
 */
export function playThudSound(): void {
  const ctx = getAudioContext()
  const now = ctx.currentTime

  // Tieffrequenter Impuls
  const oscillator = ctx.createOscillator()
  const gainNode = ctx.createGain()

  oscillator.type = 'sine'
  oscillator.frequency.setValueAtTime(80, now)
  oscillator.frequency.exponentialRampToValueAtTime(30, now + 0.1)

  gainNode.gain.setValueAtTime(0.8, now)
  gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3)

  oscillator.connect(gainNode)
  gainNode.connect(ctx.destination)

  oscillator.start(now)
  oscillator.stop(now + 0.3)
}

/**
 * Generiert einen Hall-Effekt (wie eine Tür in der Ferne)
 * Wird 100ms nach dem Thud abgespielt
 */
export function playEchoSound(): void {
  setTimeout(() => {
    const ctx = getAudioContext()
    const now = ctx.currentTime

    // Weißes Rauschen mit tiefem Filter
    const bufferSize = ctx.sampleRate * 0.5
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = buffer.getChannelData(0)

    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (bufferSize * 0.3))
    }

    const noise = ctx.createBufferSource()
    noise.buffer = buffer

    // Tiefpass-Filter für "ferne Tür" Sound
    const filter = ctx.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.value = 200

    // Hall mit Convolver (simuliert großen Raum)
    const gainNode = ctx.createGain()
    gainNode.gain.setValueAtTime(0.15, now)
    gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.8)

    noise.connect(filter)
    filter.connect(gainNode)
    gainNode.connect(ctx.destination)

    noise.start(now)
  }, 100)
}

/**
 * Generiert einen "Knacken" Sound (wie Siegel bricht)
 */
export function playCrackSound(): void {
  const ctx = getAudioContext()
  const now = ctx.currentTime

  // Rauschen für "Knacken"
  const bufferSize = ctx.sampleRate * 0.05
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)

  for (let i = 0; i < bufferSize; i++) {
    const t = i / bufferSize
    data[i] = (Math.random() * 2 - 1) * Math.exp(-t * 50) * (1 + Math.sin(t * 1000) * 0.5)
  }

  const noise = ctx.createBufferSource()
  noise.buffer = buffer

  const gainNode = ctx.createGain()
  gainNode.gain.setValueAtTime(0.6, now)

  noise.connect(gainNode)
  gainNode.connect(ctx.destination)

  noise.start(now)
}

/**
 * Generiert ein "Rascheln" Sound (wie Papier entfaltet)
 */
export function playRustleSound(): void {
  const ctx = getAudioContext()
  const now = ctx.currentTime

  // Hochfrequentes Rauschen
  const bufferSize = ctx.sampleRate * 0.8
  const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
  const data = buffer.getChannelData(0)

  for (let i = 0; i < bufferSize; i++) {
    const t = i / bufferSize
    data[i] = (Math.random() * 2 - 1) * 0.3 * Math.sin(t * Math.PI) * (1 + Math.sin(t * 50) * 0.3)
  }

  const noise = ctx.createBufferSource()
  noise.buffer = buffer

  // Hochpass für "Papier" Sound
  const filter = ctx.createBiquadFilter()
  filter.type = 'highpass'
  filter.frequency.value = 800

  const gainNode = ctx.createGain()
  gainNode.gain.setValueAtTime(0.2, now)

  noise.connect(filter)
  filter.connect(gainNode)
  gainNode.connect(ctx.destination)

  noise.start(now)
}

/**
 * Spielt den kompletten "Versiegeln" Sound (Thud + Echo)
 */
export function playSealSound(): void {
  playThudSound()
  playEchoSound()
}

export function playWaxPressSound(): void {
  playNoiseBurst(0.18, 0.12, 'lowpass', 520)
  setTimeout(() => playThudSound(), 80)
}

export function playLockTurnSound(): void {
  const ctx = getAudioContext()
  const now = ctx.currentTime
  const osc = ctx.createOscillator()
  const gainNode = ctx.createGain()
  const filter = ctx.createBiquadFilter()

  osc.type = 'sawtooth'
  osc.frequency.setValueAtTime(180, now)
  osc.frequency.exponentialRampToValueAtTime(70, now + 0.28)
  filter.type = 'lowpass'
  filter.frequency.value = 600
  gainNode.gain.setValueAtTime(0.08, now)
  gainNode.gain.exponentialRampToValueAtTime(0.01, now + 0.3)

  osc.connect(filter)
  filter.connect(gainNode)
  gainNode.connect(ctx.destination)
  osc.start(now)
  osc.stop(now + 0.32)
}

export function playLockClickSound(): void {
  playNoiseBurst(0.06, 0.18, 'bandpass', 1200)
}

export function playPaperReleaseSound(): void {
  playNoiseBurst(0.55, 0.16, 'highpass', 900)
}

/**
 * Spielt den kompletten "Öffnen" Sound (Knacken + Rascheln)
 */
export function playOpenSound(): void {
  playCrackSound()
  setTimeout(() => playRustleSound(), 150)
}

/**
 * Trigger Haptic Feedback (wenn verfügbar)
 */
export function triggerHaptic(pattern: 'light' | 'medium' | 'heavy' = 'medium'): void {
  if ('vibrate' in navigator) {
    const patterns = {
      light: [10],
      medium: [30],
      heavy: [50, 30, 50]
    }
    navigator.vibrate(patterns[pattern])
  }
}
