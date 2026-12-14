import { useState } from 'react'
import { Button } from '../../components/ui/Button'
import { StatusBadge } from '../../components/ui/StatusBadge'
import type { Asset } from '../../types/asset'
import { formatBytes } from './fileRules'

type AssetRowProps = {
  asset: Asset
  busy: boolean
  onPreview: () => void
  onDelete: () => void
}

const kindLabels = { model: '3D model', audio: 'Audio', image: 'Image', video: 'Video' }

export function AssetRow({ asset, busy, onPreview, onDelete }: AssetRowProps) {
  const [confirming, setConfirming] = useState(false)

  return (
    <li className="border-flash hover-glow rounded-2xl p-5">
      <div className="mb-2 flex flex-wrap gap-2">
        <StatusBadge tone="info" label={kindLabels[asset.kind]} />
      </div>
      <h3 className="break-words text-base font-medium text-white">{asset.originalName}</h3>
      <p className="mt-1 text-xs text-[#b2b0b7]">
        {formatBytes(asset.sizeBytes)} · Uploaded{' '}
        {new Date(asset.createdAt).toLocaleDateString('en-IN', {
          day: 'numeric',
          month: 'short',
          year: 'numeric',
        })}
      </p>

      {confirming ? (
        <div
          className="mt-4 rounded-xl border border-[#ff6367]/45 bg-[#361015]/70 p-3 text-xs text-[#ffd2d3]"
          role="group"
          aria-label="Confirm delete"
        >
          <p>Delete &ldquo;{asset.originalName}&rdquo;? This cannot be undone.</p>
          <div className="mt-3 flex gap-2">
            <Button
              variant="danger"
              className="px-4 py-1.5 text-xs"
              disabled={busy}
              onClick={() => {
                setConfirming(false)
                onDelete()
              }}
            >
              Yes, delete
            </Button>
            <Button variant="outline" className="px-4 py-1.5 text-xs" onClick={() => setConfirming(false)}>
              Cancel
            </Button>
          </div>
        </div>
      ) : (
        <div className="mt-4 flex flex-wrap gap-2">
          <Button variant="outline" className="px-4 py-1.5 text-xs" disabled={busy} onClick={onPreview}>
            Preview
          </Button>
          <Button variant="outline" className="px-4 py-1.5 text-xs" disabled={busy} onClick={() => setConfirming(true)}>
            Delete
          </Button>
        </div>
      )}
    </li>
  )
}
