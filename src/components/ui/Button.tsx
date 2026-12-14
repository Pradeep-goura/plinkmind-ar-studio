import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link } from 'react-router-dom'

const base =
  'inline-flex items-center justify-center gap-2 rounded-full px-5 py-2.5 text-sm font-medium transition-all active:scale-[0.98] motion-reduce:transition-none motion-reduce:active:scale-100 disabled:cursor-not-allowed disabled:opacity-50'

const variants = {
  primary: 'btn-flash',
  light: 'btn-ice',
  outline:
    'border border-white/18 bg-white/[0.04] text-[#f5f4f7] hover:border-[#dd8bf6]/70 hover:bg-white/[0.09]',
  outlineLight:
    'border border-white/25 bg-white/[0.05] text-[#f5f4f7] hover:border-[#dd8bf6] hover:bg-white/[0.1]',
  danger:
    'border border-[#ff6367]/45 bg-[#ff6367]/15 text-[#ffb4b6] hover:bg-[#ff6367]/25',
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: keyof typeof variants
}

export function Button({ variant = 'primary', type = 'button', className = '', ...props }: ButtonProps) {
  return <button type={type} className={`${base} ${variants[variant]} ${className}`} {...props} />
}

type ButtonLinkProps = {
  to: string
  variant?: keyof typeof variants
  className?: string
  onClick?: () => void
  children: ReactNode
}

export function ButtonLink({ to, variant = 'primary', className = '', onClick, children }: ButtonLinkProps) {
  return (
    <Link to={to} onClick={onClick} className={`${base} ${variants[variant]} ${className}`}>
      {children}
    </Link>
  )
}
