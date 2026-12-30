export class DiscoveryAudio {
  constructor() {
    /** @type {AudioContext|null} */
    this.context = null
  }

  play() {
    if (typeof window === 'undefined' || !window.AudioContext) return
    this.context ??= new window.AudioContext()
    const context = this.context
    if (context.state === 'suspended') {
      void context.resume().then(() => this.playNotes(context)).catch((error) => {
        console.error('Could not start place discovery sound.', error)
      })
      return
    }
    this.playNotes(context)
  }

  /** @param {AudioContext} context */
  playNotes(context) {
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
      volume.connect(context.destination)
      oscillator.start(toneStart)
      oscillator.stop(toneStart + 0.4)
    })
  }

  dispose() {
    if (!this.context) return
    const context = this.context
    this.context = null
    void context.close().catch((error) => {
      console.error('Could not close place discovery sound.', error)
    })
  }
}
