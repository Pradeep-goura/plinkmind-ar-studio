import { Euler, MathUtils, Quaternion, Vector3 } from 'three'

const zee = new Vector3(0, 0, 1)
const euler = new Euler()
const q0 = new Quaternion()
const q1 = new Quaternion(-Math.sqrt(0.5), 0, 0, Math.sqrt(0.5))

type DeviceOrientationPermissionEvent = typeof DeviceOrientationEvent & {
  requestPermission?: () => Promise<'granted' | 'denied'>
}

type WebkitCompassEvent = DeviceOrientationEvent & {
  webkitCompassHeading?: number
  webkitCompassAccuracy?: number
  absolute?: boolean
}

export async function askMotionPermission(): Promise<void> {
  const Orientation = window.DeviceOrientationEvent as DeviceOrientationPermissionEvent | undefined
  if (Orientation && typeof Orientation.requestPermission === 'function') {
    const answer = await Orientation.requestPermission()
    if (answer !== 'granted') {
      throw Object.assign(new Error('Motion sensor permission was declined.'), { name: 'NotAllowedError' })
    }
  }
}

function screenAngle(): number {
  const angle = screen.orientation?.angle ?? (window as Window & { orientation?: number }).orientation ?? 0
  return MathUtils.degToRad(angle)
}

export class OrientationLook {
  private alpha = 0
  private beta = 90
  private gamma = 0
  private compassHeading: number | null = null
  public compassAccuracy: number | null = null
  public hasSensor = false
  private readonly absoluteMode: boolean
  private readonly target = new Quaternion()
  private readonly drag = { yaw: 0, pitch: 0, active: false, x: 0, y: 0 }
  private readonly dragTarget: HTMLElement

  constructor(dragTarget: HTMLElement, options: { absolute?: boolean } = {}) {
    this.dragTarget = dragTarget
    this.absoluteMode = Boolean(options.absolute)
  }

  private readonly onDeviceOrientation = (rawEvent: DeviceOrientationEvent) => {
    const event = rawEvent as WebkitCompassEvent
    if (event.alpha == null && event.beta == null && event.webkitCompassHeading == null) return
    this.hasSensor = true

    if (typeof event.webkitCompassHeading === 'number' && Number.isFinite(event.webkitCompassHeading)) {
      this.compassHeading = event.webkitCompassHeading
      if (typeof event.webkitCompassAccuracy === 'number') this.compassAccuracy = event.webkitCompassAccuracy
      // iOS webkitCompassHeading is clockwise from North; alpha is counter-clockwise.
      this.alpha = 360 - event.webkitCompassHeading
    } else if (event.alpha != null) {
      this.alpha = event.alpha
      if (this.absoluteMode && event.absolute) {
        this.compassHeading = (360 - event.alpha) % 360
      }
    }
    this.beta = event.beta ?? 90
    this.gamma = event.gamma ?? 0
  }

  private readonly onPointerDown = (event: PointerEvent) => {
    this.drag.active = true
    this.drag.x = event.clientX
    this.drag.y = event.clientY
  }

  private readonly onPointerMove = (event: PointerEvent) => {
    if (!this.drag.active || this.hasSensor) return
    this.drag.yaw += (event.clientX - this.drag.x) * 0.005
    this.drag.pitch = MathUtils.clamp(this.drag.pitch + (event.clientY - this.drag.y) * 0.005, -1.4, 1.4)
    this.drag.x = event.clientX
    this.drag.y = event.clientY
  }

  private readonly onPointerUp = () => {
    this.drag.active = false
  }

  start(): this {
    if (this.absoluteMode) {
      window.addEventListener('deviceorientationabsolute' as keyof WindowEventMap, this.onDeviceOrientation as EventListener)
    }
    window.addEventListener('deviceorientation', this.onDeviceOrientation)
    this.dragTarget.addEventListener('pointerdown', this.onPointerDown)
    window.addEventListener('pointermove', this.onPointerMove)
    window.addEventListener('pointerup', this.onPointerUp)
    return this
  }

  stop(): void {
    if (this.absoluteMode) {
      window.removeEventListener('deviceorientationabsolute' as keyof WindowEventMap, this.onDeviceOrientation as EventListener)
    }
    window.removeEventListener('deviceorientation', this.onDeviceOrientation)
    this.dragTarget.removeEventListener('pointerdown', this.onPointerDown)
    window.removeEventListener('pointermove', this.onPointerMove)
    window.removeEventListener('pointerup', this.onPointerUp)
  }

  heading(): number | null {
    return this.compassHeading
  }

  apply(camera: { quaternion: Quaternion }, smoothing?: number): void {
    if (this.hasSensor) {
      euler.set(MathUtils.degToRad(this.beta), MathUtils.degToRad(this.alpha), MathUtils.degToRad(-this.gamma), 'YXZ')
      this.target.setFromEuler(euler)
      this.target.multiply(q1)
      this.target.multiply(q0.setFromAxisAngle(zee, -screenAngle()))
    } else {
      euler.set(-this.drag.pitch, -this.drag.yaw, 0, 'YXZ')
      this.target.setFromEuler(euler)
    }
    camera.quaternion.slerp(this.target, smoothing ?? (this.hasSensor ? 0.35 : 0.5))
  }
}
