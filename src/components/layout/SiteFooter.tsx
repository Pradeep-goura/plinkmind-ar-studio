import { Link } from 'react-router-dom'
import { PlinkmindMark } from './PlinkmindMark'

export function SiteFooter() {
  return (
    <footer className="border-t border-white/10 bg-[#030304]">
      <div className="mx-auto grid max-w-7xl gap-8 px-5 py-12 md:grid-cols-3">
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <PlinkmindMark size={26} />
            <span className="font-display text-base font-light text-white">Plinkmind AR Studio</span>
          </div>
          <p className="max-w-sm text-sm text-[#b2b0b7]">
            Browser-based WebAR authoring &amp; spatial computing studio. No app required on phones.
          </p>
          <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[#dd8bf6]">
            In active closed beta
          </p>
        </div>

        <div className="space-y-2 text-sm">
          <p className="text-eyebrow">Studio</p>
          <ul className="space-y-1.5 text-[#b2b0b7]">
            <li><Link to="/features" className="hover:text-white">Platform capabilities</Link></li>
            <li><Link to="/dashboard" className="hover:text-white">Workspace dashboard</Link></li>
            <li><Link to="/diag" className="hover:text-white">Device &amp; network check</Link></li>
          </ul>
        </div>

        <div className="space-y-2 text-sm">
          <p className="text-eyebrow">Company &amp; Legal</p>
          <ul className="space-y-1.5 text-[#b2b0b7]">
            <li>
              <a href="https://plinkmind.tech/" target="_blank" rel="noreferrer" className="hover:text-white">
                plinkmind.tech
              </a>
            </li>
            <li>
              <a href="https://www.plinkmind.world/" target="_blank" rel="noreferrer" className="hover:text-white">
                plinkmind.world
              </a>
            </li>
            <li><Link to="/privacy" className="hover:text-white">Privacy policy (draft)</Link></li>
            <li><Link to="/terms" className="hover:text-white">Terms of use (draft)</Link></li>
          </ul>
        </div>
      </div>
    </footer>
  )
}
