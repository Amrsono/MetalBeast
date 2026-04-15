// MetalSynth.ts – High-gain distorted guitar and cathedral bell synthesis

import { AudioEngine } from './AudioEngine'

export type MetalHeatProfile = 'sludge' | 'death' | 'doom' | 'black'

export class MetalSynth {
    private engine: AudioEngine
    private activeNotes = new Map<number, { nodes: AudioNode[]; gain: GainNode }>()
    private static curveCache = new Map<number, Float32Array>()

    constructor() {
        this.engine = AudioEngine.getInstance()
    }

    // Distorted guitar note
    guitarOn(midi: number, profile: MetalHeatProfile, heat = 0.8, velocity = 0.8, options?: { hunting?: boolean, shred?: boolean, sustain?: boolean }) {
        if (this.activeNotes.has(midi)) this.guitarOff(midi)
        
        const { ctx } = this.engine
        const now = ctx.currentTime
        const freq = 440 * Math.pow(2, (midi - 69) / 12)
        
        const nodes: AudioNode[] = []
        
        // --- MULTI-VOICE OSCILLATION ---
        // For 'Hunting' we add more voices and sub-octave
        const createVoice = (f: number, type: OscillatorType, detune: number, gainVal: number) => {
            const osc = ctx.createOscillator()
            const g = ctx.createGain()
            osc.type = type
            osc.frequency.setValueAtTime(f, now)
            osc.detune.setValueAtTime(detune, now)
            g.gain.setValueAtTime(gainVal, now)
            osc.connect(g)
            osc.start(now)
            nodes.push(osc)
            return g
        }

        const masterOscGain = ctx.createGain()
        
        // Base Voices
        createVoice(freq, 'sawtooth', 0, 0.6).connect(masterOscGain)
        createVoice(freq, 'square', 12, 0.3).connect(masterOscGain)
        
        if (options?.hunting) {
            // Massive Doom layers
            createVoice(freq, 'sawtooth', -15, 0.3).connect(masterOscGain)
            createVoice(freq, 'sawtooth', 15, 0.3).connect(masterOscGain)
            createVoice(freq / 2, 'sine', 0, 0.5).connect(masterOscGain) // Sub-octave
        }

        if (options?.shred) {
            // Cutting solo layers
            createVoice(freq * 2, 'sawtooth', 5, 0.2).connect(masterOscGain)
        }

        if (profile === 'doom' || profile === 'sludge') {
            // SUB-HARMONIC RUMBLE: The secret to heavy doom
            createVoice(freq / 2, 'sine', 0, 0.6).connect(masterOscGain)
            createVoice(freq / 4, 'sine', 0, 0.3).connect(masterOscGain) // Deep sub
        }

        // --- FX CHAIN ---
        const distortion = ctx.createWaveShaper()
        const distortionAmount = Math.floor(heat * (options?.shred ? 250 : 180))
        distortion.curve = this.getDistortionCurve(distortionAmount) as any
        distortion.oversample = '4x'

        const cabFilter = ctx.createBiquadFilter()
        cabFilter.type = 'lowpass'
        
        let attack = 0.005, decay = 0.2, sustain = 0.7, release = 0.3, filterFreq = 3000

        switch (profile) {
            case 'sludge': filterFreq = 1800; attack = 0.04; sustain = 0.9; break
            case 'death': filterFreq = 4500; attack = 0.002; sustain = 0.5; break
            case 'doom': filterFreq = 1000; attack = 0.12; sustain = 1.0; release = 1.2; break // Heavy doom
            case 'black': filterFreq = 7000; attack = 0.001; sustain = 0.4; break
        }

        if (options?.hunting) {
            attack *= 2.5; filterFreq *= 0.6; sustain = 1.0; release *= 2.5
            // Extra presence in the low-mids for "Gilded Kings" feel
            cabFilter.Q.value = 2.0 
        }

        cabFilter.frequency.setValueAtTime(filterFreq, now)

        const envGain = ctx.createGain()
        envGain.gain.setValueAtTime(0, now)
        envGain.gain.linearRampToValueAtTime(velocity, now + attack)
        
        const sustainLevel = velocity * sustain
        const sustainTime = options?.sustain ? 8.0 : attack + decay // If sustain is on, we keep it high for longer
        
        envGain.gain.linearRampToValueAtTime(sustainLevel, now + sustainTime)

        // Chorus / Doubler (Simple version using detuned delay)
        const chorus = ctx.createDelay()
        chorus.delayTime.value = 0.02 // 20ms
        const chorusGain = ctx.createGain()
        chorusGain.gain.value = options?.hunting ? 0.5 : 0.2

        const channelGain = this.engine.getChannelGain('metal-gt')

        // Routing
        masterOscGain.connect(distortion)
        distortion.connect(cabFilter)
        cabFilter.connect(envGain)
        
        // Doubling path
        envGain.connect(chorus)
        chorus.connect(chorusGain)
        chorusGain.connect(channelGain)
        
        // Direct path
        envGain.connect(channelGain)

        this.activeNotes.set(midi, { nodes: [...nodes, distortion, cabFilter, chorus, chorusGain], gain: envGain })
    }

