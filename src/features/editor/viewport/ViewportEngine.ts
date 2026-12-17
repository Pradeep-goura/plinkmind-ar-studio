import * as THREE from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { isAssetObject } from '../sceneSchema'
import type { SceneSettings, VisualObject } from '../sceneSchema'
import { buildEditorGuideGroup } from './editorGuides'
import type { EditorGuideSpec } from './editorGuides'
import { stepGroupAnimation } from './sceneMotion'
import { toSceneTransform } from './transformMath'
import type { ModelTransform, Vec3 } from './transformMath'
import { applyVisualTransform, createSharedVisualLoader, disposeObject3D } from './visualLoader'

export type TransformMode = 'translate' | 'rotate' | 'scale'

type EngineCallbacks = {
  onSelect: (id: string | null) => void
  onTransformEnd: (id: string, transform: ModelTransform) => void
  onAssetFailed: (assetId: string) => void
  onObjectTap?: (objectId: string, group: THREE.Group) => void
  onSettled?: () => void
}

type EngineOptions = {
  maxPixelRatio?: number
  transparent?: boolean
  showGrid?: boolean
  environment?: boolean
  autoRotate?: boolean
  scrollFriendly?: boolean
  animate?: boolean
}

type Entry = {
  id: string
  assetId?: string
  specKey: string
  group: THREE.Group
  placeholder: THREE.Mesh
  content: THREE.Object3D | null
  state: 'pending' | 'loading' | 'ready' | 'error'
}

function visualSpecKey(object: VisualObject): string {
  if (object.type === 'shape') {
    return `shape:${object.geometry}:${object.color}:${object.metalness}:${object.roughness}:${object.opacity}`
  }
  if (object.type === 'text') {
    return `text:${object.content}:${object.color}:${object.backgroundColor ?? ''}:${object.fontSize}:${object.opacity}`
  }
  if (object.type === 'particles') {
    return `particles:${object.color}:${object.count}:${object.radius}:${object.size}:${object.opacity}`
  }
  return `${object.type}:${object.assetId}`
}

export class ViewportEngine {
  private readonly container: HTMLElement
  private readonly callbacks: EngineCallbacks
  private readonly renderer: THREE.WebGLRenderer
  private readonly scene = new THREE.Scene()
  private readonly camera = new THREE.PerspectiveCamera(45, 1, 0.01, 1000)
  private readonly orbit: OrbitControls
  private readonly transform: TransformControls
  private readonly raycaster = new THREE.Raycaster()
  private readonly entries = new Map<string, Entry>()
  private readonly visualLoader = createSharedVisualLoader()
  private readonly observer: ResizeObserver
  private readonly placeholderGeometry = new THREE.BoxGeometry(1, 1, 1)
  private readonly pendingMaterial = new THREE.MeshBasicMaterial({ color: 0x915cff, transparent: true, opacity: 0.3 })
  private readonly errorMaterial = new THREE.MeshBasicMaterial({ color: 0xd32f2f, transparent: true, opacity: 0.4 })
  private readonly hemiLight: THREE.HemisphereLight
  private readonly keyLight: THREE.DirectionalLight
  private environmentTarget: THREE.WebGLRenderTarget | null = null
  private resumeTimer: number | undefined
  private pointerStart: { x: number; y: number } | null = null
  private needsRender = true
  private hasVideo = false
  private hasGuideVideo = false
  private animateObjects: boolean
  private lastTick = performance.now()
  private guideGroup: THREE.Group | null = null
  private guideKey = ''
  private guideToken = 0
  private disposed = false

