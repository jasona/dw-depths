import { chapters, records, tags, yaw } from './world.js'
import { names } from './game.js'
export const $ = (id) => document.getElementById(id)
const buttons = ['Move', 'Sword', 'Dodge', 'Torch', 'Potion', 'Interact']
const controls = (pad) =>
  buttons
    .map(
      (s, i) =>
        '<span><kbd>' +
        (pad ? ['LS', 'X', 'B', 'Y', 'RB', 'A'] : ['WASD', 'Space', 'Shift', 'F', 'Q', 'E'])[i] +
        '</kbd> ' +
        s +
        '</span>',
    )
    .join('')
let last = '',
  mapTime = 0
const title = {
  paused: 'Expedition paused',
  dead: 'Fallen in the depths',
  shrine: 'Wayside shrine',
  decision: 'The sixth place',
  tag: 'Brass restraints',
}
function info(g, pad) {
  if (g.page === 'Controls')
    return (
      controls(pad).replaceAll('</span>', '</span><br>') +
      (pad
        ? 'Menu to pause. A to confirm. B to go back.'
        : 'Arrow keys also move. Escape to pause or go back. Enter to confirm.') +
      '<p>Time three sword presses for a finishing blow. Roll through danger. Drive rats and slimes back with a torch sweep.</p><p>Map markers · Gold squares are objectives, blue is the gate, grey is treasure. The white arrow shows your facing.</p>'
    )
  if (g.page === 'Journal')
    return (
      '<b>Quest Hall · The old crossroads</b><p>Nearly eighteen centuries after the first Dark Wind, the Immortals’ city still promises shelter to all. A clerk is turning strangers away. The courier remembers delivering two different charters.</p>' +
      g.evidence.map((s, i) => '<p><b>' + s + '</b> · ' + chapters[i][3] + '</p>').join('') +
      (g.aligned
        ? '<p>◆ Original · All who enter shall find shelter.<br>◆ Copy · All who enter shall find shelter <b>except those without a city seal.</b></p>'
        : '')
    )
  if (g.mode === 'paused')
    return g.objective() + '<p>Depth ' + g.depth + ' · ' + g.slain + ' slain · ' + g.rescued + ' rescued</p>'
  if (g.mode === 'shrine')
    return (
      'Mitran attendants tend the watchfire.<br><b>' +
      g.gold +
      ' gold</b> · ' +
      g.hero.max +
      ' max health · ' +
      (g.upgrades[1] + 2) +
      ' sword damage · Torch +' +
      g.upgrades[2]
    )
  if (g.mode === 'tag')
    return 'Who wore tag <b>' + tags[g.tag.index] + '</b>?<br>Match the number to the ledger in your journal.'
  if (g.mode === 'decision')
    return (
      'A figure waits at the unnamed place. The basin holds no answer about the Wind. The Ritekeeper’s instructions lie at your feet. The witnesses’ accounts are safe.<p>' +
      records[g.selection][1] +
      '</p>'
    )
  return (
    'Depth ' +
    g.depth +
    ' · ' +
    g.slain +
    ' slain · ' +
    g.rescued +
    ' rescued' +
    (g.decision ? '<p>' + records.find((r) => r[0] === g.decision)[1] + '</p>' : '')
  )
}
export function ui(g, pad, audio) {
  const t = g.mode === 'title'
  $('intro').hidden = $('veil').hidden = !t
  $('hud').hidden = !g.active
  $('panel').hidden = t || g.active
  $('pause').hidden = !g.active
  $('sound').classList.toggle('muted', !!g.muted || audio.ctx?.state === 'suspended')
  const state = JSON.stringify([
    g.mode,
    g.page,
    g.selection,
    g.muted,
    g.gold,
    g.potions,
    g.slain,
    g.hero.hp,
    g.key,
    g.messageTime > 0,
    g.message,
    g.objective(),
    g.aligned,
    pad,
    g.ending,
    g.target?.kind,
    g.label(g.target),
  ])
  if (last !== state) {
    last = state
    if (t) {
      $('guide').innerHTML = controls(pad)
      $('start').querySelector('kbd').textContent = pad ? 'A' : 'Enter'
    } else if (g.active) {
      $('hearts').innerHTML = Array.from(
        { length: g.hero.max / 2 },
        (_, i) =>
          '<i class="heart" style="--life:' +
          Math.max(0, Math.min(100, (g.hero.hp - i * 2) * 50)) +
          '%"></i>',
      ).join('')
      $('wallet').innerHTML =
        '<span title="Potions"><svg viewBox="0 0 24 24"><path d="M8 3h8m-6 0v6a7 7 0 1 0 4 0V3"/><path fill="#df4145" stroke="none" d="M6 14h12a6 6 0 0 1-12 0"/></svg>' +
        g.potions +
        '</span><span title="Gold"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8" fill="#b77621"/><path d="M12 8v8"/></svg>' +
        g.gold +
        '</span><span title="Monsters slain"><svg viewBox="0 0 24 24"><path d="M7 20v-4a8 8 0 1 1 10 0v4zM10 18v2m4-2v2"/><path stroke-width="3" d="M9 11h.1m5.8 0h.1"/></svg>' +
        g.slain +
        '</span>' +
        (g.key
          ? '<span><svg viewBox="0 0 24 24"><circle cx="16" cy="8" r="5"/><path d="m13 12-9 9m3-3 3 3m-1-6 3 3"/></svg>Key</span>'
          : '')
      $('location').firstChild.textContent = g.home
        ? 'Darkwind City · Shelter'
        : 'Depth ' + g.depth + '   ·   ' + g.chapter[0]
      $('location').lastChild.textContent = g.objective()
      const o = g.target
      $('prompt').hidden = !o
      if (o)
        $('prompt').innerHTML =
          '<kbd>' +
          (o.kind === 'device' && o.revealed ? (pad ? 'X' : 'Space') : pad ? 'A' : 'E') +
          '</kbd> ' +
          g.label(o)
      $('note').textContent =
        g.messageTime > 0 && g.message !== g.objective()
          ? g.message
          : g.home && g.openShelter
            ? records.find((r) => r[0] === g.decision)[1]
            : ''
    } else {
      document.querySelector('h2').textContent =
        g.page || title[g.mode] || (g.ending ? 'Sanctuary restored' : 'Expedition complete')
      document.querySelector('article').innerHTML = info(g, pad)
      const nav = document.querySelector('nav')
      nav.replaceChildren()
      g.options().forEach((label, i) => {
        const el = document.createElement('button')
        el.textContent = label
        el.className = i === g.selection ? 'selected' : ''
        el.onclick = () => {
          audio.unlock()
          g.choose(i)
        }
        nav.append(el)
      })
      document.querySelector('small').textContent =
        g.mode === 'shrine' && g.messageTime > 0
          ? g.message
          : pad
            ? 'Stick · Select     A · Confirm'
            : '↑ ↓   Select      Enter   Confirm'
    }
  }
  if (!g.active) return
  const boss = g.boss
  $('boss').hidden = !boss?.awake
  if (boss?.awake)
    $('boss').innerHTML = names[boss.kind] + '<div style="--life:' + (boss.hp / boss.max) * 100 + '%"></div>'
  if (performance.now() > mapTime) {
    mapTime = performance.now() + 85
    map(g)
  }
}
function map(g) {
  const c = document.querySelector('#map canvas').getContext('2d'),
    rooms = g.world.rooms
  c.setTransform(1, 0, 0, 1, 0, 0)
  c.clearRect(0, 0, 226, 160)
  const projected = rooms.map(({ x, z }) => [
    x * Math.cos(yaw) - z * Math.sin(yaw),
    x * Math.sin(yaw) + z * Math.cos(yaw),
  ])
  const bounds = [0, 1].map((i) => {
    const axis = projected.map((p) => p[i])
    return [Math.min(...axis), Math.max(...axis)]
  })
  const [[left, right], [top, bottom]] = bounds
  const scale = Math.min(218 / (right - left + 16), 154 / (bottom - top + 16))
  c.translate(113, 80)
  c.scale(scale, scale)
  c.translate(-(left + right) / 2, -(top + bottom) / 2)
  c.rotate(yaw)
  c.fillStyle = '#757270'
  for (const o of g.world.tiles.values()) c.fillRect(o.x - 0.5, o.z - 0.5, 1.15, 1.15)
  for (const o of g.world.items)
    if (!o.used) {
      c.fillStyle = ['stairs', 'door', 'shelter'].includes(o.kind)
        ? '#64ceff'
        : o.kind === 'chest'
          ? '#aaa'
          : '#ffd340'
      c.fillRect(o.x - 0.92, o.z - 0.92, 1.84, 1.84)
    }
  c.translate(g.hero.x, g.hero.z)
  c.rotate(-g.hero.face)
  c.fillStyle = 'white'
  c.beginPath()
  c.moveTo(0, 1.8)
  c.lineTo(-1.17, -1)
  c.lineTo(1.17, -1)
  c.fill()
}
