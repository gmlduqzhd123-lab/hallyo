import { useEffect } from 'react'
import { X } from 'lucide-react'

interface ModalProps {
  isOpen: boolean
  onClose: () => void
  title: string
  children: React.ReactNode
}

export function Modal({ isOpen, onClose, title, children }: ModalProps) {
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => { document.body.style.overflow = '' }
  }, [isOpen])

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div 
        className="absolute inset-0 bg-accent-navy/20 backdrop-blur-sm transition-opacity"
        onClick={onClose}
      />
      
      {/* Modal Dialog */}
      <div role="dialog" aria-modal="true" aria-label={title} className="relative bg-white rounded-2xl w-full max-w-lg shadow-[0_20px_60px_rgb(0,71,171,0.15)] overflow-hidden flex flex-col max-h-[90dvh]">
        <div className="flex items-center justify-between p-4 sm:px-6 border-b border-slate-100">
          <h2 className="text-xl font-bold text-accent-navy">{title}</h2>
          <button type="button" aria-label="닫기"
            onClick={onClose}
            className="p-2 bg-slate-50 text-slate-400 hover:text-primary hover:bg-secondary/20 rounded-xl transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        
        <div className="p-4 sm:p-6 overflow-y-auto">
          {children}
        </div>
      </div>
    </div>
  )
}
