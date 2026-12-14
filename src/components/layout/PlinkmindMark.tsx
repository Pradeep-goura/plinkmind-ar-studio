import logoUrl from '../../assets/plinkmind-logo-128.png'

export function PlinkmindMark({ size = 36 }: { size?: number }) {
  return (
    <span className="inline-flex shrink-0 items-center justify-center rounded-full bg-white p-1 shadow-[0_0_24px_rgba(221,139,246,0.35)]">
      <img src={logoUrl} width={size} height={size} alt="Plinkmind logo" className="rounded-full" />
    </span>
  )
}
