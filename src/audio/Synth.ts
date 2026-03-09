// Synth.ts – Dual-oscillator subtractive synthesizer

import { AudioEngine } from './AudioEngine'

export interface SynthParams {
    osc1Type: OscillatorType
    osc2Type: OscillatorType
    osc1Gain: number
    osc2Gain: number
    detune: number
    filterFreq: number
    filterQ: number
    attack: number
    decay: number
    sustain: number
    release: number
    reverbSend: number
    delaySend: number
    channelId?: string
}

export const defaultSynthParams: SynthParams = {
    osc1Type: 'sawtooth',
    osc2Type: 'square',
    osc1Gain: 0.7,
    osc2Gain: 0.4,
    detune: 7,
    filterFreq: 2000,
    filterQ: 3,
    attack: 0.01,
    decay: 0.15,
    sustain: 0.6,
    release: 0.4,
    reverbSend: 0.2,
    delaySend: 0.1,
    channelId: 'lead',
}

export class Synth {
    private engine: AudioEngine
    private activeNotes = new Map<number, { osc1: OscillatorNode; osc2: OscillatorNode; gain: GainNode }>()
    public params: SynthParams

    constructor(params?: Partial<SynthParams>) {
        this.engine = AudioEngine.getInstance()
        this.params = { ...defaultSynthParams, ...params }
    }

    noteOn(midi: number, velocity = 0.8) {
        if (this.activeNotes.has(midi)) this.noteOff(midi)
        const { ctx, masterGain } = this.engine
        const freq = 440 * Math.pow(2, (midi - 69) / 12)
        const now = ctx.currentTime
        const p = this.params

        const osc1 = ctx.createOscillator()
        const osc2 = ctx.createOscillator()
        const osc1Gain = ctx.createGain()
        const osc2Gain = ctx.createGain()
        const filter = ctx.createBiquadFilter()
        const envGain = ctx.createGain()

        osc1.type = p.osc1Type
        osc2.type = p.osc2Type
        osc1.frequency.value = freq
        osc2.frequency.value = freq
        osc2.detune.value = p.detune
        osc1Gain.gain.value = p.osc1Gain
        osc2Gain.gain.value = p.osc2Gain
        filter.type = 'lowpass'
        filter.frequency.value = p.filterFreq
        filter.Q.value = p.filterQ

        // ADSR envelope
        envGain.gain.setValueAtTime(0, now)
        envGain.gain.linearRampToValueAtTime(velocity, now + p.attack)
        envGain.gain.linearRampToValueAtTime(velocity * p.sustain, now + p.attack + p.decay)

        const channelGain = this.engine.getChannelGain(this.params.channelId || 'lead')

        osc1.connect(osc1Gain)
        osc2.connect(osc2Gain)
        osc1Gain.connect(filter)
        osc2Gain.connect(filter)
        filter.connect(envGain)
        envGain.connect(channelGain)

        osc1.start(now)
        osc2.start(now)

        this.activeNotes.set(midi, { osc1, osc2, gain: envGain })
    }

    noteOff(midi: number) {
        const note = this.activeNotes.get(midi)
        if (!note) return
        const { ctx } = this.engine
        const now = ctx.currentTime
        const p = this.params
        note.gain.gain.cancelScheduledValues(now)
        note.gain.gain.setValueAtTime(note.gain.gain.value, now)
        note.gain.gain.linearRampToValueAtTime(0, now + p.release)
        note.osc1.stop(now + p.release + 0.05)
        note.osc2.stop(now + p.release + 0.05)
        this.activeNotes.delete(midi)
    }

    noteOnOff(midi: number, velocity = 0.8, duration = 0.3) {
        this.noteOn(midi, velocity)
        setTimeout(() => this.noteOff(midi), duration * 1000)
    }

    updateParams(p: Partial<SynthParams>) {
        this.params = { ...this.params, ...p }
    }

    allNotesOff() {
        this.activeNotes.forEach((_, midi) => this.noteOff(midi))
    }
}
