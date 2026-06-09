'use client'
export const dynamic = 'force-dynamic'

import { useEffect, useState, useCallback } from 'react'
import { motion } from 'framer-motion'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { createClient } from '@/lib/supabase/client'
import { Capsule } from '@/lib/types'
import { Button } from '@/components/ui/Button'
import { formatDate, getCountdownText } from '@/lib/utils'

import { useI18n } from '@/lib/i18n'
import {
  Plus, LogOut, Feather, FileText, Clock, Send,
  Calendar, Lock, Trash2, Eye, Edit3, ShieldCheck
} from 'lucide-react'

function Badge({ children, variant = 'default', className = '' }: {
  children: React.ReactNode
  variant?: 'default' | 'success' | 'warning' | 'error' | 'info'
  className?: string
}) {
  const variants = {
    default: 'bg-parchment text-ink-light',
    success: 'bg-green-100 text-green-700',
    warning: 'bg-amber-100 text-amber-700',
    error: 'bg-red-100 text-red-700',
    info: 'bg-blue-100 text-blue-700'
  }
  return (
    <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${variants[variant]} ${className}`}>
      {children}
    </span>
  )
}

export default function DashboardPage() {
  const router = useRouter()
  const { t, locale } = useI18n()
  const [capsules, setCapsules] = useState<Capsule[]>([])
  const [user, setUser] = useState<any>(null)
  const [loading, setLoading] = useState(true)
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null)
  const [testingDelivery, setTestingDelivery] = useState<string | null>(null)
  const supabase = createClient()

  const isCapsuleOpenable = (capsule: Capsule) => {
    return capsule.status === 'sent' || capsule.status === 'delivered' || new Date(capsule.delivery_date) <= new Date()
  }

  const handleTestDelivery = async (capsuleId: string) => {
    setTestingDelivery(capsuleId)
    try {
      const res = await fetch(`/api/trigger-delivery?capsule_id=${capsuleId}`)
      const data = await res.json()
      if (data.results?.delivered?.length > 0) {
        if (user) fetchCapsules(user.id)
      } else {
        alert('Delivery failed: ' + (data.error || data.results?.failed?.[0]?.error))
      }
    } catch (err) {
      console.error('Test delivery error:', err)
      alert('Fehler beim Testen der Zustellung')
    } finally {
      setTestingDelivery(null)
    }
  }

  const fetchCapsules = useCallback(async (userId: string) => {
    try {
      const { data, error } = await supabase
        .from('capsules')
        .select('*')
        .eq('user_id', userId)
        .order('created_at', { ascending: false })
      if (error) throw error
      setCapsules(data || [])
    } catch {
      // silent
    } finally {
      setLoading(false)
    }
  }, [supabase])

  useEffect(() => {
    const checkUser = async () => {
      const { data: { session } } = await supabase.auth.getSession()
      if (!session?.user) {
        setLoading(false)
        router.push('/auth')
        return
      }

      const user = session.user
      setUser(user)

      // Fetch profile language if not yet in localStorage
      if (!localStorage.getItem('mfm-language')) {
        try {
          const { data: profile } = await (supabase
            .from('profiles') as any)
            .select('preferred_language')
            .eq('id', user.id)
            .single()
          if (profile?.preferred_language) {
            localStorage.setItem('mfm-language', profile.preferred_language)
            window.location.reload()
          }
        } catch {
          // non-critical
        }
      }

      fetchCapsules(user.id)
    }
    checkUser()
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const handleLogout = async () => {
    await supabase.auth.signOut()
    router.push('/')
  }

  const handleDelete = async (id: string) => {
    try {
      await supabase.from('capsules').delete().eq('id', id).eq('user_id', user?.id)
      setCapsules(prev => prev.filter(c => c.id !== id))
      setDeleteConfirm(null)
    } catch (err) {
      alert('Konnte nicht gelöscht werden.')
    }
  }

  const pendingCapsules = capsules.filter(c => c.status === 'scheduled')
  const sentCapsules = capsules.filter(c => c.status === 'sent' || c.status === 'delivered')
  const drafts = capsules.filter(c => c.status === 'draft')

  if (loading) return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#FDF8F3' }}>
      <div className="flex flex-col items-center gap-4">
        <div className="w-12 h-12 border-4 rounded-full animate-spin" style={{ borderColor: '#F5EDE4', borderTopColor: '#722F37' }} />
        <p style={{ color: '#6B5B4F' }}>{t('dashLoading')}</p>
      </div>
    </div>
  )

  return (
    <div className="min-h-screen" style={{ background: '#FDF8F3' }}>
      {/* Header */}
      <header className="sticky top-0 z-50 border-b backdrop-blur-md" style={{ background: 'rgba(255, 251, 247, 0.9)', borderColor: '#EDE4D8' }}>
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-lg flex items-center justify-center bg-gradient-to-br from-primary to-primary-light">
              <Feather className="w-6 h-6 text-white" />
            </div>
            <span className="text-xl font-semibold" style={{ color: '#4A3428' }}>Message Future Me</span>
          </Link>
          <div className="flex items-center gap-4">
            <span className="text-sm hidden sm:block" style={{ color: '#6B5B4F' }}>{user?.email}</span>

            <Button variant="ghost" size="sm" onClick={handleLogout}>
              <LogOut className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-6 py-12">
        {/* Welcome */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="mb-12">
          <h1 className="text-4xl font-bold mb-2" style={{ color: '#4A3428' }}>{t('dashWillkommen')}</h1>
          <p className="text-lg" style={{ color: '#6B5B4F' }}>
            {capsules.length === 0
              ? t('dashNoCapsules')
              : t('dashCountSummary', { pending: pendingCapsules.length, arrived: sentCapsules.length })}
          </p>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-1 gap-6 mb-12 md:grid-cols-3">
          {[
            { labelKey: 'dashBalloonDrafts', count: drafts.length, icon: FileText, bg: '#FEF3C7', color: '#D97706', delay: 0.1 },
            { labelKey: 'dashBalloonPending', count: pendingCapsules.length, icon: Clock, bg: 'rgba(114, 47, 55, 0.1)', color: '#722F37', delay: 0.2 },
            { labelKey: 'dashBalloonArrived', count: sentCapsules.length, icon: Send, bg: '#BBF7D0', color: '#059669', delay: 0.3 },
          ].map((stat) => {
            const Icon = stat.icon
            return (
              <motion.div
                key={stat.labelKey}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: stat.delay }}
                whileHover={{ y: -3, scale: 1.01 }}
                className="p-6 rounded-2xl border transition-shadow hover:shadow-lg cursor-default"
                style={{ background: '#FFFBF7', borderColor: '#EDE4D8' }}
              >
                <div className="flex items-center gap-4">
                  <div className="flex items-center justify-center w-14 h-14 rounded-xl transition-transform group-hover:scale-110" style={{ background: stat.bg }}>
                    <Icon className="w-7 h-7" style={{ color: stat.color }} />
                  </div>
                  <div>
                    <motion.p
                      className="text-3xl font-bold"
                      style={{ color: '#4A3428' }}
                      key={stat.count}
                      initial={{ scale: 1.3 }}
                      animate={{ scale: 1 }}
                    >
                      {stat.count}
                    </motion.p>
                    <p className="text-sm" style={{ color: '#6B5B4F' }}>{t(stat.labelKey)}</p>
                  </div>
                </div>
              </motion.div>
            )
          })}
        </div>

        {/* Create New */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.4 }}
          className="mb-12"
        >
          <Link href='/capsule/new' className="group inline-block">
            <motion.div
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className="relative overflow-hidden rounded-2xl"
              style={{
                background: 'linear-gradient(135deg, #722F37 0%, #8B3A44 50%, #722F37 100%)',
                boxShadow: '0 4px 20px rgba(114,47,55,0.25)',
              }}
            >
              {/* Animated shimmer */}
              <motion.div
                className="absolute inset-0"
                style={{
                  background: 'linear-gradient(90deg, transparent 0%, rgba(255,255,255,0.1) 50%, transparent 100%)',
                }}
                animate={{ x: ['-100%', '100%'] }}
                transition={{ duration: 2.5, repeat: Infinity, ease: 'easeInOut' }}
              />
              <div className="relative flex items-center gap-3 px-8 py-4">
                <div className="flex items-center justify-center w-10 h-10 rounded-xl bg-white/20">
                  <Plus className="w-5 h-5 text-white" />
                </div>
                <span className="font-semibold text-white text-lg">{t('dashNewLetter')}</span>
              </div>
            </motion.div>
          </Link>
        </motion.div>

        {/* Capsules List */}
        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.5 }}>
          <h2 className="text-2xl font-bold mb-6" style={{ color: '#4A3428' }}>{t('dashTitleLetters')}</h2>

          {capsules.length === 0 ? (
            <div className="text-center p-12 rounded-2xl border" style={{ background: '#FFFBF7', borderColor: '#EDE4D8' }}>
              <div className="w-24 h-24 rounded-full flex items-center justify-center mx-auto mb-6" style={{ background: 'linear-gradient(135deg, rgba(114, 47, 55, 0.12), rgba(212, 165, 116, 0.12))' }}>
                <Calendar className="w-12 h-12" style={{ color: '#722F37' }} />
              </div>
              <h3 className="text-2xl font-bold mb-2" style={{ color: '#4A3428', fontFamily: 'Cormorant Garamond, serif' }}>{t('dashEmptyTitle')}</h3>
              <p className="mb-2 max-w-md mx-auto" style={{ color: '#6B5B4F' }}>{t('dashEmptyText')}</p>
              <p className="mb-6 text-sm" style={{ color: '#8B7355', fontStyle: 'italic' }}>{t('dashEmptyCta')}</p>
              <Link href="/capsule/new"><Button>{t('dashFirstLetter')}</Button></Link>
            </div>
          ) : (
            <div className="space-y-4">
              {capsules.map((capsule, index) => (
                <motion.div key={capsule.id} initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.05 * index }}>

                  {/* SCHEDULED + locked */}
                  {capsule.status === 'scheduled' && !isCapsuleOpenable(capsule) && (
                    <motion.div
                      whileHover={{ y: -2, boxShadow: '0 8px 25px rgba(0,0,0,0.06)' }}
                      className="p-6 rounded-2xl border overflow-hidden relative transition-shadow"
                      style={{ background: 'rgba(255, 255, 255, 0.8)', borderColor: 'rgba(237, 228, 216, 0.6)' }}
                    >
                      <div className="absolute inset-0" style={{ background: 'linear-gradient(135deg, rgba(114, 47, 55, 0.03) 0%, transparent 50%, rgba(139, 58, 68, 0.03) 100%)' }} />
                      {/* Timeline dot */}
                      <div className="absolute left-0 top-0 bottom-0 w-1 rounded-full" style={{ background: 'linear-gradient(to bottom, #722F37, #D4A574)' }} />
                      <div className="relative z-10 flex items-start justify-between gap-4 pl-4">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-3 mb-3">
                            <div className="flex items-center gap-2 px-3 py-1.5 rounded-full border" style={{ background: 'rgba(255, 255, 255, 0.8)', borderColor: 'rgba(237, 228, 216, 0.8)' }}>
                              <Lock className="w-3.5 h-3.5" style={{ color: '#722F37' }} />
                              <span className="text-xs font-medium" style={{ color: '#4A3428' }}>{t('dashCapsuleOpen')}{getCountdownText(capsule.delivery_date, locale)}</span>
                            </div>
                            <span className="text-xs" style={{ color: '#8B7355' }}>{formatDate(capsule.delivery_date, locale)}</span>
                          </div>
                          <h3 className="text-lg font-semibold mb-1" style={{ color: '#4A3428' }}>{capsule.title || t('dashUntitled')}</h3>
                          <p className="text-sm line-clamp-2" style={{ color: '#6B5B4F' }}>{capsule.content?.replace(/<[^>]*>/g, '').substring(0, 100)}...</p>
                        </div>
                        <div className="flex items-center gap-2 shrink-0">
                          {capsule.status === 'scheduled' && (
                            <motion.div whileHover={{ scale: 1.1 }} whileTap={{ scale: 0.9 }}>
                              <Button variant="ghost" size="sm" onClick={() => handleTestDelivery(capsule.id)} disabled={testingDelivery === capsule.id}>
                                <Send className="w-4 h-4" />
                              </Button>
                            </motion.div>
                          )}
                          <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ background: 'rgba(255, 255, 255, 0.8)', border: '1px solid rgba(237, 228, 216, 0.8)' }}>
                            <motion.div
                              animate={capsule.status === 'scheduled' ? { opacity: [0.6, 1, 0.6] } : {}}
                              transition={{ duration: 2.5, repeat: Infinity }}
                            >
                              <Lock className="w-4 h-4" style={{ color: '#722F37' }} />
                            </motion.div>
                          </div>
                        </div>
                      </div>
                    </motion.div>
                  )}

                  {/* SENT / DELIVERED / openable */}
                  {(capsule.status === 'sent' || capsule.status === 'delivered' || (capsule.status === 'scheduled' && isCapsuleOpenable(capsule))) && (
                    <div className="p-6 rounded-2xl border" style={{ background: '#FFFBF7', borderColor: '#10B981' }}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <Badge variant="success"><Eye className="w-3 h-3" /> {t('dashBadgeReady')}</Badge>
                            <span className="text-xs" style={{ color: '#6B5B4F' }}>{formatDate(capsule.delivery_date, locale)}</span>
                          </div>
                          <h3 className="text-lg font-semibold mb-1" style={{ color: '#4A3428' }}>{capsule.title || t('dashYourMessage')}</h3>
                          <p className="text-sm line-clamp-2" style={{ color: '#6B5B4F' }}>{capsule.content?.replace(/<[^>]*>/g, '').substring(0, 100)}...</p>
                        </div>
                        <Link href={`/capsule/${capsule.id}`}>
                          <Button variant="secondary" size="sm"><Eye className="w-4 h-4" /> {t('dashReadBtn')}</Button>
                        </Link>
                      </div>
                    </div>
                  )}

                  {/* DRAFT */}
                  {capsule.status === 'draft' && (
                    <div className="p-6 rounded-2xl border" style={{ background: '#FFFBF7', borderColor: '#EDE4D8' }}>
                      <div className="flex items-start justify-between gap-4">
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <Badge variant="warning"><FileText className="w-3 h-3" /> {t('dashBadgeDraft')}</Badge>
                          </div>
                          <h3 className="text-lg font-semibold mb-1" style={{ color: '#4A3428' }}>{capsule.title || t('dashUntitled')}</h3>
                          <p className="text-sm" style={{ color: '#6B5B4F' }}>{formatDate(capsule.created_at, locale)}</p>
                        </div>
                        <div className="flex items-center gap-2">
                          <Link href={`/capsule/new?draft=${capsule.id}`}>
                            <Button variant="ghost" size="sm"><Edit3 className="w-4 h-4" /></Button>
                          </Link>
                          <Button variant="ghost" size="sm" onClick={() => setDeleteConfirm(capsule.id)}>
                            <Trash2 className="w-4 h-4" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Delete confirmation */}
                  {deleteConfirm === capsule.id && (
                    <div className="mt-4 p-4 rounded-xl border" style={{ background: '#FEF2F2', borderColor: '#FCA5A5' }}>
                      <p className="text-sm mb-4" style={{ color: '#991B1B' }}>{t('dashDeleteConfirm')}</p>
                      <div className="flex gap-2">
                        <Button variant="secondary" size="sm" onClick={() => setDeleteConfirm(null)}>{t('dashCancelBtn')}</Button>
                        <Button size="sm" style={{ background: '#DC2626' }} onClick={() => handleDelete(capsule.id)}>
                          <Trash2 className="w-4 h-4" /> {t('dashDeleteBtn')}
                        </Button>
                      </div>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </main>
    </div>
  )
}
