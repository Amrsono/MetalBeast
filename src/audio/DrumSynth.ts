// DrumSynth.ts – Synthesized drum sounds via Web Audio API

import { AudioEngine } from './AudioEngine'

export type DrumType = 'kick' | 'snare' | 'hihat' | 'clap' | 'tom'

export class DrumSynth {
    private engine: AudioEngine

    constructor() {
        this.engine = AudioEngine.getInstance()
    }

    trigger(type: DrumType, time: number, velocity = 1.0) {
        switch (type) {
            case 'kick': this.playKick(time, velocity); break
            case 'snare': this.playSnare(time, velocity); break
            case 'hihat': this.playHihat(time, velocity); break
            case 'clap': this.playClap(time, velocity); break
            case 'tom': this.playTom(time, velocity); break
        }
    }

    private playKick(t: number, vel: number) {
        const { ctx } = this.engine
        const channelGain = this.engine.getChannelGain('kick')
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(160, t)
        osc.frequency.exponentialRampToValueAtTime(40, t + 0.4)
        gain.gain.setValueAtTime(vel, t)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.5)
        osc.connect(gain); gain.connect(channelGain)
        osc.start(t); osc.stop(t + 0.55)
    }

    private playSnare(t: number, vel: number) {
        const { ctx } = this.engine
        const channelGain = this.engine.getChannelGain('snare')
        // Tone component
        const osc = ctx.createOscillator()
        const oscGain = ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(200, t)
        osc.frequency.exponentialRampToValueAtTime(100, t + 0.15)
        oscGain.gain.setValueAtTime(vel * 0.7, t)
        oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.2)
        osc.connect(oscGain); oscGain.connect(channelGain)
        osc.start(t); osc.stop(t + 0.25)
        // Noise component
        this.noiseBuffer(t, 0.2, 3500, 8000, vel * 0.9, 'snare')
    }

    private playHihat(t: number, vel: number) {
        this.noiseBuffer(t, 0.06, 8000, 20000, vel * 0.6, 'hihat')
    }

    private playClap(t: number, vel: number) {
        for (let i = 0; i < 3; i++) {
            this.noiseBuffer(t + i * 0.012, 0.04, 1000, 6000, vel * (0.8 - i * 0.15), 'perc')
        }
    }

    private playTom(t: number, vel: number) {
        const { ctx } = this.engine
        const channelGain = this.engine.getChannelGain('perc')
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(100, t)
        osc.frequency.exponentialRampToValueAtTime(55, t + 0.3)
        gain.gain.setValueAtTime(vel * 0.8, t)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35)
        osc.connect(gain); gain.connect(channelGain)
        osc.start(t); osc.stop(t + 0.4)
    }

    private noiseBuffer(t: number, dur: number, lo: number, hi: number, vel: number, channel = 'perc') {
        const { ctx } = this.engine
        const channelGain = this.engine.getChannelGain(channel)
        const bufLen = Math.ceil(ctx.sampleRate * dur)
        const buf = ctx.createBuffer(1, bufLen, ctx.sampleRate)
        const data = buf.getChannelData(0)
        for (let i = 0; i < bufLen; i++) data[i] = Math.random() * 2 - 1
        const src = ctx.createBufferSource()
        src.buffer = buf
        const filter = ctx.createBiquadFilter()
        filter.type = 'bandpass'
        filter.frequency.value = (lo + hi) / 2
        filter.Q.value = 0.5
        const gain = ctx.createGain()
        gain.gain.setValueAtTime(vel, t)
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur)
        src.connect(filter); filter.connect(gain); gain.connect(channelGain)
        src.start(t); src.stop(t + dur + 0.01)
    }
}
