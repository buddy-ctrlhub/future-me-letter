import { forwardRef, useId, InputHTMLAttributes } from 'react'
import { clsx } from 'clsx'
import { twMerge } from 'tailwind-merge'

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  icon?: React.ReactNode
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, icon, id, 'aria-describedby': describedBy, ...props }, ref) => {
    // Every input needs an id: without one the visible label is not
    // associated and screen readers announce an unlabeled field.
    const generatedId = useId()
    const inputId = id ?? generatedId
    const errorId = error ? `${inputId}-error` : undefined
    const describedByIds = [describedBy, errorId].filter(Boolean).join(' ') || undefined

    return (
      <div className="w-full">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium mb-2" style={{ color: '#4A3428' }}>
            {label}
          </label>
        )}
        <div className="relative">
          {icon && (
            <div className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: '#6B5B4F' }}>
              {icon}
            </div>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={error ? true : undefined}
            aria-describedby={describedByIds}
            className={twMerge(
              clsx(
                'w-full px-4 py-3 rounded-xl border-2 transition-all focus:outline-none',
                icon ? 'pl-12' : '',
                error 
                  ? 'border-red-500 bg-red-50' 
                  : 'border-parchment-dark bg-surface focus:border-primary',
                className
              )
            )}
            style={{ 
              color: '#4A3428',
              background: '#FFFBF7'
            }}
            {...props}
          />
        </div>
        {error && (
          <p id={errorId} className="mt-2 text-sm text-red-600">{error}</p>
        )}
      </div>
    )
  }
)

Input.displayName = 'Input'

export { Input }
