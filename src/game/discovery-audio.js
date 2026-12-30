export class DiscoveryAudio {
  constructor() {
    /** @type {AudioContext|null} */
    this.context = null
    /** @type {GainNode|null} */
    this.masterGain = null
    /** @type {AudioBufferSourceNode|null} */
    this.musicSource = null
    this.enabled = true
  }

  getContext() {
    if (typeof window === 'undefined' || !window.AudioContext) return null
    this.context ??= new window.AudioContext()
    if (!this.masterGain) {
      this.masterGain = this.context.createGain()
      this.masterGain.gain.value = this.enabled ? 0.55 : 0
      this.masterGain.connect(this.context.destination)
    }
    return this.context
  }

  startMusic() {
    const context = this.getContext()
    if (!context || !this.masterGain || this.musicSource) return
    const notes = [261.63, 329.63, 392, 329.63, 293.66, 349.23, 440, 349.23]
    const noteDuration = 0.75
    const sampleRate = context.sampleRate
    const buffer = context.createBuffer(1, Math.floor(sampleRate * notes.length * noteDuration), sampleRate)
    const samples = buffer.getChannelData(0)
    for (let index = 0; index < samples.length; index += 1) {
      const time = index / sampleRate
      const localTime = time % noteDuration
      const frequency = notes[Math.floor(time / noteDuration) % notes.length]
      const fade = Math.min(1, localTime / 0.08, (noteDuration - localTime) / 0.08)
      samples[index] = fade * 0.12 * (
        Math.sin(2 * Math.PI * frequency * time)
        + 0.16 * Math.sin(4 * Math.PI * frequency * time)
      )
    }
    const musicGain = context.createGain()
    musicGain.gain.value = 0.42
    musicGain.connect(this.masterGain)
    const source = context.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.connect(musicGain)
    source.start()
    this.musicSource = source
    void this.resume()
  }

  /** @param {boolean} enabled */
  setEnabled(enabled) {
    this.enabled = enabled
    if (!this.masterGain || !this.context) return
    this.masterGain.gain.setTargetAtTime(enabled ? 0.55 : 0, this.context.currentTime, 0.04)
  }

  /** @returns {Promise<void>} */
  resume() {
    const context = this.context
    if (!context || context.state !== 'suspended') return Promise.resolve()
    return context.resume().catch((error) => {
      console.error('Could not resume game audio.', error)
    })
  }

  play() {
    if (!this.enabled) return
    const context = this.getContext()
    if (!context || !this.masterGain) return
    if (context.state === 'suspended') {
      void this.resume().then(() => {
        if (this.enabled && this.context === context) this.playNotes(context)
      })
      return
    }
    this.playNotes(context)
  }

  /** @param {AudioContext} context */
  playNotes(context) {
    const masterGain = this.masterGain
    if (!masterGain) return
    const start = context.currentTime
    ;[523.25, 659.25, 783.99].forEach((frequency, index) => {
      const toneStart = start + index * 0.12
      const oscillator = context.createOscillator()
      const volume = context.createGain()
      oscillator.type = 'sine'
      oscillator.frequency.setValueAtTime(frequency, toneStart)
      volume.gain.setValueAtTime(0.0001, toneStart)
      volume.gain.exponentialRampToValueAtTime(0.035, toneStart + 0.025)
      volume.gain.exponentialRampToValueAtTime(0.0001, toneStart + 0.38)
      oscillator.connect(volume)
      volume.connect(masterGain)
      oscillator.start(toneStart)
      oscillator.stop(toneStart + 0.4)
    })
  }

  dispose() {
    if (!this.context) return
    const context = this.context
    this.musicSource?.stop()
    this.musicSource = null
    this.masterGain = null
    this.context = null
    void context.close().catch((error) => {
      console.error('Could not close game audio.', error)
    })
  }
}