    guitarOff(midi: number) {
        const note = this.activeNotes.get(midi)
        if (!note) return
        const now = this.engine.ctx.currentTime
        note.gain.gain.cancelScheduledValues(now)
        note.gain.gain.setTargetAtTime(0, now, 0.1) // Smoother release for heavy guitars
        
        note.nodes.forEach(n => {
            if (n instanceof OscillatorNode) {
                try { n.stop(now + 0.1) } catch(e) {}
            }
        })
        this.activeNotes.delete(midi)
    }

    allNotesOff() {
        this.activeNotes.forEach((_, midi) => this.guitarOff(midi))
    }

    // Cathedral Bell using FM Synthesis
    bellOn(midi: number, velocity = 0.7, variety: 'heavy' | 'ethereal' | 'distant' = 'heavy') {
        const { ctx } = this.engine
        const now = ctx.currentTime
        const freq = 440 * Math.pow(2, (midi - 69) / 12)

        const carrier = ctx.createOscillator()
        const modulator = ctx.createOscillator()
        const modGain = ctx.createGain()
        const env = ctx.createGain()

        carrier.type = variety === 'ethereal' ? 'sine' : 'sine'
        modulator.type = 'sine'

        // Harmonic ratio for bells
        let ratio = 2.5
        let index = freq * 1.5
        let decay = 4.0

        if (variety === 'heavy') { ratio = 1.51; index = freq * 2.0; decay = 5.0 }
        if (variety === 'distant') { ratio = 3.5; index = freq * 0.8; decay = 8.0 }
        if (variety === 'ethereal') { ratio = 4.0; index = freq * 1.2; decay = 3.0 }

        carrier.frequency.setValueAtTime(freq, now)
        modulator.frequency.setValueAtTime(freq * ratio, now)
        modGain.gain.setValueAtTime(index, now)

        env.gain.setValueAtTime(0, now)
        env.gain.linearRampToValueAtTime(velocity, now + 0.01)
        env.gain.exponentialRampToValueAtTime(0.001, now + decay)

        const channelGain = this.engine.getChannelGain('metal-ambient')

        modulator.connect(modGain)
        modGain.connect(carrier.frequency)
        carrier.connect(env)
        env.connect(channelGain)

        carrier.start(now)
        modulator.start(now)
        carrier.stop(now + decay + 0.1)
        modulator.stop(now + decay + 0.1)
    }

    // --- NEW INSTRUMENT MODELS ---

    // Clangy Metal Bass
    bassOn(midi: number, heat = 0.5, velocity = 0.8) {
        if (this.activeNotes.has(midi)) this.guitarOff(midi) // Reuse gate logic
        const { ctx } = this.engine; const now = ctx.currentTime
        const freq = 440 * Math.pow(2, (midi - 69) / 12)
        
        const osc = ctx.createOscillator(); osc.type = 'sawtooth'
        const sub = ctx.createOscillator(); sub.type = 'sine'
        const filter = ctx.createBiquadFilter(); filter.type = 'lowpass'
        const env = ctx.createGain()
        
        osc.frequency.setValueAtTime(freq, now)
        sub.frequency.setValueAtTime(freq / 2, now)
        filter.frequency.setValueAtTime(800 + (heat * 2000), now)
        filter.Q.value = 5 // Resonant "clank"
        
        env.gain.setValueAtTime(0, now)
        env.gain.linearRampToValueAtTime(velocity, now + 0.02)
        env.gain.exponentialRampToValueAtTime(0.001, now + 1.5)

        const dist = ctx.createWaveShaper()
        dist.curve = this.getDistortionCurve(heat * 100) as any

        osc.connect(filter); sub.connect(filter); filter.connect(dist); dist.connect(env)
        env.connect(this.engine.getChannelGain('metal-bs'))
        
        osc.start(now); sub.start(now)
        this.activeNotes.set(midi, { nodes: [osc, sub, filter, dist], gain: env })
    }