  constructor(container: HTMLElement, callbacks: EngineCallbacks, options: EngineOptions = {}) {
    this.container = container
    this.callbacks = callbacks
    this.animateObjects = options.animate ?? false

    const transparent = options.transparent ?? false
    let renderer: THREE.WebGLRenderer
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: transparent })
    } catch {
      renderer = new THREE.WebGLRenderer({ antialias: false, alpha: transparent, failIfMajorPerformanceCaveat: false })
    }
    this.renderer = renderer
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, options.maxPixelRatio ?? 2))
    if (transparent) this.renderer.setClearColor(0x000000, 0)
    else this.renderer.setClearColor(0x07060b)

    const canvas = this.renderer.domElement
    canvas.style.display = 'block'
    canvas.style.width = '100%'
    canvas.style.height = '100%'
    container.appendChild(canvas)

    const lit = options.environment === true
    this.hemiLight = new THREE.HemisphereLight(0xffffff, 0x3b354d, lit ? 0.45 : 1.05)
    this.scene.add(this.hemiLight)
    this.keyLight = new THREE.DirectionalLight(0xffffff, lit ? 0.9 : 1.8)
    this.keyLight.position.set(3, 5, 4)
    this.scene.add(this.keyLight)
    if (options.showGrid ?? true) this.scene.add(new THREE.GridHelper(20, 40, 0x5c478a, 0x1c1828))
    if (lit) this.addEnvironment()

    this.orbit = new OrbitControls(this.camera, canvas)
    if (options.scrollFriendly) canvas.style.touchAction = 'pan-y'
    this.orbit.enableDamping = true
    this.orbit.addEventListener('change', () => this.requestRender())
    if (options.autoRotate) this.enableAutoRotate()
    this.resetView()

    this.transform = new TransformControls(this.camera, canvas)
    this.scene.add(this.transform.getHelper())
    this.transform.addEventListener('change', () => this.requestRender())
    this.transform.addEventListener('dragging-changed', (event) => {
      const dragging = Boolean(event.value)
      this.orbit.enabled = !dragging
      if (!dragging) this.commitTransform()
    })

    canvas.addEventListener('pointerdown', this.handlePointerDown)
    canvas.addEventListener('pointerup', this.handlePointerUp)

    this.observer = new ResizeObserver(() => this.resize())
    this.observer.observe(container)
    this.resize()

    this.renderer.setAnimationLoop(() => {
      const now = performance.now()
      const delta = Math.min((now - this.lastTick) / 1000, 0.1)
      this.lastTick = now
      const elapsed = now / 1000

      const moved = this.orbit.update()
      let animated = false
      if (this.animateObjects) {
        for (const entry of this.entries.values()) {
          if (entry.group.visible && stepGroupAnimation(entry.group, elapsed, delta)) {
            animated = true
          }
        }
      }
      if (!this.needsRender && !moved && !this.hasVideo && !this.hasGuideVideo && !animated) return
      this.needsRender = false
      this.renderer.render(this.scene, this.camera)
    })
  }

  private addEnvironment() {
    const generator = new THREE.PMREMGenerator(this.renderer)
    const room = new RoomEnvironment()
    this.environmentTarget = generator.fromScene(room, 0.04)
    this.scene.environment = this.environmentTarget.texture
    room.dispose()
    generator.dispose()
  }

  private enableAutoRotate() {
    this.orbit.autoRotate = true
    this.orbit.autoRotateSpeed = 1.4
    this.orbit.addEventListener('start', () => {
      this.orbit.autoRotate = false
      window.clearTimeout(this.resumeTimer)
    })
    this.orbit.addEventListener('end', () => {
      window.clearTimeout(this.resumeTimer)
      this.resumeTimer = window.setTimeout(() => {
        this.orbit.autoRotate = true
      }, 3000)
    })
  }

  setAnimate(enabled: boolean) {
    this.animateObjects = enabled
    this.lastTick = performance.now()
    this.requestRender()
  }

  setLighting(settings: SceneSettings | undefined, allowAutoRotate = false) {
    if (!settings) return
    this.hemiLight.intensity = settings.ambientIntensity
    this.keyLight.intensity = settings.keyIntensity
    this.keyLight.color.set(settings.keyColor)
    if (allowAutoRotate) {
      this.orbit.autoRotate = settings.autoRotate
    }
    this.requestRender()
  }

  setInside360View(inside: boolean) {
    if (inside) {
      this.orbit.target.set(0, 0.2, -1)
      this.camera.position.set(0, 0.2, 0.05)
      this.orbit.update()
      this.requestRender()
    } else {
      this.resetView()
    }
  }

  setGuide(spec: EditorGuideSpec) {
    const key = JSON.stringify(spec)
    if (key === this.guideKey) return
    this.guideKey = key
    const token = ++this.guideToken
    this.hasGuideVideo = spec.showGuide && spec.trackingMode === 'ar360' && spec.panoramaKind === 'video'

    if (this.guideGroup) {
      this.scene.remove(this.guideGroup)
      disposeObject3D(this.guideGroup)
      this.guideGroup = null
    }
    if (!spec.showGuide) {
      this.requestRender()
      return
    }

    void buildEditorGuideGroup(spec)
      .then((group) => {
        if (this.disposed || this.guideToken !== token) {
          if (group) disposeObject3D(group)
          return
        }
        if (group) {
          this.guideGroup = group
          this.scene.add(group)
        }
        this.requestRender()
      })
      .catch(() => undefined)
  }

  requestRender() {
    this.needsRender = true
  }

  private resize() {
    const width = Math.max(this.container.clientWidth, 1)
    const height = Math.max(this.container.clientHeight, 1)
    this.renderer.setSize(width, height, false)
    this.camera.aspect = width / height
    this.camera.updateProjectionMatrix()
    this.requestRender()
  }

  private readonly handlePointerDown = (event: PointerEvent) => {
    if (event.button !== 0 || this.transform.dragging || this.transform.axis !== null) {
      this.pointerStart = null
      return
    }
    this.pointerStart = { x: event.clientX, y: event.clientY }
  }

  private readonly handlePointerUp = (event: PointerEvent) => {
    const start = this.pointerStart
    this.pointerStart = null
    if (!start || event.button !== 0) return
    if (Math.hypot(event.clientX - start.x, event.clientY - start.y) > 4) return
    this.pick(event)
  }

  private pick(event: PointerEvent) {
    const rect = this.renderer.domElement.getBoundingClientRect()
    const pointer = new THREE.Vector2(
      ((event.clientX - rect.left) / rect.width) * 2 - 1,
      -((event.clientY - rect.top) / rect.height) * 2 + 1,
    )
    this.raycaster.setFromCamera(pointer, this.camera)
    const groups = [...this.entries.values()].filter((entry) => entry.group.visible).map((entry) => entry.group)
    const hit = this.raycaster.intersectObjects(groups, true)[0]
    const id = hit ? this.findObjectId(hit.object) : null
    if (id) {
      const entry = this.entries.get(id)
      if (entry) this.callbacks.onObjectTap?.(id, entry.group)
    }
    this.callbacks.onSelect(id)
  }

  private findObjectId(object: THREE.Object3D): string | null {
    let node: THREE.Object3D | null = object
    while (node) {
      const id: unknown = node.userData.objectId
      if (typeof id === 'string') return id
      node = node.parent
    }
    return null
  }

  private commitTransform() {
    const group = this.transform.object
    if (!group) return
    const id: unknown = group.userData.objectId
    if (typeof id !== 'string') return
    const position: Vec3 = [group.position.x, group.position.y, group.position.z]
    const rotation: Vec3 = [group.rotation.x, group.rotation.y, group.rotation.z]
    const scale: Vec3 = [group.scale.x, group.scale.y, group.scale.z]
    this.callbacks.onTransformEnd(id, toSceneTransform(position, rotation, scale))
  }

  private createEntry(object: VisualObject): Entry {
    const group = new THREE.Group()
    group.userData.objectId = object.id
    const placeholder = new THREE.Mesh(this.placeholderGeometry, this.pendingMaterial)
    placeholder.position.y = 0.5
    group.add(placeholder)
    this.scene.add(group)
    return {
      id: object.id,
      assetId: isAssetObject(object) ? object.assetId : undefined,
      specKey: visualSpecKey(object),
      group,
      placeholder,
      content: null,
      state: 'pending',
    }
  }

  private markError(entry: Entry) {
    entry.state = 'error'
    entry.placeholder.material = this.errorMaterial
    this.requestRender()
  }

  private notifyIfSettled() {
    if (this.disposed) return
    for (const entry of this.entries.values()) {
      if (entry.state === 'pending' || entry.state === 'loading') return
    }
    this.callbacks.onSettled?.()
  }

  private startLoad(entry: Entry, object: VisualObject, url?: string) {
    entry.state = 'loading'
    this.visualLoader
      .loadVisualObject(object, url)
      .then((content) => {
        if (this.disposed || this.entries.get(entry.id) !== entry) {
          disposeObject3D(content)
          return
        }
        entry.group.remove(entry.placeholder)
        if (entry.content) {
          entry.group.remove(entry.content)
          disposeObject3D(entry.content)
        }
        entry.content = content
        entry.group.add(content)
        entry.state = 'ready'
        this.requestRender()
        this.notifyIfSettled()
      })
      .catch((error: unknown) => {
        console.error('Asset load failed', error)
        if (this.disposed) return
        this.markError(entry)
        if (entry.assetId) this.callbacks.onAssetFailed(entry.assetId)
        this.notifyIfSettled()
      })
  }

  syncObjects(objects: VisualObject[], urls: ReadonlyMap<string, string>, missing: ReadonlySet<string>) {
    const keep = new Set<string>()
    this.hasVideo = objects.some((object) => object.type === 'video' && object.visible)

    for (const object of objects) {
      keep.add(object.id)
      const nextSpecKey = visualSpecKey(object)
      const existing = this.entries.get(object.id)
      const entry = existing ?? this.createEntry(object)
      this.entries.set(object.id, entry)

      // Rebuild procedural shape/text geometry or canvas texture whenever styling edits happen.
      if (existing && existing.specKey !== nextSpecKey) {
        existing.specKey = nextSpecKey
        existing.state = 'pending'
      }

      const beingDragged = this.transform.dragging && this.transform.object === entry.group
      if (!beingDragged) applyVisualTransform(entry.group, object)

      if ((object.type === 'image' || object.type === 'video') && entry.content instanceof THREE.Mesh) {
        const mat = entry.content.material
        if (mat instanceof THREE.MeshBasicMaterial) mat.opacity = object.opacity
        if (object.type === 'video' && mat instanceof THREE.MeshBasicMaterial && mat.map instanceof THREE.VideoTexture) {
          mat.map.image.loop = object.loop
        }
      }

      entry.group.visible = object.visible
      if (!object.visible && this.transform.object === entry.group) this.transform.detach()

      if (entry.state === 'pending') {
        if (!isAssetObject(object)) {
          this.startLoad(entry, object)
        } else {
          const url = urls.get(object.assetId)
          if (url) this.startLoad(entry, object, url)
          else if (missing.has(object.assetId)) this.markError(entry)
        }
      }
    }

    for (const [id, entry] of this.entries) {
      if (keep.has(id)) continue
      if (this.transform.object === entry.group) this.transform.detach()
      disposeObject3D(entry.group)
      this.scene.remove(entry.group)
      this.entries.delete(id)
    }

    this.requestRender()
    this.notifyIfSettled()
  }

  setSelected(id: string | null) {
    const entry = id ? this.entries.get(id) : undefined
    if (entry && entry.group.visible) this.transform.attach(entry.group)
    else this.transform.detach()
    this.requestRender()
  }

  setMode(mode: TransformMode) {
    this.transform.setMode(mode)
    this.requestRender()
  }

  setSnap(enabled: boolean) {
    this.transform.setTranslationSnap(enabled ? 0.1 : null)
    this.transform.setRotationSnap(enabled ? THREE.MathUtils.degToRad(15) : null)
    this.transform.setScaleSnap(enabled ? 0.1 : null)
  }

  resetView() {
    this.camera.near = 0.01
    this.camera.far = 1000
    this.camera.updateProjectionMatrix()
    this.camera.position.set(4, 3, 5)
    this.orbit.target.set(0, 0.5, 0)
    this.orbit.update()
    this.requestRender()
  }

  frame(selectedId: string | null) {
    const box = new THREE.Box3()
    const selected = selectedId ? this.entries.get(selectedId) : undefined
    if (selected) {
      box.setFromObject(selected.group)
    } else {
      for (const entry of this.entries.values()) {
        if (entry.group.visible) box.expandByObject(entry.group)
      }
    }
    if (box.isEmpty()) {
      this.resetView()
      return
    }

    const size = box.getSize(new THREE.Vector3())
    const centre = box.getCenter(new THREE.Vector3())
    const radius = Math.max(size.x, size.y, size.z, 0.001) / 2
    const distance = (radius / Math.tan(THREE.MathUtils.degToRad(this.camera.fov) / 2)) * 1.6

    const direction = this.camera.position.clone().sub(this.orbit.target).normalize()
    this.orbit.target.copy(centre)
    this.camera.position.copy(centre).addScaledVector(direction, distance)
    this.camera.near = Math.max(distance / 100, 0.001)
    this.camera.far = Math.max(distance * 100, 100)
    this.camera.updateProjectionMatrix()
    this.orbit.update()
    this.requestRender()
  }

  dispose() {
    this.disposed = true
    window.clearTimeout(this.resumeTimer)
    this.renderer.setAnimationLoop(null)
    this.observer.disconnect()
    const canvas = this.renderer.domElement
    canvas.removeEventListener('pointerdown', this.handlePointerDown)
    canvas.removeEventListener('pointerup', this.handlePointerUp)
    this.transform.detach()
    this.transform.dispose()
    this.orbit.dispose()
    this.visualLoader.dispose()
    if (this.guideGroup) {
      this.scene.remove(this.guideGroup)
      disposeObject3D(this.guideGroup)
      this.guideGroup = null
    }
    this.placeholderGeometry.dispose()
    this.pendingMaterial.dispose()
    this.errorMaterial.dispose()
    this.environmentTarget?.dispose()
    this.renderer.forceContextLoss()
    this.renderer.dispose()
    canvas.remove()
  }
}
