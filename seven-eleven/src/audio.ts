// Everything is synthesised: refrigeration hum, a distant street, footsteps
// and the two-note chime that answers the door. Sound starts on first input.
export class Soundscape {
  private ctx?: AudioContext
  private master?: GainNode
  private shop?: GainNode
  private street?: GainNode
  private noise?: AudioBuffer
  private muted = false

  start() {
    if (this.ctx) { if (this.ctx.state === 'suspended') void this.ctx.resume(); return }
    const ctx = this.ctx = new AudioContext()
    this.master = ctx.createGain()
    this.master.gain.value = this.muted ? 0 : .3
    this.master.connect(ctx.destination)
    const noise = this.noise = ctx.createBuffer(1,ctx.sampleRate*3,ctx.sampleRate)
    const data = noise.getChannelData(0)
    let seed = 12345
    for (let i = 0; i < data.length; i++) data[i] = ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/2147483648)-1
    const bed = (frequency: number, q: number, type: BiquadFilterType) => {
      const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain()
      source.buffer = noise
      source.loop = true
      filter.type = type
      filter.frequency.value = frequency
      filter.Q.value = q
      gain.gain.value = 0
      source.connect(filter).connect(gain).connect(this.master!)
      source.start()
      return gain
    }
    this.shop = bed(118,5,'bandpass')
    this.street = bed(420,.4,'lowpass')
    const mains = ctx.createOscillator(), level = ctx.createGain()
    mains.frequency.value = 100
    level.gain.value = .012
    mains.connect(level).connect(this.shop)
    mains.start()
  }
  toggle() {
    this.muted = !this.muted
    this.master?.gain.setTargetAtTime(this.muted ? 0 : .3,this.ctx!.currentTime,.05)
  }
  // 0 on the street, 1 between the shelves.
  place(inside: number) {
    if (!this.ctx) return
    this.shop!.gain.setTargetAtTime(.05+.5*inside,this.ctx.currentTime,.2)
    this.street!.gain.setTargetAtTime(.2*(1-.8*inside),this.ctx.currentTime,.2)
  }
  chime() {
    const ctx = this.ctx
    if (!ctx) return
    ;[[659.3,0],[523.3,.42]].forEach(([hz,at]) => {
      for (const [mult,amp] of [[1,.5],[2,.16],[3,.05]]) {
        const tone = ctx.createOscillator(), gain = ctx.createGain(), t = ctx.currentTime+at
        tone.frequency.value = hz*mult
        gain.gain.setValueAtTime(0,t)
        gain.gain.linearRampToValueAtTime(amp,t+.012)
        gain.gain.exponentialRampToValueAtTime(.0005,t+1.3)
        tone.connect(gain).connect(this.master!)
        tone.start(t)
        tone.stop(t+1.4)
      }
    })
  }
  step(speed: number, inside: boolean, side: number) {
    const ctx = this.ctx
    if (!ctx || !this.noise) return
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain(), pan = ctx.createStereoPanner()
    source.buffer = this.noise
    filter.type = 'bandpass'
    filter.frequency.value = (inside ? 1500 : 520)*(.85+.3*Math.random())
    filter.Q.value = inside ? 2.2 : .8
    pan.pan.value = side*.25
    const t = ctx.currentTime, loud = (inside ? .16 : .3)*Math.min(1.5,.5+speed*.3)
    gain.gain.setValueAtTime(0,t)
    gain.gain.linearRampToValueAtTime(loud,t+.006)
    gain.gain.exponentialRampToValueAtTime(.0008,t+(inside ? .09 : .2))
    source.connect(filter).connect(gain).connect(pan).connect(this.master!)
    source.start(t,Math.random()*2,.25)
  }
}
