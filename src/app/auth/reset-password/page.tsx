'use client'

import { Suspense } from 'react'
import { ResetPasswordContent } from './page-content'

export default function ResetPasswordPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen flex items-center justify-center" style={{ background: '#FDF8F3' }}>
        <div className="w-8 h-8 border-4 rounded-full animate-spin" style={{ borderColor: '#EDE4D8', borderTopColor: '#722F37' }} />
      </div>
    }>
      <ResetPasswordContent />
    </Suspense>
  )
}