    // Breath-heavy Metal Flute
    fluteOn(midi: number, velocity = 0.6) {
        const { ctx } = this.engine; const now = ctx.currentTime
        const freq = 440 * Math.pow(2, (midi - 69) / 12)
        
        const osc = ctx.createOscillator(); osc.type = 'sine'
        const noise = ctx.createBufferSource(); noise.buffer = this.getNoiseBuffer()
        const noiseFilter = ctx.createBiquadFilter(); noiseFilter.type = 'bandpass'
        const noiseGain = ctx.createGain()
        const env = ctx.createGain()

        osc.frequency.setValueAtTime(freq, now)
        noiseFilter.frequency.setValueAtTime(freq * 2, now) // Breath focused above fundamental
        noiseFilter.Q.value = 1
        noiseGain.gain.setValueAtTime(0.2, now)

        env.gain.setValueAtTime(0, now)
        env.gain.linearRampToValueAtTime(velocity, now + 0.1) // Breath buildup
        env.gain.exponentialRampToValueAtTime(0.001, now + 1.2)

        noise.connect(noiseFilter); noiseFilter.connect(noiseGain); noiseGain.connect(env)
        osc.connect(env); env.connect(this.engine.getChannelGain('metal-flute'))
        
        osc.start(now); noise.start(now)
        this.activeNotes.set(midi + 200, { nodes: [osc, noise, noiseFilter, noiseGain], gain: env })
    }

    // Aggressive Symphonic Violin
    violinOn(midi: number, velocity = 0.7) {
        const { ctx } = this.engine; const now = ctx.currentTime
        const freq = 440 * Math.pow(2, (midi - 69) / 12)
        
        const osc = ctx.createOscillator(); osc.type = 'sawtooth'
        const filter = ctx.createBiquadFilter(); filter.type = 'bandpass'
        const lfo = ctx.createOscillator(); lfo.frequency.value = 6 // Vibrato
        const lfoGain = ctx.createGain(); lfoGain.gain.value = 10 
        const env = ctx.createGain()

        osc.frequency.setValueAtTime(freq, now)
        filter.frequency.setValueAtTime(freq * 1.5, now)
        filter.Q.value = 2

        env.gain.setValueAtTime(0, now)
        env.gain.linearRampToValueAtTime(velocity, now + 0.05) // Bow attack
        env.gain.exponentialRampToValueAtTime(0.001, now + 2.0)

        lfo.connect(lfoGain); lfoGain.connect(osc.frequency)
        osc.connect(filter); filter.connect(env); env.connect(this.engine.getChannelGain('metal-violin'))
        
        osc.start(now); lfo.start(now)
        this.activeNotes.set(midi + 400, { nodes: [osc, lfo, filter, lfoGain], gain: env })
    }

    private getNoiseBuffer() {
        const { ctx } = this.engine
        const len = ctx.sampleRate * 2
        const buf = ctx.createBuffer(1, len, ctx.sampleRate)
        const d = buf.getChannelData(0)
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
        return buf
    }

    private getDistortionCurve(amount: number) {
        if (MetalSynth.curveCache.has(amount)) return MetalSynth.curveCache.get(amount)!
        
        const k = amount
        const n_samples = 44100
        const curve = new Float32Array(n_samples)
        const deg = Math.PI / 180
        for (let i = 0; i < n_samples; ++i) {
            const x = (i * 2) / n_samples - 1
            curve[i] = ((3 + k) * x * 20 * deg) / (Math.PI + k * Math.abs(x))
        }
        MetalSynth.curveCache.set(amount, curve)
        return curve
    }
}
