// MetalDrums.ts – Heavy metal drum synthesis for Death, Doom, and Black metal

import { AudioEngine } from './AudioEngine'

export class MetalDrums {
    private engine: AudioEngine
    private static sharedNoiseBuffer: AudioBuffer | null = null

    constructor() {
        this.engine = AudioEngine.getInstance()
        this.ensureNoiseBuffer()
    }

    private ensureNoiseBuffer() {
        if (MetalDrums.sharedNoiseBuffer) return
        const { ctx } = this.engine
        const len = ctx.sampleRate * 2
        const buf = ctx.createBuffer(1, len, ctx.sampleRate)
        const d = buf.getChannelData(0)
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
        MetalDrums.sharedNoiseBuffer = buf
    }

    trigger(type: 'kick' | 'snare' | 'hihat' | 'china' | 'ride', subGenre: 'death' | 'doom' | 'heavy' | 'sludge' | 'black', time: number, velocity = 1.0) {
        switch (type) {
            case 'kick': this.playKick(subGenre, time, velocity); break
            case 'snare': this.playSnare(subGenre, time, velocity); break
            case 'hihat': this.playHihat(time, velocity); break
            case 'china': this.playChina(time, velocity); break
            case 'ride': this.playRide(time, velocity); break
        }
    }

    private playKick(subGenre: string, t: number, vel: number) {
        const { ctx } = this.engine
        const channelGain = this.engine.getChannelGain('metal-dr')
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        
        osc.type = 'sine'
        let startFreq = 180
        let endFreq = 30
        let decay = 0.3

        if (subGenre === 'death') {
            startFreq = 220 // More "click"
            decay = 0.15
        } else if (subGenre === 'doom') {
            startFreq = 140
            decay = 0.6 // Sustained boom
        }

        osc.frequency.setValueAtTime(startFreq, t)
        osc.frequency.exponentialRampToValueAtTime(endFreq, t + decay)
        
        gain.gain.setValueAtTime(vel, t)
        gain.gain.exponentialRampToValueAtTime(0.001, t + decay + 0.1)
        
        osc.connect(gain); gain.connect(channelGain)
        osc.start(t); osc.stop(t + decay + 0.2)
    }

    private playSnare(subGenre: string, t: number, vel: number) {
        const { ctx } = this.engine
        const channelGain = this.engine.getChannelGain('metal-dr')
        
        let decay = 0.2
        let noiseFilter = 4000

        if (subGenre === 'doom') {
            decay = 0.8
            noiseFilter = 2500
        }

        // Snap component
        const osc = ctx.createOscillator()
        const oscGain = ctx.createGain()
        osc.type = 'triangle'
        osc.frequency.setValueAtTime(300, t)
        osc.frequency.exponentialRampToValueAtTime(150, t + 0.1)
        oscGain.gain.setValueAtTime(vel * 0.6, t)
        oscGain.gain.exponentialRampToValueAtTime(0.001, t + 0.15)
        osc.connect(oscGain); oscGain.connect(channelGain)
        osc.start(t); osc.stop(t + 0.2)

        // Noise/Buzz
        this.noiseBuffer(t, decay, noiseFilter, vel * 0.8, 'metal-dr')
    }

    private playHihat(t: number, vel: number) {
        this.noiseBuffer(t, 0.05, 12000, vel * 0.4, 'metal-dr')
    }

    private playChina(t: number, vel: number) {
        // Aggressive trashy cymbal
        this.noiseBuffer(t, 0.12, 6000, vel * 0.9, 'metal-dr')
    }

    private playRide(t: number, vel: number) {
        // Pingy ride
        const { ctx } = this.engine
        const osc = ctx.createOscillator()
        const gain = ctx.createGain()
        osc.type = 'sine'
        osc.frequency.setValueAtTime(2500, t)
        gain.gain.setValueAtTime(vel * 0.5, t)
        gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3)
        osc.connect(gain); gain.connect(this.engine.getChannelGain('metal-dr'))
        osc.start(t); osc.stop(t + 0.4)
    }

    private noiseBuffer(t: number, dur: number, freq: number, vel: number, channel: string) {
        const { ctx } = this.engine
        const src = ctx.createBufferSource()
        src.buffer = MetalDrums.sharedNoiseBuffer
        const filter = ctx.createBiquadFilter()
        filter.type = 'highpass'
        filter.frequency.value = freq
        const gain = ctx.createGain()
        gain.gain.setValueAtTime(vel, t)
        gain.gain.exponentialRampToValueAtTime(0.001, t + dur)
        
        src.connect(filter); filter.connect(gain); gain.connect(this.engine.getChannelGain(channel))
        src.start(t); src.stop(t + dur + 0.01)
    }
}
