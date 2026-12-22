import * as THREE from 'three'
const COLS = 384, ROWS = 216
export function createPixels(img, samples) {
  const c = document.createElement('canvas'); c.width = COLS; c.height = ROWS
  const g = c.getContext('2d'); g.drawImage(img, 0, 0, COLS, ROWS)
  const photo = g.getImageData(0, 0, COLS, ROWS).data
  const n = COLS * ROWS, pos = new Float32Array(n * 3), color = new Float32Array(n * 3),
    target = new Float32Array(n * 3), tint = new Float32Array(n * 3), seed = new Float32Array(n)
  for (let i = 0; i < n; i++) {
    const [x, y, z, r, gr, bl] = samples[Math.floor(Math.random() * samples.length)]
    pos.set([((i % COLS) + 0.5) / COLS * 16 - 8, 4.5 - (Math.floor(i / COLS) + 0.5) / ROWS * 9, 0], i * 3)
    color.set([photo[i * 4] / 255, photo[i * 4 + 1] / 255, photo[i * 4 + 2] / 255], i * 3)
    target.set([x, y, z], i * 3)
    tint.set([r, gr, bl].map(v => v ** (1 / 2.2)), i * 3)
    seed[i] = Math.random()
  }
  const geo = new THREE.BufferGeometry()
  for (const [name, a, size] of [['position', pos, 3], ['color', color, 3], ['target', target, 3], ['tint', tint, 3], ['seed', seed, 1]])
    geo.setAttribute(name, new THREE.BufferAttribute(a, size))
  const u = Object.fromEntries(['time', 'form', 'burst', 'heart', 'beat', 'boom', 'fade', 'scale', 'gone'].map(k => [k, { value: 0 }]))
  const mat = new THREE.ShaderMaterial({
    uniforms: u, transparent: true, depthWrite: false,
    vertexShader: `
      attribute vec3 color, target, tint; attribute float seed;
      uniform float time, form, burst, heart, beat, boom, fade, scale, gone;
      varying vec3 vColor; varying float vAlpha;
      vec3 swirl(vec3 p, float a){ return vec3(p.x*cos(a)-p.y*sin(a), p.x*sin(a)+p.y*cos(a), p.z); }
      void main(){
        float f = clamp(form*1.7 - seed*0.7, 0., 1.); f = 1. - pow(1.-f, 3.);
        float a = seed*6283.;
        vec3 from = vec3(cos(a)*(8.+seed*14.), sin(a)*(8.+seed*14.), fract(seed*71.)*16.-10.);
        vec3 p = swirl(mix(from, position, f), (1.-f)*5.);
        // vortex: a spinning galaxy of the same pixels
        float r = 1.5 + fract(seed*37.)*8.;
        vec3 vortex = swirl(vec3(cos(a)*r, sin(a)*r, (fract(seed*13.)-.5)*9.), time*(6./r));
        p = mix(p, vortex, smoothstep(0.,1.,clamp(burst*1.5-seed*.5,0.,1.)));
        float h = smoothstep(0.,1.,clamp(heart*1.6-fract(seed*91.)*.6,0.,1.));
        vec3 goal = target*(1. + beat*.09 + step(.93,seed)*beat*.5);
        goal += normalize(target+.001)*boom*(1.+seed*5.);
        p = mix(p, swirl(goal, sin(h*3.14159)*2.5), h);
        vColor = pow(mix(color, tint*(1.+beat*.6), h), vec3(2.2));
        vAlpha = mix(fade, mix(.4, .9, step(.9,seed)), h) * mix(1., step(.95,seed)*.6, gone);
        vec4 mv = modelViewMatrix*vec4(p,1.);
        gl_Position = projectionMatrix*mv;
        gl_PointSize = mix(1./24., .032, max(h,burst))*1.12*scale/max(.1,-mv.z);
      }`,
    fragmentShader: `varying vec3 vColor; varying float vAlpha;
      void main(){ gl_FragColor = vec4(vColor, vAlpha); }`,
  })
  const points = new THREE.Points(geo, mat); points.frustumCulled = false
  return { points, u }
}
