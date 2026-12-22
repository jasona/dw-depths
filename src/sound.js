const fx = {
  swing: [280, 45, 0.19, 0.085],
  foot: [89, 35, 0.09, 0.08],
  hit: [166, 36, 0.17, 0.19],
  hurt: [116, 41, 0.31, 0.17],
  unlock: [593, 224, 0.23, 0.08],
  coin: [980, 1470, 0.14, 0.06],
  potion: [288, 856, 0.38, 0.09],
  cry: [700, 89, 0.25, 0.064],
  stairs: [200, 66, 0.75, 0.1],
}
export class Sound {
  unlock() {
    try {
      if (!this.ctx) {
        const a = (this.ctx = new AudioContext())
        this.out = a.createGain()
        this.out.gain.value = 0.45
        this.out.connect(a.destination)
        const buffer = (this.buffer = a.createBuffer(1, a.sampleRate * 5, a.sampleRate))
        const samples = buffer.getChannelData(0)
        for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
        for (const hz of [49, 49.4, 73.42]) {
          const o = a.createOscillator(),
            gain = a.createGain()
          o.frequency.value = hz
          gain.gain.value = 0.046
          o.connect(gain).connect(this.out)
          o.start()
        }
        this.bay = this.noise(340, 0.12)
        this.fire = this.noise(2850, 0.009)
      }
      if (this.ctx.state !== 'running') this.ctx.resume().catch(() => {})
    } catch {}
  }
  noise(freq, volume) {
    const a = this.ctx,
      n = a.createBufferSource(),
      filter = a.createBiquadFilter(),
      gain = a.createGain()
    n.buffer = this.buffer
    n.loop = true
    filter.frequency.value = freq
    n.connect(filter).connect(gain).connect(this.out)
    gain.gain.value = volume
    n.start()
    return gain.gain
  }
  update(g) {
    const a = this.ctx
    if (!a) return
    const t = a.currentTime
    this.out.gain.setTargetAtTime(g.muted ? 0 : g.active ? 0.52 : 0.19, t, 0.055)
    this.bay.setTargetAtTime([1, 6].includes(g.depth) ? 0.096 + 0.054 * Math.sin(t * 1.3) : 0, t, 0.24)
    this.fire.setTargetAtTime(Math.random() < 0.055 ? 0.045 : 0.006, t, 0.009)
  }
  play(name) {
    const a = this.ctx
    if (!a || !fx[name]) return
    const [start, end, len, amp] = fx[name],
      t = a.currentTime
    const osc = a.createOscillator(),
      gain = a.createGain()
    osc.type = ['hit', 'foot', 'hurt', 'stairs'].includes(name) ? 'triangle' : 'sine'
    osc.frequency.setValueAtTime(start, t)
    osc.frequency.exponentialRampToValueAtTime(end, t + len)
    gain.gain.setValueAtTime(amp, t)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + len)
    osc.connect(gain).connect(this.out)
    osc.start()
    osc.stop(t + len)
    if (['swing', 'hit', 'foot', 'hurt', 'unlock'].includes(name)) {
      const n = a.createBufferSource(),
        f = a.createBiquadFilter()
      f.frequency.value = name === 'foot' ? 420 : 3100
      n.buffer = this.buffer
      n.connect(f).connect(gain)
      n.start(t, Math.random())
      n.stop(t + len)
    }
  }
}
