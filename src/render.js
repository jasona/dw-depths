import * as T from 'three'
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import { yaw, basis, dist } from './world.js'
import { architecture, objects } from './scenery.js'
import { actor } from './actors.js'

const shapes = {
  stone: new RoundedBoxGeometry(1, 1, 1, 1, 0.045),
  box: new T.BoxGeometry(),
  ball: new T.DodecahedronGeometry(0.5),
  rod: new T.CylinderGeometry(0.5, 0.5, 1, 10),
  cone: new T.CylinderGeometry(0.03, 0.5, 1, 8),
  skirt: new T.CylinderGeometry(0.32, 0.5, 1, 9),
  gem: new T.OctahedronGeometry(0.5),
  flat: new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2),
}
function texture(fn, n = 64) {
  const data = new Uint8Array(n * n * 4)
  for (let i = 0; i < n * n; i++) data.set(fn((i % n) / n, Math.floor(i / n) / n), i * 4)
  const t = new T.DataTexture(data, n, n)
  t.needsUpdate = true
  t.wrapS = t.wrapT = T.RepeatWrapping
  return t
}
const noise = texture(() => {
  const v = 170 + Math.random() * 85
  return [v, v, v, 255]
}, 128)
const cutaway = { value: new T.Vector2() }
const stone = new T.MeshPhongMaterial({ shininess: 8, specular: 0x090909, flatShading: true })
stone.onBeforeCompile = (s) => {
  s.uniforms.grit = { value: noise }
  s.uniforms.heroXZ = cutaway
  s.vertexShader =
    'varying vec3 wp;\n' +
    s.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nwp=(modelMatrix * instanceMatrix * vec4(position,1.)).xyz;',
    )
  s.fragmentShader =
    'uniform sampler2D grit; uniform vec2 heroXZ; varying vec3 wp;\n' +
    s.fragmentShader.replace(
      '#include <color_fragment>',
      `#include <color_fragment>
    vec2 delta=wp.xz-heroXZ;
    float forward=dot(delta,vec2(.575,.818));
    float side=abs(dot(delta,vec2(.818,-.575)));
    if(forward>1.1 && forward<5.2 && side<1.4 && wp.y>.91 && wp.y>forward*.84-.38) discard;
    vec2 uvw=wp.xz+wp.y*vec2(0.52,1.);
    float speck=texture2D(grit,uvw*.21).r*texture2D(grit,uvw*.045).r;
    diffuseColor.rgb*=.28+speck;
  `,
    )
}
const glow = new T.MeshBasicMaterial()
const water = new T.MeshPhongMaterial({
  color: 0x688598,
  shininess: 38,
  specular: 0xefffff,
  transparent: true,
  opacity: 0.55,
  depthWrite: false,
})
const ripple = { value: 0 }
water.onBeforeCompile = (s) => {
  s.uniforms.wave = ripple
  s.vertexShader =
    'varying vec3 pos;\n' +
    s.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\npos=(instanceMatrix*vec4(position,1.)).xyz;',
    )
  s.fragmentShader =
    'varying vec3 pos; uniform float wave;\n' +
    s.fragmentShader.replace(
      '#include <normal_fragment_maps>',
      `#include <normal_fragment_maps>
    vec2 p=pos.xz;
    float a=sin(p.x*15.+p.y*36.+wave*2.)*.03+sin(p.y*31.+wave)*.03;
    normal=normalize(normal+vec3(a,a*.7,0.));
    float edge=sin(p.x*7.+p.y*2.)*.2+sin(p.y*12.+p.x*3.)*.1+cos(p.y*5.)*.3;
    diffuseColor.a*=smoothstep(-.46,.43,edge);
  `,
    )
}
const fade = texture((x, y) => [255, 255, 255, 255 * Math.max(0, 1 - Math.hypot(2 * x - 1, 2 * y - 1)) ** 2])
const soft = new T.MeshBasicMaterial({
  map: fade,
  transparent: true,
  depthWrite: false,
  blending: T.AdditiveBlending,
})
const shade = new T.MeshBasicMaterial({ map: fade, transparent: true, depthWrite: false, opacity: 0.9 })
const mats = { stone, glow, water, soft, shade }
const m = new T.Matrix4(),
  rot = new T.Quaternion(),
  pos = new T.Vector3(),
  size = new T.Vector3(),
  euler = new T.Euler(),
  col = new T.Color()
