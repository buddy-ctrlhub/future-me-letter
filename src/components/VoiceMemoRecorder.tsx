'use client'

import { useState, useRef, useEffect, useMemo } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Mic, Square, X, Play, Trash2, Check } from 'lucide-react'
import { useDismiss } from '@/components/ui/overlay'
import { useI18n } from '@/lib/i18n'

interface VoiceMemoRecorderProps {
  isOpen: boolean
  onClose: () => void
  onSave: (blob: Blob, fileName: string) => void
}

export default function VoiceMemoRecorder({ isOpen, onClose, onSave }: VoiceMemoRecorderProps) {
  const { t } = useI18n()
  const [isRecording, setIsRecording] = useState(false)
  const [recordedBlob, setRecordedBlob] = useState<Blob | null>(null)
  const [recordingTime, setRecordingTime] = useState(0)
  const [isPlaying, setIsPlaying] = useState(false)
  const [error, setError] = useState('')
  
  const mediaRecorderRef = useRef<MediaRecorder | null>(null)
  const audioRef = useRef<HTMLAudioElement | null>(null)
  const timerRef = useRef<NodeJS.Timeout | null>(null)
  const chunksRef = useRef<Blob[]>([])
  const panelRef = useRef<HTMLDivElement | null>(null)

  const [permState, setPermState] = useState<'unknown' | 'granted' | 'denied' | 'prompt'>('unknown')

  // Escape closes the panel; outside clicks stay enabled for the editor
  // (it's a docked panel, not a blocking modal), so no outside-press close.
  useDismiss({ open: isOpen, onClose, insideRef: panelRef, closeOnOutsidePress: false })

  // One object URL per recording, revoked when it changes — creating a new
  // URL on every render leaked memory and reset playback position.
  const recordedUrl = useMemo(
    () => (recordedBlob ? URL.createObjectURL(recordedBlob) : null),
    [recordedBlob]
  )
  useEffect(() => {
    return () => {
      if (recordedUrl) URL.revokeObjectURL(recordedUrl)
    }
  }, [recordedUrl])

  useEffect(() => {
    if (!navigator.permissions?.query) return
    navigator.permissions.query({ name: 'microphone' as PermissionName })
      .then((status) => {
        setPermState(status.state as 'granted' | 'denied' | 'prompt')
        status.addEventListener('change', () => {
          setPermState(status.state as 'granted' | 'denied' | 'prompt')
        })
      })
      .catch(() => setPermState('prompt'))
  }, [])

  const startRecording = async () => {
    setError('')
    
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      const mediaRecorder = new MediaRecorder(stream)
      mediaRecorderRef.current = mediaRecorder
      chunksRef.current = []

      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data)
        }
      }

      mediaRecorder.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: 'audio/webm' })
        setRecordedBlob(blob)
        stream.getTracks().forEach(track => track.stop())
      }

      mediaRecorder.start()
      setIsRecording(true)
      setRecordingTime(0)

      timerRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1)
      }, 1000)
    } catch (err: any) {
      console.error('Error starting recording:', err)
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        setPermState('denied')
        setError(t('voiceError'))
      } else {
        setError(t('voiceError'))
      }
    }
  }

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop()
      setIsRecording(false)
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
    }
  }

  const togglePlayback = () => {
    if (recordedBlob && audioRef.current) {
      if (isPlaying) {
        audioRef.current.pause()
      } else {
        audioRef.current.play()
      }
      setIsPlaying(!isPlaying)
    }
  }

  const handleSave = () => {
    if (recordedBlob) {
      const fileName = `voice-memo-${Date.now()}.webm`
      onSave(recordedBlob, fileName)
      handleReset()
      onClose()
    }
  }

  const handleReset = () => {
    setRecordedBlob(null)
    setRecordingTime(0)
    setIsPlaying(false)
    setError('')
  }

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60)
    const secs = seconds % 60
    return `${mins}:${secs.toString().padStart(2, '0')}`
  }

  // Closing the panel must never leave the microphone running.
  useEffect(() => {
    if (isOpen) return
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop()
    }
    setIsRecording(false)
    if (timerRef.current) clearInterval(timerRef.current)
  }, [isOpen])

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (timerRef.current) {
        clearInterval(timerRef.current)
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.stop()
      }
    }
  }, [])

  return (
    <AnimatePresence>
      {isOpen && (
      <motion.div
        ref={panelRef}
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        exit={{ opacity: 0, y: 20 }}
        transition={{ duration: 0.22, ease: 'easeOut' }}
        className="fixed bottom-6 right-6 w-80 max-w-[calc(100vw-3rem)] rounded-2xl shadow-2xl z-50 overflow-hidden"
        style={{ background: '#FFFBF7', border: '1px solid #EDE4D8' }}
      >
        {/* Header */}
        <div 
          className="px-6 py-4 flex items-center justify-between"
          style={{ background: 'linear-gradient(135deg, rgba(114, 47, 55, 0.1) 0%, rgba(139, 58, 68, 0.1) 100%)' }}
        >
          <div className="flex items-center gap-3">
            <div 
              className="w-10 h-10 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg, #722F37 0%, #8B3A44 100%)' }}
            >
              <Mic className="w-5 h-5 text-white" />
            </div>
            <div>
              <h3 className="font-semibold" style={{ color: '#4A3428' }}>{t('voiceTitle')}</h3>
              <p className="text-xs" style={{ color: '#6B5B4F' }}>{t('voiceSubtitle')}</p>
            </div>
          </div>
          <button 
            onClick={onClose}
            className="p-2 rounded-lg transition-colors"
            style={{ background: 'transparent' }}
          >
            <X className="w-5 h-5" style={{ color: '#6B5B4F' }} />
          </button>
        </div>

        {/* Content */}
        <div className="p-6">
          {error && (
            <div className="mb-4 p-3 rounded-xl" style={{ background: '#FEF2F2', color: '#DC2626' }}>
              <p className="text-sm">{error}</p>
            </div>
          )}

          {recordedBlob ? (
            <div className="space-y-4">
              {/* Audio Player */}
              <div className="rounded-xl p-4" style={{ background: '#F5EDE4' }}>
                <audio
                  ref={audioRef}
                  src={recordedUrl ?? undefined}
                  onEnded={() => setIsPlaying(false)}
                />
                <div className="flex items-center gap-4">
                  <button
                    onClick={togglePlayback}
                    className="w-12 h-12 rounded-full flex items-center justify-center text-white"
                    style={{ background: '#722F37' }}
                  >
                    {isPlaying ? <Square className="w-4 h-4" /> : <Play className="w-4 h-4 ml-0.5" />}
                  </button>
                  <div className="flex-1">
                    <p className="text-sm font-medium" style={{ color: '#4A3428' }}>
                      {formatTime(recordingTime)}
                    </p>
                    <div className="h-2 rounded-full mt-2 overflow-hidden" style={{ background: '#EDE4D8' }}>
                      <div className="h-full rounded-full w-1/2" style={{ background: '#722F37' }} />
                    </div>
                  </div>
                </div>
              </div>

              {/* Actions */}
              <div className="flex gap-2">
                <button
                  data-testid="voice-save"
                  onClick={handleSave}
                  className="flex-1 py-3 rounded-xl font-medium text-white transition-all"
                  style={{ background: 'linear-gradient(135deg, #722F37 0%, #8B3A44 100%)' }}
                >
                    <span className="flex items-center justify-center gap-2">
                      <Check className="w-4 h-4" />
                      {t('voiceAttach')}
                    </span>
                </button>
                <button
                  onClick={handleReset}
                  className="p-3 rounded-xl transition-colors"
                  style={{ background: '#F5EDE4', color: '#6B5B4F' }}
                >
                  <Trash2 className="w-5 h-5" />
                </button>
              </div>
            </div>
          ) : (
            <div className="space-y-4">
              {/* Recording Button */}
              <div className="flex flex-col items-center gap-4 py-4">
                <button
                  data-testid="voice-record-toggle"
                  onClick={isRecording ? stopRecording : startRecording}
                  className={`w-20 h-20 rounded-full flex items-center justify-center transition-all ${
                    isRecording 
                      ? 'animate-pulse' 
                      : 'hover:scale-105'
                  }`}
                  style={{
                    background: isRecording 
                      ? '#EF4444' 
                      : 'linear-gradient(135deg, #722F37 0%, #8B3A44 100%)'
                  }}
                >
                  {isRecording ? (
                    <Square className="w-8 h-8 text-white" />
                  ) : (
                    <Mic className="w-8 h-8 text-white" />
                  )}
                </button>
                
                <p className="text-sm" style={{ color: '#6B5B4F' }}>
                  {isRecording ? (
                    <span className="font-medium" style={{ color: '#DC2626' }}>
                      {t('voiceRecording')} {formatTime(recordingTime)}
                    </span>
                  ) : (
                    t('voiceTapToRecord')
                  )}
                </p>
              </div>

              {/* Tips */}
              <div className="rounded-xl p-4" style={{ background: '#F5EDE4' }}>
                <p className="text-xs" style={{ color: '#6B5B4F' }}>
                  💡 {t('voiceTip')}
                </p>
              </div>
            </div>
          )}
        </div>
      </motion.div>
      )}
    </AnimatePresence>
  )
}
