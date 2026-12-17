import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Button } from '../../components/ui/Button'
import { TextField } from '../../components/ui/TextField'
import type { TrackingMode } from '../../types/project'
import { SCENE_TEMPLATES, getDefaultTemplateForMode } from '../editor/sceneTemplates'
import type { SceneTemplateId } from '../editor/sceneTemplates'
import { PROJECT_MODE_OPTIONS } from './trackingModes'

type CreateProjectModalProps = {
  open: boolean
  busy: boolean
  onClose: () => void
  onCreate: (name: string, mode: TrackingMode, templateId: SceneTemplateId) => void
}

function ModeArtwork({ id }: { id: TrackingMode | 'geo' }) {
  if (id === 'qr') {
    return (
      <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
        <rect x="12" y="14" width="40" height="36" rx="6" fill="#915cff" opacity="0.22" />
        <rect x="20" y="20" width="10" height="10" rx="2" fill="#dd8bf6" />
        <rect x="34" y="20" width="10" height="10" rx="2" fill="#dd8bf6" />
        <rect x="20" y="34" width="10" height="10" rx="2" fill="#dd8bf6" />
        <path d="M35 35h9v9h-9z" fill="#e93eea" />
      </svg>
    )
  }
  if (id === 'image') {
    return (
      <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
        <rect x="10" y="18" width="44" height="32" rx="6" fill="#ffa539" opacity="0.22" />
        <circle cx="24" cy="30" r="5" fill="#ffb847" />
        <path d="M16 44l11-11 8 8 6-6 9 9H16z" fill="#ffa539" />
      </svg>
    )
  }
  if (id === 'geo') {
    return (
      <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
        <path d="M32 10c-8.8 0-16 7-16 15.6C16 37 32 54 32 54s16-17 16-28.4C48 17 40.8 10 32 10z" fill="#58e1d1" opacity="0.35" />
        <circle cx="32" cy="26" r="6" fill="#58e1d1" opacity="0.7" />
      </svg>
    )
  }
  if (id === 'surface') {
    return (
      <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
        <path d="M12 44l20-10 20 10-20 10-20-10z" fill="#66caff" opacity="0.25" />
        <path d="M32 14l12 7v14l-12 7-12-7V21l12-7z" fill="#66caff" />
      </svg>
    )
  }
  if (id === 'ar360') {
    return (
      <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
        <ellipse cx="32" cy="40" rx="22" ry="9" fill="none" stroke="#dd8bf6" strokeWidth="3" />
        <circle cx="32" cy="24" r="9" fill="#e93eea" opacity="0.8" />
      </svg>
    )
  }
  return (
    <svg viewBox="0 0 64 64" className="h-11 w-11" aria-hidden="true">
      <path d="M32 12c-10 0-17 7-17 18 0 12 8 22 17 22s17-10 17-22c0-11-7-18-17-18z" fill="#915cff" opacity="0.25" />
      <path d="M21 28l11-4 11 4-4 10-7 5-7-5-4-10z" fill="none" stroke="#dd8bf6" strokeWidth="2.5" />
    </svg>
  )
}

export function CreateProjectModal({ open, busy, onClose, onCreate }: CreateProjectModalProps) {
  const [selectedMode, setSelectedMode] = useState<TrackingMode>('surface')
  const [templateId, setTemplateId] = useState<SceneTemplateId>(() => getDefaultTemplateForMode('surface'))
  const [name, setName] = useState('')
  const selectedTemplate = SCENE_TEMPLATES.find((t) => t.id === templateId) ?? SCENE_TEMPLATES[0]!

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
    onCreate(name, selectedMode, templateId)
    setName('')
  }

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/80 p-4 backdrop-blur-md"
      role="dialog"
      aria-modal="true"
      aria-labelledby="create-project-heading"
    >
      <div className="border-flash max-h-[92vh] w-full max-w-4xl overflow-y-auto rounded-[1.75rem] p-6 shadow-[0_24px_90px_rgba(145,92,255,0.3)] md:p-8">
        <div className="flex items-start justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-eyebrow">Create a new project</p>
            <h2 id="create-project-heading" className="mt-1 text-2xl font-medium text-white">
              Let&apos;s start
            </h2>
            <p className="text-sm text-[#b2b0b7]">Choose a tracking mode and optional starter blueprint</p>
          </div>
          <Button variant="outline" onClick={onClose} aria-label="Close create project dialog">
            Close
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-6">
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
                    if (!option.disabled) {
                      const nextMode = option.id as TrackingMode
                      setSelectedMode(nextMode)
                      setTemplateId(getDefaultTemplateForMode(nextMode))
                    }
                  }}
                  aria-pressed={isSelected}
                  className={`flex flex-col rounded-2xl border p-4 text-left transition ${
                    option.disabled
                      ? 'cursor-not-allowed border-white/8 bg-white/[0.02] opacity-45'
                      : isSelected
                        ? 'border-[#dd8bf6] bg-[#915cff]/18 ring-2 ring-[#dd8bf6]/70'
                        : 'border-white/12 bg-[#0b0910] hover:border-[#dd8bf6]/50'
                  }`}
                >
                  <div className="relative mb-3 grid h-20 place-items-center rounded-xl border border-white/10 bg-[#060508]">
                    <span className="absolute right-2 top-2 rounded-full border border-white/15 bg-white/10 px-2 py-0.5 font-mono text-[10px] uppercase tracking-wider text-white">
                      {option.badge}
                    </span>
                    <ModeArtwork id={option.id} />
                  </div>
                  <span className="text-sm font-medium text-white">{option.title}</span>
                  <span className="mt-1 text-xs leading-relaxed text-[#b2b0b7]">{option.description}</span>
                  {option.disabled && (
                    <span className="mt-2 font-mono text-[10px] uppercase tracking-wider text-amber-300/80">
                      Unavailable right now
                    </span>
                  )}
                </button>
              )
            })}
          </div>

          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-[0.08em] text-[#b2b0b7]">
              Starter template
            </p>
              <div className="grid gap-2 sm:grid-cols-3 lg:grid-cols-4">
              {SCENE_TEMPLATES.map((tpl) => {
                const active = templateId === tpl.id
                return (
                  <button
                    key={tpl.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setTemplateId(tpl.id)}
                    className={`rounded-xl border p-3 text-left transition ${
                      active
                        ? 'border-[#dd8bf6] bg-[#915cff]/18'
                        : 'border-white/12 bg-[#0b0910] hover:border-white/30'
                    }`}
                  >
                    <p className="text-xs font-medium text-white">{tpl.title}</p>
                    <p className="mt-1 text-[11px] leading-snug text-[#b2b0b7]">{tpl.description}</p>
                  </button>
                )
              })}
            </div>
            <div className="mt-3 rounded-xl border border-[#dd8bf6]/25 bg-[#0b0910]/90 p-3 text-xs text-[#b2b0b7]">
              <p>
                <strong className="text-white">How it is built:</strong> {selectedTemplate.howCreated}
              </p>
              <p className="mt-1">
                <strong className="text-[#dd8bf6]">How it works:</strong> {selectedTemplate.howItWorks}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-end gap-3 border-t border-white/10 pt-5">
            <div className="min-w-[240px] flex-1">
              <TextField
                id="modal-project-name"
                name="name"
                label="Project name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Luxury Watch Configurator"
                required
              />
            </div>
            <Button type="submit" disabled={busy}>
              {busy ? 'Creating...' : 'Create project ->'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
