import * as THREE from 'three'
import gsap from 'gsap'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
import { createHeart } from './heart.js'
import { createPixels } from './pixels.js'
import config from '../config.js'

export async function createExperience(host) {
  const img = await new Promise((res, rej) => {
    const i = new Image(); i.onload = () => res(i)
    i.onerror = () => rej(new Error('Put both.jpg in public/assets/eyes, then reload.'))
    i.src = `${import.meta.env.BASE_URL}assets/eyes/both.jpg`
  })
  const renderer = new THREE.WebGLRenderer({ antialias: true })
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75)); host.appendChild(renderer.domElement)
  const scene = new THREE.Scene(); scene.background = new THREE.Color('#05020a')
  const camera = new THREE.PerspectiveCamera(40, 1, 0.05, 200)
  const map = new THREE.Texture(img); map.colorSpace = THREE.SRGBColorSpace; map.needsUpdate = true
  const photo = new THREE.Mesh(new THREE.PlaneGeometry(16, 9), new THREE.MeshBasicMaterial({ map, transparent: true, opacity: 0 }))
  const heart = createHeart(), pixels = createPixels(img, heart.samples), u = pixels.u
  const stars = new THREE.BufferGeometry()
  stars.setAttribute('position', new THREE.Float32BufferAttribute(Array.from({ length: 3600 }, () => (Math.random() - 0.5) * 30), 3))
  const dust = new THREE.Points(stars, new THREE.PointsMaterial({ color: '#ffc9a8', size: 0.05, transparent: true, depthWrite: false }))
  scene.add(photo, pixels.points, heart.group, heart.lights, dust)
  const composer = new EffectComposer(renderer); composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0, 0.5, 0.7)
  composer.addPass(bloom); composer.addPass(new OutputPass())

  const tan = Math.tan(THREE.MathUtils.degToRad(20))
  const eye = config[config.focus], target = { x: (eye.x - 0.5) * 16, y: (0.5 - eye.y) * 9 }
  const state = {}, mouse = { x: 0, y: 0 }
  let far = 12, heartFar = 14, boomAt = -9
  const resize = () => {
    const w = host.clientWidth, h = host.clientHeight
    camera.aspect = w / h; camera.updateProjectionMatrix(); renderer.setSize(w, h); composer.setSize(w, h)
    // cover the screen; on upright phones keep both eyes in view instead
    far = (camera.aspect >= 1.3 ? Math.min(9, 16 / camera.aspect) : 12.5 / camera.aspect) / (2 * tan)
    heartFar = Math.max(7.8 / camera.aspect, 10) / (2 * tan)
    u.scale.value = (h * renderer.getPixelRatio()) / (2 * tan)
  }
  // drag: spin. right-drag, shift-drag or two fingers: move. wheel or pinch: zoom.
  const view = { rx: 0, ry: 0, x: 0, y: 0, zoom: 1 }, fingers = new Map(), el = renderer.domElement
  let travel = 0
  const ready = () => state.words >= 1
  const zoomBy = k => { view.zoom = THREE.MathUtils.clamp(view.zoom * k, 0.35, 3) }
  const down = e => {
    if (!fingers.size) travel = 0
    el.setPointerCapture(e.pointerId); fingers.set(e.pointerId, { x: e.clientX, y: e.clientY })
  }
  const move = e => {
    mouse.x = e.clientX / innerWidth - 0.5; mouse.y = e.clientY / innerHeight - 0.5
    const f = fingers.get(e.pointerId)
    if (!f || !ready()) return
    const dx = e.clientX - f.x, dy = e.clientY - f.y, other = [...fingers].find(([id]) => id !== e.pointerId)?.[1]
    const unit = (2 * tan * heartFar * view.zoom) / host.clientHeight
    travel += Math.abs(dx) + Math.abs(dy)
    if (other) {
      const before = Math.hypot(f.x - other.x, f.y - other.y), after = Math.hypot(e.clientX - other.x, e.clientY - other.y)
      if (before && after) zoomBy(before / after)
      view.x += dx * unit / 2; view.y -= dy * unit / 2; travel += 10
    } else if (e.shiftKey || e.buttons === 2) { view.x += dx * unit; view.y -= dy * unit }
    else { view.ry += dx * 0.008; view.rx = THREE.MathUtils.clamp(view.rx + dy * 0.008, -1.2, 1.2) }
    f.x = e.clientX; f.y = e.clientY
  }
  const up = e => {
    fingers.delete(e.pointerId)
    if (e.type === 'pointerup' && e.button === 0 && !fingers.size && travel < 6 && ready()) boomAt = timer.getElapsedTime()
  }
  const wheel = e => { e.preventDefault(); if (ready()) zoomBy(Math.exp(e.deltaY * 0.001)) }
  const menu = e => e.preventDefault()
  const events = { pointerdown: down, pointermove: move, pointerup: up, pointercancel: up, wheel, contextmenu: menu }
  for (const [name, fn] of Object.entries(events)) el.addEventListener(name, fn, { passive: false })
  addEventListener('resize', resize); resize()
  const calm = matchMedia('(prefers-reduced-motion: reduce)').matches
  const timer = new THREE.Clock(), clamp = THREE.MathUtils.clamp, lerp = THREE.MathUtils.lerp
  const tl = gsap.timeline({ paused: true })
  const reset = () => Object.assign(state, { form: 0, sharp: 0, zoom: 0, out: 0, burst: 0, heart: 0, words: 0 })
  reset()
  tl.to(state, { form: 1, duration: 3.2, ease: 'none' })
    .to(state, { sharp: 1, duration: 0.8 }, 3)
    .to(state, { sharp: 0, duration: 0.5 }, 4)
    .to(state, { zoom: 1, duration: 2.2, ease: 'power2.in' }, 4)
    .to(state, { burst: 1, duration: 2, ease: 'power2.out' }, 6.1)
    .to(state, { out: 1, duration: 3.5, ease: 'power3.inOut' }, 6.1)
    .to(state, { heart: 1, duration: 3, ease: 'power1.inOut' }, 8)
    .to(state, { words: 1, duration: 3, ease: 'power1.out' }, 9.8)
  if (calm) tl.timeScale(1.8)
  tl.play()
  renderer.setAnimationLoop(() => {
    const t = timer.getElapsedTime()
    // zoom in on the pupil (never showing past the photo), then pull out to the heart
    const d = far * Math.pow(0.7 / far, state.zoom), maxX = Math.max(0, 8 - d * tan * camera.aspect), maxY = Math.max(0, 4.5 - d * tan)
    camera.position.set(
      lerp(clamp(target.x * state.zoom * 1.6, -maxX, maxX), fingers.size ? 0 : mouse.x, state.out),
      lerp(clamp(target.y * state.zoom * 1.6, -maxY, maxY), fingers.size ? 0 : -mouse.y, state.out),
      lerp(d, heartFar * view.zoom, state.out))
    camera.lookAt(camera.position.x * (1 - state.out), camera.position.y * (1 - state.out), 0)
    const boom = t - boomAt
    Object.assign(u.time, { value: t }); u.form.value = state.form; u.burst.value = state.burst; u.heart.value = state.heart
    u.beat.value = 0; u.gone.value = state.words * (1 - Math.min(1, u.boom.value)); u.fade.value = 1 - state.sharp
    u.boom.value = boom < 2 ? Math.sin(Math.min(1, boom / 2) * Math.PI) * 1.5 : 0
    photo.material.opacity = state.sharp; photo.visible = state.sharp > 0.01
    heart.update(t, calm, state.words, u.boom.value)
    heart.group.rotation.set(view.rx, heart.group.rotation.y + view.ry, 0); heart.group.position.set(view.x, view.y, 0)
    pixels.points.rotation.set(view.rx * state.words, heart.group.rotation.y * state.words, 0); pixels.points.position.copy(heart.group.position)
    bloom.strength = state.burst * (0.7 - 0.4 * state.words)
    dust.material.opacity = state.burst * 0.8; dust.rotation.z = t * 0.08
    composer.render()
  })
  return {
    replay() { reset(); Object.assign(view, { rx: 0, ry: 0, x: 0, y: 0, zoom: 1 }); boomAt = -9; tl.restart() },
    dispose() {
      tl.kill(); renderer.setAnimationLoop(null)
      removeEventListener('resize', resize)
      for (const [name, fn] of Object.entries(events)) el.removeEventListener(name, fn)
      scene.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose() })
      bloom.dispose(); composer.dispose(); renderer.dispose(); renderer.domElement.remove()
    },
  }
}
