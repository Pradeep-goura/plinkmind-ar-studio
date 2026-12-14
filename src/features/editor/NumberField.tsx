import { useState } from 'react'

type NumberFieldProps = {
  id: string
  label: string
  value: number
  min: number
  max: number
  onCommit: (value: number) => void
}

function isAcceptable(text: string, min: number, max: number): boolean {
  const parsed = Number(text)
  return text.trim() !== '' && Number.isFinite(parsed) && parsed >= min && parsed <= max
}

export function NumberField({ id, label, value, min, max, onCommit }: NumberFieldProps) {
  const [text, setText] = useState(String(value))
  const [previous, setPrevious] = useState(value)

  if (value !== previous) {
    setPrevious(value)
    if (Number(text) !== value) setText(String(value))
  }

  const valid = isAcceptable(text, min, max)

  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-mono text-[11px] text-[#b2b0b7]">
        {label}
      </label>
      <input
        id={id}
        type="text"
        inputMode="decimal"
        value={text}
        aria-invalid={!valid}
        onChange={(event) => {
          const nextText = event.target.value
          setText(nextText)
          if (isAcceptable(nextText, min, max)) onCommit(Number(nextText))
        }}
        className={`w-full rounded-lg border bg-[#0d0b12] px-2 py-1 text-xs text-white focus:border-[#dd8bf6] focus:outline-none ${
          valid ? 'border-white/15' : 'border-[#ff6367]'
        }`}
      />
    </div>
  )
}
