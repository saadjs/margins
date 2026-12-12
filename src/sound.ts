import type { Cue } from './game.ts'
import silence from './silence.mp3'

type AudioSession = { type: string }

const iOS =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (/Mac/.test(navigator.platform) && navigator.maxTouchPoints > 1)

export class Sound {
  muted = false
  private ctx?: AudioContext
  private noise?: GainNode
  private taps = 0
  private scratching = false
  private session?: AudioSession
  private previousType = 'auto'
  private silentTrack?: HTMLAudioElement
  private previewTimer?: number

  // iOS routes ambient Web Audio through the ringer. Claim media playback
  // synchronously during the user's gesture, before creating the audio graph.
  private claimPlayback() {
    if (!iOS || this.session) return
    try {
      const session = (navigator as Navigator & { audioSession?: AudioSession }).audioSession
      if (session) {
        this.previousType = session.type
        session.type = 'playback'
        if (session.type === 'playback') {
          this.session = session
          return
        }
      }
    } catch {
      // Some embedded browsers expose a read-only session.
    }

    // Older WebKit routes Web Audio to media while a media element plays.
    const track = (this.silentTrack ??= new Audio(silence))
    track.loop = true
    if (track.paused) void track.play().catch(() => {})
  }

  release() {
    clearTimeout(this.previewTimer)
    this.silentTrack?.pause()
    if (this.ctx && this.ctx.state !== 'closed') void this.ctx.close().catch(() => {})
    this.ctx = undefined
    this.noise = undefined
    this.scratching = false
    if (this.session) {
      try {
        if (this.session.type === 'playback') this.session.type = this.previousType
      } catch {
        // The browser may already have torn down the session.
      }
      this.session = undefined
    }
  }

  preview() {
    this.unlock()
    this.cue('start')
    this.previewTimer = window.setTimeout(() => this.release(), 500)
  }

  unlock() {
    if (this.muted || !window.AudioContext) return
    clearTimeout(this.previewTimer)
    this.claimPlayback()
    if (!this.ctx || this.ctx.state === 'closed') {
      try {
        this.ctx = new AudioContext()
      } catch {
        this.release()
        return
      }
      const audio = this.ctx
      const length = Math.round(audio.sampleRate * 0.55)
      const buffer = audio.createBuffer(1, length, audio.sampleRate)
      const data = buffer.getChannelData(0)
      for (let i = 0; i < length; i++)
        data[i] = (Math.random() * 2 - 1) * (0.68 + Math.sin(i * 0.002) * 0.32)
      const noise = audio.createBufferSource()
      noise.buffer = buffer
      noise.loop = true
      const filter = audio.createBiquadFilter()
      filter.type = 'bandpass'
      filter.frequency.value = 3400
      this.noise = audio.createGain()
      this.noise.gain.value = 0
      noise.connect(filter).connect(this.noise).connect(audio.destination)
      noise.start()
    }
    if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
      void this.ctx.resume().catch(() => {})
    }
  }
  pencil(draw: boolean) {
    const active = draw && !this.muted
    if (!this.ctx || active === this.scratching) return
    this.scratching = active
    this.noise?.gain.setTargetAtTime(active ? 0.074 : 0, this.ctx.currentTime, 0.021)
  }
  cue(type: Cue | 'start') {
    if (!this.ctx || this.muted) return
    const ctx = this.ctx
    const note = (a: number, b: number, duration: number, offset = 0, vol = 0.08) => {
      const osc = ctx.createOscillator(),
        gain = ctx.createGain()
      const t = ctx.currentTime + offset
      osc.frequency.setValueAtTime(a, t)
      osc.frequency.exponentialRampToValueAtTime(b, t + duration)
      gain.gain.setValueAtTime(0, t)
      gain.gain.linearRampToValueAtTime(vol, t + 0.008)
      gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
      osc.connect(gain).connect(ctx.destination)
      osc.start(t)
      osc.stop(t + duration)
    }
    if (type === 'star') {
      const tone = [659, 784, 988, 1175, 1319][this.taps++ % 5]
      note(tone, tone, 0.39)
      note(tone * 2, tone * 2, 0.19, 0, 0.026)
    } else if (type === 'crash' || type === 'fall') {
      note(350, 58, 0.65, 0, 0.14)
      note(237, 51, 0.51, 0.06)
    } else if (type === 'plane') note(310, 1220, 0.62)
    else if (type === 'perfect') note(1568, 1568, 0.47, 0.13, 0.04)
    else if (type === 'bridge') note(420, 620, 0.12, 0, 0.05)
    else {
      this.taps = 0
      note(392, 392, 0.26)
      note(587, 587, 0.33, 0.08)
    }
  }
}