class Batch {
  constructor(scene, chunked = false) {
    this.chunked = chunked
    this.scene = scene
    this.groups = {}
    this.stack = [new T.Matrix4()]
    this.level = 0
  }
  push(x, y, z, ry = 0, rx = 0, rz = 0, scale = 1) {
    const p = this.stack[this.level++]
    const next = (this.stack[this.level] ??= new T.Matrix4())
    next
      .compose(pos.set(x, y, z), rot.setFromEuler(euler.set(rx, ry, rz, 'YXZ')), size.setScalar(scale))
      .premultiply(p)
  }
  pop() {
    this.level--
  }
  add(shape, color, x, y, z, w, h, d, ry = 0, rx = 0, rz = 0, mat = 'stone') {
    const tr = this.stack[this.level].elements
    const k =
      shape +
      mat +
      (this.chunked ? ':' + Math.round((x + tr[12]) / 12) + ',' + Math.round((z + tr[14]) / 12) : '')
    let b = this.groups[k]
    if (!b || b.count >= b.instanceMatrix.count) {
      const next = new T.InstancedMesh(shapes[shape], mats[mat], b ? b.count * 2 : 64)
      next.count = 0
      next.receiveShadow = mat === 'stone' || mat === 'water'
      next.castShadow = mat === 'stone' && shape !== 'flat'
      next.frustumCulled = false
      if (b) {
        next.instanceMatrix.array.set(b.instanceMatrix.array)
        next.setColorAt(0, col)
        next.instanceColor.array.set(b.instanceColor.array)
        next.count = b.count
        this.scene.remove(b)
        b.dispose()
      }
      this.scene.add(next)
      b = this.groups[k] = next
    }
    m.compose(
      pos.set(x, y, z),
      rot.setFromEuler(euler.set(rx, ry, rz, 'YXZ')),
      size.set(w, h, d),
    ).premultiply(this.stack[this.level])
    b.setMatrixAt(b.count, m)
    b.setColorAt(b.count++, col.set(color))
  }
  box(...args) {
    this.add('box', ...args)
  }
  lit(shape, ...args) {
    while (args.length < 10) args.push(0)
    this.add(shape, ...args, 'glow')
  }
  shadow(x, z, w = 1, d = w) {
    this.add('flat', 0, x, 0.038, z, w, 1, d, 0, 0, 0, 'shade')
  }
  halo(x, y, z, s, c) {
    this.add('flat', c, x, y, z, s, 1, s, yaw, Math.PI / 2 - angle, 0, 'soft')
  }
  begin() {
    for (const b of Object.values(this.groups)) b.count = 0
  }
  end() {
    for (const b of Object.values(this.groups)) {
      b.instanceMatrix.needsUpdate = true
      b.instanceColor.needsUpdate = true
      if (this.chunked) {
        b.computeBoundingSphere()
        b.frustumCulled = true
      }
    }
  }
  clear() {
    for (const b of Object.values(this.groups)) {
      this.scene.remove(b)
      b.dispose()
    }
    this.groups = {}
  }
}
const angle = 0.71
const frag = `
uniform sampler2D frame;
uniform sampler2D depth;
uniform vec2 pixel;
varying vec2 uv0;
float noise(vec2 p){return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.54);}
float bayer(vec2 p){vec2 a=mod(floor(p),2.);return a.x*2.+a.y*3.-4.*a.x*a.y;}
void main(){
  vec2 uv=uv0;
  float z=texture2D(depth,uv).x;
  float blur=smoothstep(.29,.535,abs(uv.y-.5))*2.6;
  vec3 c=texture2D(frame,uv).rgb;
  if(blur>.3){
    float total=1.;
    for(int i=0;i<8;i++){
      float a=float(i)*.785398;
      vec2 v=uv+pixel*blur*vec2(cos(a),sin(a));
      float w=1.-smoothstep(.015,.07,abs(texture2D(depth,v).r-z));
      c+=texture2D(frame,v).rgb*w;total+=w;
    }
    c/=total;
  }
  c*=1.32;
  c=(c*(2.51*c+.03))/(c*(2.43*c+.59)+.14);
  c=pow(max(c,vec3(0.)),vec3(.4545));
  vec2 p=uv/pixel;
  float b=(bayer(p)*4.+bayer(p*.5))/16.;
  c*=1.-.7*smoothstep(.27,.75,length(uv-.5));
  c=floor(c*62.+b)/62.+(noise(gl_FragCoord.xy)-.5)*.026;
  gl_FragColor=vec4(c,1.);
}`
export class Renderer {
  constructor(canvas) {
    const r = (this.r = new T.WebGLRenderer({
      canvas,
      antialias: false,
      alpha: false,
      powerPreference: 'high-performance',
    }))
    r.shadowMap.enabled = true
    r.shadowMap.type = T.PCFShadowMap
    const scene = (this.scene = new T.Scene())
    scene.background = new T.Color(0x080e19)
    this.cam = new T.OrthographicCamera(-10, 10, 6, -6, 0.1, 75)
    this.target = new T.WebGLRenderTarget(512, 512, {
      minFilter: T.NearestFilter,
      magFilter: T.NearestFilter,
      depthTexture: new T.DepthTexture(512, 512),
      type: T.HalfFloatType,
    })
    this.post = new T.Scene()
    this.pc = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
    this.pixel = new T.Vector2()
    this.post.add(
      new T.Mesh(
        new T.PlaneGeometry(2, 2),
        new T.ShaderMaterial({
          uniforms: {
            frame: { value: this.target.texture },
            depth: { value: this.target.depthTexture },
            pixel: { value: this.pixel },
          },
          vertexShader: 'varying vec2 uv0; void main(){uv0=uv; gl_Position=vec4(position.xy,0.,1.);}',
          fragmentShader: frag,
        }),
      ),
    )
    this.ambient = new T.HemisphereLight(0xb0caff, 0x4d405e, 0.64)
    const moon = new T.DirectionalLight(0x90bfff, 0.93)
    moon.position.set(1, 4, -6)
    this.torch = new T.PointLight(0xffab53, 10, 7, 1.65)
    this.torch.castShadow = true
    this.torch.shadow.mapSize.set(512, 512)
    Object.assign(this.torch.shadow.camera, { near: 0.12, far: 12 })
    this.torch.shadow.camera.updateProjectionMatrix()
    this.torch.shadow.bias = -0.002
    this.torch.shadow.normalBias = 0.022
    this.lights = Array.from({ length: 5 }, () => new T.PointLight(0xff8e30, 9, 6.3, 1.6))
    scene.add(...this.lights, this.ambient, moon, this.torch)
    this.static = new Batch(scene, true)
    this.d = new Batch(scene)
    this.focus = new T.Vector3()
    this.clock = 0
    this.resize()
    window.addEventListener('resize', () => this.resize())
  }
  resize() {
    this.resized = true
    const w = innerWidth,
      h = innerHeight
    this.r.setSize(w, h, false)
    const s = Math.min(0.8, Math.max(0.53, 790 / w))
    const x = Math.floor(w * s),
      y = Math.floor(h * s)
    this.target.setSize(x, y)
    this.pixel.set(1 / x, 1 / y)
  }
  draw(g, dt) {
    const title = g.mode === 'title',
      d = this.d,
      h = g.hero
    if (g.active || title) this.clock += dt
    ripple.value = this.clock
    cutaway.value.set(h.x, h.z)
    const t = this.clock,
      aspect = innerWidth / innerHeight,
      mobile = aspect < 0.95
    const height = title ? (mobile ? 11 : 9.65) : Math.max(12.6, 9 / aspect)
    const width = height * aspect
    const offset = basis(title && !mobile ? -width * 0.195 : 0, 0)
    const goal = new T.Vector3(h.x + offset.x, title ? (mobile ? 4.6 : 1.27) : 0.56, h.z + offset.z)
    const fresh = g.world !== this.world
    this.focus.lerp(goal, fresh || this.resized ? 1 : 1 - Math.exp(-dt * 7))
    this.resized = false
    const f = this.focus,
      c = this.cam
    c.left = -width / 2
    c.right = width / 2
    c.top = height / 2
    c.bottom = -height / 2
    c.updateProjectionMatrix()
    c.position
      .set(Math.sin(yaw) * Math.cos(angle), Math.sin(angle), Math.cos(yaw) * Math.cos(angle))
      .multiplyScalar(38)
      .add(f)
    c.lookAt(f)
    if (g.shake && g.active) c.position.x += g.shake * (Math.random() - 0.5)
    if (fresh) {
      this.world = g.world
      this.static.clear()
      this.fires = architecture(this.static, g.world)
      this.static.end()
      this.ambient.intensity = 0.51 - Math.min(0.18, g.depth * 0.029)
    }
    d.begin()
    const near = (o) => dist(o, h) < Math.max(13, width * 0.83)
    const torches = this.fires.filter(near).sort((a, b) => dist(a, h) - dist(b, h))
    for (let i = 0; i < this.lights.length; i++) {
      const l = this.lights[i],
        o = torches[i]
      l.intensity = o ? 15 + Math.sin(t * 9 + i) * 0.73 : 0
      if (o) l.position.set(o.x, o.y + 0.22, o.z)
    }
    objects(d, g, t, near, title)
    actor(d, h, g, t, this.torch)
    for (const e of g.enemies) if (near(e)) actor(d, e, g, t)
    this.torch.intensity = (16 + g.upgrades[2] * 2) * (1 + 0.055 * Math.sin(t * 16) + 0.04 * Math.sin(t * 34))
    this.torch.distance = 7 + g.upgrades[2] * 0.8
    for (const o of [...torches, this.torch.position]) flame(d, o.x, o.y, o.z, t + o.z)
    for (let i = 0; i < 112; i++) {
      const x = h.x + Math.sin(i * 337) * 7,
        z = h.z + Math.cos(i * 131) * 6
      d.lit(
        'gem',
        i % 3 ? 0x837665 : 0xf7ce82,
        x + 0.25 * Math.sin(t + i),
        (i * 0.32 + t * 0.13) % 3,
        z,
        0.019,
        0.022,
        0.019,
      )
    }
    d.end()
    this.r.setRenderTarget(this.target)
    this.r.render(this.scene, c)
    this.r.setRenderTarget(null)
    this.r.render(this.post, this.pc)
  }
}
function flame(d, x, y, z, t) {
  d.halo(x, y + 0.13, z, 1.48, 0xcf5315)
  for (let i = 0; i < 5; i++) {
    const a = t * 10 + i * 4
    d.lit(
      'gem',
      i === 0 ? 0xfffcd2 : i < 3 ? 0xffc13a : 0xff670a,
      x + Math.sin(a) * 0.067,
      y + 0.12 + i * 0.044,
      z + Math.cos(a) * 0.061,
      0.164 - i * 0.018,
      0.42 + Math.sin(a) * 0.14,
      0.16 - i * 0.02,
      0,
      Math.cos(a) * 0.21,
      Math.sin(a) * 0.26,
    )
  }
  for (let i = 0; i < 8; i++) {
    const f = (t * 0.93 + i * 0.31) % 1
    d.lit(
      'box',
      0xffac32,
      x + Math.sin(i * 2 + t * 6) * f * 0.25,
      y + 0.2 + f,
      z + 0.16 * Math.cos(i + t),
      0.024 * (1 - f),
      0.052 * (1 - f),
      0.024,
    )
  }
}
