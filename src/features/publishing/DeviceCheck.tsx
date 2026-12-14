import { useEffect, useMemo, useState } from 'react'
import { isWebGLAvailable } from '../../lib/utils/webgl'
import { checkImmersiveAr, detectPlatform } from './environment'

function yesNo(value: boolean): string {
  return value ? 'Yes' : 'No'
}

export function DeviceCheck() {
  const [webxr, setWebxr] = useState<'checking' | 'yes' | 'no'>('checking')
  const platform = useMemo(() => detectPlatform(navigator.userAgent, navigator.maxTouchPoints), [])
  const webgl = useMemo(() => isWebGLAvailable(), [])
  const secure = window.isSecureContext

  useEffect(() => {
    let ignore = false
    void checkImmersiveAr().then((supported) => {
      if (!ignore) setWebxr(supported ? 'yes' : 'no')
    })
    return () => {
      ignore = true
    }
  }, [])

  return (
    <details className="border-flash rounded-2xl p-4 text-sm">
      <summary className="cursor-pointer font-medium text-white">Device capability check</summary>
      <ul className="mt-3 space-y-1.5 text-[#b2b0b7]">
        <li>Secure connection (HTTPS): <strong className="text-white">{yesNo(secure)}</strong></li>
        <li>3D graphics (WebGL): <strong className="text-white">{yesNo(webgl)}</strong></li>
        <li>
          WebXR AR in this browser:{' '}
          <strong className="text-white">
            {webxr === 'checking' ? 'Checking...' : webxr === 'yes' ? 'Yes' : 'No'}
          </strong>
        </li>
      </ul>
      <p className="mt-3 text-[#b2b0b7]">
        {platform === 'ios' &&
          "iPhones and iPads open surface AR in Apple's AR Quick Look, usually from Safari."}
        {platform === 'android' &&
          'On Android, surface AR runs through Chrome with Google Play Services for AR (Scene Viewer or WebXR).'}
        {platform === 'other' &&
          'AR camera tracking runs best on a phone or tablet. On desktop you can explore in full 3D.'}
      </p>
      <p className="mt-2 text-xs text-[#8f8c97]">
        AR behavior varies across devices and browsers; check real hardware before client rollout.
      </p>
    </details>
  )
}
