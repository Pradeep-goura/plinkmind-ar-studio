import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { TextField } from '../../components/ui/TextField'
import type { TrackingMode } from '../../types/project'
import { PROJECT_MODE_OPTIONS } from './trackingModes'

type CreateProjectModalProps = {
  open: boolean
  busy: boolean
  onClose: () => void
  onCreate: (name: string, mode: TrackingMode) => void
}

function ModeArtwork({ id }: { id: TrackingMode | 'geo' }) {
  if (id === 'qr') {
    return (
      <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
        <rect x="12" y="14" width="40" height="36" rx="6" fill="#4f46e5" opacity="0.18" />
        <rect x="20" y="20" width="10" height="10" rx="2" fill="#4338ca" />
        <rect x="34" y="20" width="10" height="10" rx="2" fill="#4338ca" />
        <rect x="20" y="34" width="10" height="10" rx="2" fill="#4338ca" />
        <path d="M35 35h9v9h-9z" fill="#7c3aed" />
      </svg>
    )
  }
  if (id === 'image') {
    return (
      <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
        <rect x="10" y="18" width="44" height="32" rx="6" fill="#f59e0b" opacity="0.22" />
        <circle cx="24" cy="30" r="5" fill="#d97706" />
        <path d="M16 44l11-11 8 8 6-6 9 9H16z" fill="#b45309" />
      </svg>
    )
  }
  if (id === 'geo') {
    return (
      <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
        <path d="M32 10c-8.8 0-16 7-16 15.6C16 37 32 54 32 54s16-17 16-28.4C48 17 40.8 10 32 10z" fill="#0d9488" opacity="0.45" />
        <circle cx="32" cy="26" r="6" fill="#0f766e" opacity="0.6" />
      </svg>
    )
  }
  if (id === 'surface') {
    return (
      <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
        <path d="M12 44l20-10 20 10-20 10-20-10z" fill="#0284c7" opacity="0.25" />
        <path d="M32 14l12 7v14l-12 7-12-7V21l12-7z" fill="#0369a1" />
      </svg>
    )
  }
  if (id === 'ar360') {
    return (
      <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
        <ellipse cx="32" cy="40" rx="22" ry="9" fill="none" stroke="#7e22ce" strokeWidth="3" />
        <circle cx="32" cy="24" r="9" fill="#9333ea" opacity="0.75" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12" aria-hidden="true">
      <path d="M32 12c-10 0-17 7-17 18 0 12 8 22 17 22s17-10 17-22c0-11-7-18-17-18z" fill="#4f46e5" opacity="0.22" />
      <path d="M21 28l11-4 11 4-4 10-7 5-7-5-4-10z" fill="none" stroke="#3730a3" strokeWidth="2.5" />
    </svg>
  )
}

export function CreateProjectModal({ open, busy, onClose, onCreate }: CreateProjectModalProps) {
  const [selectedMode, setSelectedMode] = useState<TrackingMode>('surface')
  const [name, setName] = useState('')

  useEffect(() => {
    if (!open) return
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [open, onClose])

  if (!open) return null

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onCreate(name, selectedMode)
    setName('')
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/50 p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-project-heading"
    >
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-card bg-brand-paper p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4 border-b border-black/10 pb-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-neutral-600">Create a new project</p>
            <h2 id="create-project-heading" className="text-2xl font-semibold">Let's start</h2>
            <p className="text-sm text-neutral-700">Choose type of project</p>
          </div>
          <Button variant="outline" onClick={onClose} aria-label="Close create project dialog">
            Close
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="mt-5 space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-3">
            {PROJECT_MODE_OPTIONS.map((option) => {
              const isSelected = !option.disabled && selectedMode === option.id
              return (
                <button
                  key={option.id}
                  type="button"
                  disabled={option.disabled}
                  title={option.disabledReason}
                  onClick={() => {
                    if (!option.disabled) setSelectedMode(option.id as TrackingMode)
                  }}
                  aria-pressed={isSelected}
                  className={`flex flex-col rounded-card border p-4 text-left transition ${
                    option.disabled
                      ? 'cursor-not-allowed border-neutral-200 bg-neutral-100/70 opacity-60'
                      : isSelected
                        ? 'border-brand-ink bg-white ring-2 ring-brand-ink'
                        : 'border-neutral-300 bg-white hover:border-neutral-500'
                  }`}
                >
                  <div className={`relative mb-3 grid h-24 place-items-center rounded-md bg-gradient-to-br ${option.accent}`}>
                    <span className="absolute right-2 top-2 rounded bg-brand-ink px-1.5 py-0.5 text-[10px] font-semibold text-brand-paper">
                      {option.badge}
                    </span>
                    <ModeArtwork id={option.id} />
                  </div>
                  <span className="font-semibold text-sm">{option.title}</span>
                  <span className="mt-1 text-xs text-neutral-700">{option.description}</span>
                  {option.disabled && (
                    <span className="mt-2 text-[11px] font-medium text-neutral-600">Unavailable right now</span>
                  )}
                </button>
              )
            })}
          </div>

          <div className="flex flex-wrap items-end gap-3 border-t border-black/10 pt-4">
            <div className="min-w-[220px] flex-1">
              <TextField
                id="modal-project-name"
                name="name"
                label="Project name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Product Launch Card"
                required
              />
            </div>
            <Button type="submit" disabled={busy}>
              {busy ? 'Creating...' : 'Create project'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
