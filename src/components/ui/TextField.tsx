import type { InputHTMLAttributes } from 'react'

type TextFieldProps = Omit<InputHTMLAttributes<HTMLInputElement>, 'id'> & {
  id: string
  label: string
}

export function TextField({ id, label, ...inputProps }: TextFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1.5 block text-xs font-medium uppercase tracking-[0.08em] text-[#b2b0b7]">
        {label}
      </label>
      <input
        id={id}
        {...inputProps}
        className="w-full rounded-xl border border-white/15 bg-[#0d0b12] px-3.5 py-2.5 text-sm text-[#f5f4f7] placeholder:text-[#6f6d78] focus:border-[#dd8bf6] focus:outline-none disabled:opacity-55"
      />
    </div>
  )
}
