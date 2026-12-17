import * as THREE from 'three'
import type { VisualObject } from '../sceneSchema'

export function safeExternalUrl(raw: string | undefined): string | null {
  if (!raw) return null
  try {
    const parsed = new URL(raw)
    if (parsed.protocol === 'https:' || parsed.protocol === 'http:') return parsed.toString()
  } catch {
    return null
  }
  return null
}

export function stepMixers(root: THREE.Object3D, delta: number): boolean {
  let active = false
  root.traverse((node) => {
    const mixer = node.userData.__mixer as THREE.AnimationMixer | undefined
    if (mixer) {
      mixer.update(delta)
      active = true
    }
  })
  return active
}

export function stepGroupAnimation(group: THREE.Object3D, elapsed: number, delta: number): boolean {
  let active = stepMixers(group, delta)
  const object = group.userData.visualObject as VisualObject | undefined
  if (!object) return active

  const activeSpin = group.userData.spinActive as boolean | undefined
  const mode = activeSpin === true ? 'spin-y' : activeSpin === false ? 'none' : object.animation ?? 'none'
  if (mode === 'none') return active

  const speed = object.animationSpeed ?? 1
  if (mode === 'spin-y') {
    group.rotation.y += delta * speed * 1.15
    active = true
  } else if (mode === 'float') {
    const baseY = typeof group.userData.baseY === 'number' ? (group.userData.baseY as number) : object.position[1]
    group.position.y = baseY + Math.sin(elapsed * speed * 2.1) * 0.08
    active = true
  } else if (mode === 'pulse') {
    const baseScale = (group.userData.baseScale as [number, number, number] | undefined) ?? object.scale
    const factor = 1 + Math.sin(elapsed * speed * 2.6) * 0.07
    group.scale.set(baseScale[0] * factor, baseScale[1] * factor, baseScale[2] * factor)
    active = true
  }
  return active
}

export function stepSceneGroupMotion(root: THREE.Object3D, elapsed: number, delta: number): boolean {
  let active = false
  for (const child of root.children) {
    if (stepGroupAnimation(child, elapsed, delta)) active = true
  }
  return active
}

export type TapAudioHandler = (audioId: string | undefined) => void
export type TapRuntimeHandlers = {
  onPlayAudio?: TapAudioHandler
  onToggleTarget?: (targetObjectId: string, mode: 'toggle' | 'show' | 'hide') => void
  onGoToScene?: (sceneId: string) => void
}

function findObjectInRoot(root: THREE.Object3D | null, objectId: string): THREE.Object3D | undefined {
  if (!root) return undefined
  for (const child of root.children) {
    const vo = child.userData.visualObject as VisualObject | undefined
    if (vo?.id === objectId || child.userData.objectId === objectId) return child
  }
  return undefined
}

export function executeVisualTap(
  group: THREE.Object3D,
  handlers?: TapAudioHandler | TapRuntimeHandlers,
  rootForTargets?: THREE.Object3D | null,
) {
  const object = group.userData.visualObject as VisualObject | undefined
  if (!object || !object.tapAction || object.tapAction === 'none') return false

  const callbacks: TapRuntimeHandlers =
    typeof handlers === 'function' ? { onPlayAudio: handlers } : (handlers ?? {})

  if (object.tapAction === 'toggle-spin') {
    const current =
      typeof group.userData.spinActive === 'boolean'
        ? (group.userData.spinActive as boolean)
        : object.animation === 'spin-y'
    group.userData.spinActive = !current
    return true
  }

  if (object.tapAction === 'toggle-visible') {
    const targetId = object.tapTargetObjectId
    if (targetId && callbacks.onToggleTarget) {
      callbacks.onToggleTarget(targetId, 'toggle')
    } else if (targetId) {
      const target = findObjectInRoot(rootForTargets ?? group.parent, targetId)
      if (target) target.visible = !target.visible
    } else {
      group.visible = !group.visible
    }
    return true
  }

  if (object.tapAction === 'show-object' || object.tapAction === 'hide-object') {
    const show = object.tapAction === 'show-object'
    const targetId = object.tapTargetObjectId
    if (targetId && callbacks.onToggleTarget) {
      callbacks.onToggleTarget(targetId, show ? 'show' : 'hide')
    } else if (targetId) {
      const target = findObjectInRoot(rootForTargets ?? group.parent, targetId)
      if (target) target.visible = show
    } else {
      group.visible = show
    }
    return true
  }

  if (object.tapAction === 'play-audio') {
    callbacks.onPlayAudio?.(object.tapAudioId)
    return true
  }

  if (object.tapAction === 'go-to-scene' && object.tapSceneId) {
    callbacks.onGoToScene?.(object.tapSceneId)
    return true
  }

  if (object.tapAction === 'open-url') {
    const safe = safeExternalUrl(object.tapUrl)
    if (safe) window.open(safe, '_blank', 'noopener,noreferrer')
    return Boolean(safe)
  }

  if (object.tapAction === 'call-phone' && object.tapPhone) {
    const digits = object.tapPhone.replace(/[^+\d]/g, '')
    if (digits.length >= 3) window.location.href = `tel:${digits}`
    return digits.length >= 3
  }

  if (object.tapAction === 'send-email' && object.tapEmail) {
    window.location.href = `mailto:${encodeURIComponent(object.tapEmail)}`
    return true
  }

  return false
}

export function attachTapRaycaster(
  domElement: HTMLElement,
  camera: THREE.Camera,
  root: THREE.Object3D,
  handlers?: TapAudioHandler | TapRuntimeHandlers,
): () => void {
  const raycaster = new THREE.Raycaster()
  let start: { x: number; y: number } | null = null

  const onDown = (event: PointerEvent) => {
    start = { x: event.clientX, y: event.clientY }
  }
  const onUp = (event: PointerEvent) => {
    if (!start) return
    const moved = Math.hypot(event.clientX - start.x, event.clientY - start.y)
    start = null
    if (moved > 8) return
    const rect = domElement.getBoundingClientRect()
    const pointer = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    )
    raycaster.setFromCamera(pointer, camera)
    const hit = raycaster.intersectObjects(root.children, true)[0]
    if (!hit) return
    let node: THREE.Object3D | null = hit.object
    while (node && node.parent !== root && !node.userData.visualObject) {
      node = node.parent
    }
    if (node) executeVisualTap(node, handlers, root)
  }

  domElement.addEventListener('pointerdown', onDown)
  domElement.addEventListener('pointerup', onUp)
  return () => {
    domElement.removeEventListener('pointerdown', onDown)
    domElement.removeEventListener('pointerup', onUp)
  }
}
