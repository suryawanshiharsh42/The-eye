import * as THREE from 'three'
import languages from '../data/languages.js'
const V = (x, y, z) => new THREE.Vector3(x, y, z)
const noise = (x, y, z) => Math.sin(x * 7 + Math.sin(y * 5)) * Math.sin(y * 9 + Math.sin(z * 6)) * Math.sin(z * 8 + x * 3)
const clamp = v => Math.min(1, Math.max(0, v))

// Every structure is a surface S(a, b): a is the direction the sentences read, b stacks the lines
function shape(u) {
  const w = 1 + 0.3 * u.y, low = Math.max(0, -u.y)
  const groove = u.z > 0 ? 1 - 0.13 * Math.exp(-(((u.x - 0.22 - 0.25 * low) / 0.08) ** 2)) : 1
  return V(u.x * 1.75 * w * groove + 0.95 * low * low, u.y * 2.15 - 0.75, u.z * 1.35 * w * groove)
}
const ball = (a, b) => {
  const lat = (b - 0.5) * Math.PI, az = (a - 0.5) * Math.PI * 2
  return V(Math.cos(lat) * Math.sin(az), Math.sin(lat), Math.cos(lat) * Math.cos(az))
}
const blob = (pos, size, hex) => ({ hex, f: (a, b) => ball(a, b).multiply(V(...size)).add(V(...pos)) })
const tube = (pts, r, hex) => {
  const curve = new THREE.CatmullRomCurve3(pts.map(p => V(...p))), frames = curve.computeFrenetFrames(100)
  return { hex, f: (a, b) => {
    const i = Math.round(clamp(a) * 100), q = b * Math.PI * 2
    return curve.getPointAt(clamp(a)).addScaledVector(frames.normals[i], r * Math.cos(q)).addScaledVector(frames.binormals[i], -r * Math.sin(q))
  } }
}
// coronary vessel lying on the ventricles: points are [height, angle from front]
const vein = (path, r, hex) => ({ ...tube(path.map(([y, a]) => {
  const k = Math.sqrt(1 - y * y), s = shape(V(Math.sin(a) * k, y, Math.cos(a) * k))
  return s.add(V(s.x, 0, s.z).normalize().multiplyScalar(r)).toArray()
}), r, hex), size: 0.05 })
// point, reading direction and outward normal
const frame = (f, a, b) => {
  const p = f(a, b), t = f(a + 0.006, b).sub(f(a - 0.006, b)), n = t.clone().cross(f(a, b + 0.006).sub(f(a, b - 0.006))).normalize()
  return { p, t: t.normalize(), n }
}
function atlas() {
  const c = document.createElement('canvas'); c.width = 4096; c.height = 2048
  const g = c.getContext('2d'), words = []
  g.font = '700 60px "Segoe UI","Nirmala UI","Gadugi","Ebrima","Leelawadee UI","Myanmar Text","Microsoft Himalaya","Noto Sans",sans-serif'
  g.fillStyle = '#fff'; g.textBaseline = 'middle'
  let x = 0, y = 0
  for (const { text } of languages) {
    const w = Math.ceil(g.measureText(text).width) + 12
    if (x + w > 4096) { x = 0; y += 100 }
    g.fillText(text, x + 6, y + 50)
    words.push({ u: x / 4096, du: w / 4096, v: 1 - (y + 100) / 2048, ratio: w / 100 }); x += w
  }
  const map = new THREE.CanvasTexture(c); map.anisotropy = 8
  return { map, words }
}
export function createHeart() {
  const red = '#d92d3a', blue = '#7486e0', gold = '#ffc163', pink = '#e8507a'
  const parts = [
    { pivot: V(0, 0.6, 0), share: 0.5, size: 0.1, list: [{ hex: '#e62e45', f: (a, b) => shape(ball(a, b)) },
      vein([[0.75, 0.2], [0.35, 0.3], [0, 0.18], [-0.35, 0.36], [-0.65, 0.3], [-0.92, 0.5]], 0.08, gold),
      vein([[0.35, 0.3], [0.1, 0.65], [-0.2, 0.85], [-0.45, 1.15]], 0.045, gold),
      vein([[0.68, 0.1], [0.58, -0.4], [0.5, -0.9], [0.3, -1.3], [-0.1, -1.5]], 0.08, gold),
      vein([[0.5, -0.9], [0.1, -0.7], [-0.35, -0.65], [-0.6, -0.4]], 0.045, gold)] },
    { pivot: V(0, 0.6, -0.2), share: 0.18, size: 0.09, list: [
      blob([-1.3, 0.8, -0.05], [0.8, 1.05, 0.85], pink), blob([1.05, 1, -0.5], [0.85, 0.65, 0.75], pink),
      blob([1.3, 0.8, 0.5], [0.55, 0.32, 0.35], '#ff7a70'), blob([-0.75, 0.95, 0.65], [0.55, 0.38, 0.38], '#ff7a70')] },
    { pivot: V(0, 0.8, 0), share: 0.32, size: 0.085, list: [
      tube([[-0.05, 0.5, 0], [-0.4, 1.7, 0.2], [-0.05, 2.6, 0], [0.7, 2.65, -0.45], [1.05, 1.9, -0.9], [1, 0.2, -1.1]], 0.42, red),
      tube([[-0.25, 2.45, 0], [-0.55, 3.05, 0], [-0.7, 3.55, 0]], 0.18, red),
      tube([[0.2, 2.7, -0.15], [0.2, 3.2, -0.15], [0.15, 3.65, -0.15]], 0.15, red),
      tube([[0.65, 2.65, -0.4], [0.85, 3.1, -0.45], [1.05, 3.5, -0.5]], 0.15, red),
      tube([[0.25, 0.4, 0.75], [0.3, 1.35, 0.8], [0.75, 1.9, 0.3], [1.95, 1.95, -0.3]], 0.4, blue),
      tube([[0.6, 1.75, 0.4], [-0.1, 1.8, -0.7], [-2, 1.65, -0.8]], 0.25, blue),
      tube([[-1.3, 1.3, -0.1], [-1.3, 2.3, -0.05], [-1.2, 3.25, -0.1]], 0.32, blue),
      tube([[-1.3, 0.2, -0.3], [-1.35, -0.6, -0.55], [-1.4, -1.15, -0.65]], 0.33, blue),
      ...[[1, 1.3], [1, 0.75], [-1, 1.2], [-1, 0.7]].map(([s, y]) =>
        tube([[s * 0.9, y, -0.7], [s * 1.7, y, -0.8], [s * 2.3, y + 0.1, -0.85]], 0.17, pink))] },
  ]
  const { map, words } = atlas()
  const u = { map: { value: map }, time: { value: 0 }, appear: { value: 0 }, boom: { value: 0 }, pulse: { value: 0 } }
  const ink = new THREE.ShaderMaterial({
    uniforms: u, transparent: true,
    vertexShader: `attribute vec3 color, nrm; attribute float seed; uniform float time, appear, boom, pulse;
      varying vec2 vUv; varying vec4 vColor;
      void main(){
        float a = clamp(appear*1.8 - seed*.8, 0., 1.);
        vec3 p = position + nrm*(pow(1.-a,3.)*3. + boom*(.3+seed));
        vec3 n = normalize(mat3(modelMatrix)*nrm);
        float light = .3 + .85*max(dot(n, normalize(vec3(-.5,.6,.7))), 0.) + pow(1.-abs(n.z),2.)*.5;
        float wave = exp(-pow((fract(time*.22 - position.y*.16)-.5)*9., 2.));
        vColor = vec4(color*(light + wave*.6 + pulse*.25), a); vUv = uv;
        gl_Position = projectionMatrix*modelViewMatrix*vec4(p,1.);
      }`,
    fragmentShader: `uniform sampler2D map; varying vec2 vUv; varying vec4 vColor;
      void main(){ float a = texture2D(map, vUv).a * vColor.a; if(a < .25) discard; gl_FragColor = vec4(vColor.rgb, a); }`,
  })
  // invisible body: draws nothing, only hides the sentences on the far side
  const hidden = new THREE.MeshBasicMaterial({ colorWrite: false, side: THREE.DoubleSide })
  const group = new THREE.Group(), samples = [], color = new THREE.Color(), shells = []
  let id = 0
  for (const part of parts) {
    part.node = new THREE.Group(); group.add(part.node)
    const data = { position: [], uv: [], color: [], nrm: [], seed: [] }, index = []
    for (const s of part.list) {
      const size = s.size ?? part.size
      let around = 0
      for (let i = 0; i < 40; i++) around += s.f(0.3, i / 40).distanceTo(s.f(0.3, (i + 1) / 40))
      const rows = Math.max(3, Math.round(around / size))
      for (let row = 0; row < rows; row++) {
        const b = (row + 0.5) / rows, len = [0]
        let last = s.f(0, b)
        for (let i = 1; i <= 120; i++) { const q = s.f(i / 120, b); len.push(len[i - 1] + q.distanceTo(last)); last = q }
        const at = d => { let i = 1; while (i < 120 && len[i] < d) i++; return (i - 1 + clamp((d - len[i - 1]) / (len[i] - len[i - 1] || 1))) / 120 }
        for (let d = Math.random() * 0.1; ; id++) {
          const word = words[id % words.length], width = size * word.ratio, fit = Math.min(width, len[120] - d)
          if (fit < width * 0.4) break
          const start = data.seed.length, seed = Math.random()
          color.set(s.hex).multiplyScalar(1 + noise(row * 0.3, d, b * 3) * 0.3)
          if (Math.random() < 0.04) color.set('#ffe0b0')
          for (let k = 0; k <= 8; k++) {
            const { p, t, n } = frame(s.f, at(d + fit * k / 8), b), up = n.clone().cross(t).multiplyScalar(size / 2)
            for (const side of [-1, 1]) {
              data.position.push(...p.clone().addScaledVector(up, side).addScaledVector(n, 0.02).toArray())
              data.uv.push(word.u + word.du * (fit / width) * k / 8, word.v + (side > 0 ? 100 / 2048 : 0))
              data.color.push(color.r, color.g, color.b); data.nrm.push(n.x, n.y, n.z); data.seed.push(seed)
            }
            if (k < 8) { const v = start + k * 2; index.push(v, v + 2, v + 1, v + 1, v + 2, v + 3) }
          }
          d += fit + size * 0.25
        }
      }
      const shell = new THREE.PlaneGeometry(1, 1, 48, 32), pos = shell.attributes.position
      for (let i = 0; i < pos.count; i++) {
        const { p, n } = frame(s.f, pos.getX(i) + 0.5, clamp(pos.getY(i) * 0.996 + 0.5))
        p.addScaledVector(n, -0.03); pos.setXYZ(i, p.x, p.y, p.z)
      }
      const body = new THREE.Mesh(shell, hidden); shells.push(body); part.node.add(body)
    }
    const geo = new THREE.BufferGeometry()
    for (const [name, list] of Object.entries(data))
      geo.setAttribute(name, new THREE.Float32BufferAttribute(list, name === 'uv' ? 2 : name === 'seed' ? 1 : 3))
    geo.setIndex(index)
    const text = new THREE.Mesh(geo, ink); text.frustumCulled = false; part.node.add(text)
    for (let i = 0; i < 56000 * part.share; i++) {
      const s = part.list[Math.floor(Math.random() ** 2 * part.list.length)]
      const p = s.f(Math.random(), Math.random()); color.set(s.hex)
      samples.push([p.x, p.y, p.z, color.r, color.g, color.b])
    }
  }
  // about 63 beats a minute: atria squeeze, then ventricles, then a slow relax
  const update = (t, calm, appear, boom) => {
    const c = (t % 0.95) / 0.95, k = calm ? 0.3 : 1
    const wave = (at, width) => { const d = Math.abs(c - at); return Math.exp(-((Math.min(d, 1 - d) / width) ** 2)) * k }
    const atria = wave(0.08, 0.09), beat = wave(0.3, 0.12)
    ;[1 - 0.055 * beat + 0.012 * atria, 1 - 0.05 * atria + 0.015 * beat, 1 + 0.018 * wave(0.42, 0.15)].forEach((s, i) => {
      const { node, pivot } = parts[i]
      node.scale.setScalar(s); node.position.copy(pivot).multiplyScalar(1 - s)
    })
    parts[0].node.rotation.y = 0.045 * beat
    group.rotation.y = calm ? 0 : Math.sin(t * 0.3) * 0.4
    group.visible = appear > 0; shells.forEach(m => (m.visible = appear > 0.6 && boom < 0.05))
    u.time.value = t; u.appear.value = appear; u.boom.value = boom; u.pulse.value = beat
  }
  return { group, lights: new THREE.Group(), update, samples, count: id }
}
