import '@fontsource/cinzel/latin-700.css'
import '@fontsource/alegreya/latin-400.css'
import '@fontsource/alegreya/latin-400-italic.css'
import '@fontsource/pixelify-sans/latin-500.css'
import './style.css'
import { Game } from './game.js'
import { Renderer } from './render.js'
import { Sound } from './sound.js'
import { ui, $ } from './ui.js'

const sound = new Sound(),
  g = new Game((name) => sound.play(name)),
  render = new Renderer($('scene'))
let keys = new Set(),
  pad = false,
  axis = { x: 0, z: 0 },
  manual = null,
  buttons = [],
  stick = 0,
  wasFocused = true
function movement() {
  if (manual) return manual
  const k = (a, b) => Number(keys.has(a) || keys.has(b))
  return pad
    ? axis
    : {
        x: k('KeyD', 'ArrowRight') - k('KeyA', 'ArrowLeft'),
        z: k('KeyS', 'ArrowDown') - k('KeyW', 'ArrowUp'),
      }
}
function action(name, args) {
  if (name === 'resume' && g.mode === 'paused') {
    g.set(g.previous)
    return
  }
  if (name === 'move') {
    manual = g.active
      ? { x: Math.max(-1, Math.min(1, args?.x || 0)), z: Math.max(-1, Math.min(1, args?.z || 0)) }
      : null
    return
  }
  if (name === 'stop') {
    manual = null
    return
  }
  if (name === 'mute') {
    g.muted = !g.muted
    return
  }
  g.act(name, args || movement())
  if (!g.active) {
    keys.clear()
    manual = null
  }
}
window.__game = { state: () => g.state(), act: action }
const actions = {
  KeyE: 'interact',
  KeyQ: 'potion',
  KeyF: 'torch',
  Space: 'attack',
  ShiftLeft: 'dodge',
  ShiftRight: 'dodge',
  Escape: 'pause',
}
window.addEventListener('keydown', (e) => {
  const k = e.code
  if (
    e.metaKey ||
    e.ctrlKey ||
    e.altKey ||
    !/^(Key[WASDEQF]|Arrow\w+|Enter|Space|Escape|ShiftLeft|ShiftRight)$/.test(k)
  )
    return
  e.preventDefault()
  if (e.repeat) return
  sound.unlock()
  pad = false
  manual = null
  if (g.active) {
    keys.add(k)
    if (actions[k]) action(actions[k])
  } else if (k === 'Enter') action('confirm')
  else if (k === 'Escape') action('back')
  else if (['KeyS', 'ArrowDown', 'ArrowRight', 'KeyD'].includes(k)) action('next')
  else if (['KeyW', 'ArrowUp', 'ArrowLeft', 'KeyA'].includes(k)) action('prev')
})
window.addEventListener('keyup', (e) => keys.delete(e.code))
function blur() {
  keys.clear()
  manual = null
  g.pause()
  wasFocused = false
  axis = { x: 0, z: 0 }
}
window.addEventListener('blur', blur)
window.addEventListener('focus', () => (wasFocused = true))
document.addEventListener('visibilitychange', () => {
  if (document.hidden) blur()
  else wasFocused = document.hasFocus()
})
$('start').onclick = () => {
  sound.unlock()
  action('start')
}
$('pause').onclick = () => action('pause')
$('sound').onclick = () => {
  const locked = sound.ctx?.state === 'suspended'
  sound.unlock()
  if (locked) g.muted = false
  else action('mute')
}
$('fullscreen').onclick = async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen()
    else await document.documentElement.requestFullscreen()
  } catch {}
}
function poll() {
  const p = Array.from(navigator.getGamepads?.() || []).find(Boolean)
  if (!p || !wasFocused) {
    axis = { x: 0, z: 0 }
    buttons = []
    stick = 0
    if (!p && pad) {
      pad = false
      g.pause()
    }
    return
  }
  const x = p.axes[0] || 0,
    z = p.axes[1] || 0
  axis = Math.hypot(x, z) > 0.23 ? { x, z } : { x: 0, z: 0 }
  const dir = Math.abs(z) > 0.58 ? Math.sign(z) : Math.abs(x) > 0.58 ? Math.sign(x) : 0
  if (axis.x || axis.z) pad = true
  if (dir && dir !== stick) {
    pad = true
    manual = null
    if (!g.active) action(dir > 0 ? 'next' : 'prev')
  }
  stick = dir
  const map = g.active
    ? { 0: 'interact', 1: 'dodge', 2: 'attack', 3: 'torch', 5: 'potion', 9: 'pause' }
    : { 0: 'confirm', 1: 'back', 9: 'pause', 12: 'prev', 13: 'next', 14: 'prev', 15: 'next' }
  p.buttons.forEach((b, i) => {
    if (b.pressed && !buttons[i] && map[i]) {
      pad = true
      manual = null
      sound.unlock()
      action(map[i])
    }
    buttons[i] = b.pressed
  })
}
let last = performance.now()
function frame(now) {
  const dt = Math.min(0.1, Math.max(0, (now - last) / 1000))
  last = now
  if (!g.active) {
    keys.clear()
    manual = null
  }
  poll()
  const steps = Math.ceil(dt * 60)
  for (let i = 0; i < steps; i++) g.tick(dt / steps, movement())
  sound.update(g)
  ui(g, pad, sound)
  render.draw(g, dt)
  requestAnimationFrame(frame)
}
requestAnimationFrame(frame)
