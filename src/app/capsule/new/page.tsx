'use client'

import { Suspense } from 'react'
import { CapsuleEditorContent } from './CapsuleEditorContent'
import { useI18n } from '@/lib/i18n'

export default function CapsuleEditorPage() {
  return (
    <Suspense fallback={<LoadingFallback />}>
      <CapsuleEditorContent />
    </Suspense>
  )
}

function LoadingFallback() {
  const { t } = useI18n()

  return (
    <div className="min-h-screen flex items-center justify-center" style={{ background: '#FDF8F3' }}>
      <div className="text-center">
        <div className="w-12 h-12 border-4 rounded-full animate-spin mx-auto mb-4" style={{ borderColor: '#F5EDE4', borderTopColor: '#722F37' }} />
        <p style={{ color: '#6B5B4F' }}>{t('editorLoading')}</p>
      </div>
    </div>
  )
}
