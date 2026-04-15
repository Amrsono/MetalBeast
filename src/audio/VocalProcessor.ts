// VocalProcessor.ts – Real-time Growl/Scream FX and Synthesized Metal Vocals

import { AudioEngine } from './AudioEngine'

export class VocalProcessor {
    private engine: AudioEngine
    private micStream: MediaStream | null = null
    private micNode: MediaStreamAudioSourceNode | null = null
    private fxChain: { distortion: WaveShaperNode; filter: BiquadFilterNode; gain: GainNode } | null = null
    private activeSamples = new Map<string, { nodes: (OscillatorNode|AudioBufferSourceNode)[]; env: GainNode }>()
    private static noiseBuffer: AudioBuffer | null = null

    constructor() {
        this.engine = AudioEngine.getInstance()
        this.ensureNoiseBuffer()
    }

    private ensureNoiseBuffer() {
        if (VocalProcessor.noiseBuffer) return
        const { ctx } = this.engine
        const len = ctx.sampleRate * 2 // 2 seconds of noise
        const buf = ctx.createBuffer(1, len, ctx.sampleRate)
        const d = buf.getChannelData(0)
        for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1
        VocalProcessor.noiseBuffer = buf
    }

    // Capture microphone and apply metal FX
    async startMic() {
        if (this.micStream) return
        try {
            this.micStream = await navigator.mediaDevices.getUserMedia({ audio: true })
            const { ctx } = this.engine
            this.micNode = ctx.createMediaStreamSource(this.micStream)
            
            // FX Chain: Gain -> Distortion -> LowPass -> Master
            const inputGain = ctx.createGain()
            const distortion = ctx.createWaveShaper()
            const filter = ctx.createBiquadFilter()
            const outputGain = ctx.createGain()

            distortion.curve = this.makeDistortionCurve(100)
            filter.type = 'lowpass'
            filter.frequency.value = 3000
            outputGain.gain.value = 0.8

            this.micNode.connect(inputGain)
            inputGain.connect(distortion)
            distortion.connect(filter)
            filter.connect(outputGain)
            outputGain.connect(this.engine.getChannelGain('metal-vox'))

            this.fxChain = { distortion, filter, gain: outputGain }
        } catch (err) {
            console.error('Failed to access microphone', err)
        }
    }

    stopMic() {
        if (this.micStream) {
            this.micStream.getTracks().forEach(t => t.stop())
            this.micStream = null
        }
        this.micNode?.disconnect()
        this.fxChain?.gain.disconnect()
    }

    updateMicFX(mode: 'growl' | 'scream' | 'clean') {
        if (!this.fxChain) return
        const { distortion, filter } = this.fxChain
        switch (mode) {
            case 'growl':
                distortion.curve = this.makeDistortionCurve(150)
                filter.frequency.value = 1200
                break
            case 'scream':
                distortion.curve = this.makeDistortionCurve(250)
                filter.type = 'highpass'
                filter.frequency.value = 1800
                break
            case 'clean':
                distortion.curve = this.makeDistortionCurve(10)
                filter.type = 'lowpass'
                filter.frequency.value = 5000
                break
        }
    }

    // Synthesized Metal Phrase (Experimental Formant Synthesis)
    // Specialized Vocal Trigger (Sample or Synth fallback)
    triggerVocal(style: string, time: number, customBuffer?: AudioBuffer | null) {
        const { ctx } = this.engine
        const now = time || ctx.currentTime

        // Stop existing if any
        this.stopVocal(style)

        if (customBuffer) {
            const source = ctx.createBufferSource()
            source.buffer = customBuffer
            const env = ctx.createGain()
            source.connect(env)
            const destChannel = style === 'ext_vox' ? 'metal-vox-ext' : 'metal-vox'
            env.connect(this.engine.getChannelGain(destChannel))
            source.start(now)
            this.activeSamples.set(style, { nodes: [source], env })
            return
        }

        // Fallback: Formant Synthesis
        this.synthVocalStyle(style, now)
    }

    stopVocal(style: string) {
        const sample = this.activeSamples.get(style)
        if (!sample) return
        const now = this.engine.ctx.currentTime
        sample.env.gain.cancelScheduledValues(now)
        sample.env.gain.setTargetAtTime(0, now, 0.05)
        sample.nodes.forEach(n => {
            if (n instanceof OscillatorNode || n instanceof AudioBufferSourceNode) {
                try { n.stop(now + 0.1) } catch(e) {}
            }
        })
        this.activeSamples.delete(style)
    }

    allNotesOff() {
        this.activeSamples.forEach((_, style) => this.stopVocal(style))
        this.fxChain?.gain.gain.setValueAtTime(0, this.engine.ctx.currentTime) // Mute mic trail
    }

    private synthVocalStyle(style: string, now: number, gender: 'male' | 'female' = 'male') {
        const { ctx } = this.engine
        
        let f0 = gender === 'female' ? 220 : 100
        let formantScale = gender === 'female' ? 1.2 : 1.0
        let duration = 0.8
        let noiseMix = 0.5
        let distortionAmount = 100

        const vowels: Record<string, number[]> = {
            'a': [650, 1080, 2650],
            'e': [400, 1700, 2300],
            'i': [290, 1870, 2800],
            'o': [400, 800, 2340],
            'u': [350, 600, 2300]
        }

        let formants = vowels['a']
        if (style.includes('growl')) { formants = vowels['o']; distortionAmount = 300; noiseMix = 2.5; f0 *= 0.7 }
        if (style.includes('scream')) { formants = vowels['i']; distortionAmount = 200; noiseMix = 1.5; f0 *= 1.8 }
        if (style.includes('angelic')) { formants = vowels['u']; distortionAmount = 10; noiseMix = 0.05; f0 *= (gender === 'female' ? 2.0 : 1.5); duration = 1.5 }
        if (style.includes('demonic')) { formants = vowels['o']; distortionAmount = 400; noiseMix = 3.0; f0 *= 0.5; duration = 1.2 }
        if (style.includes('clean')) { formants = vowels['a']; distortionAmount = 20; noiseMix = 0.1 }
        
        // Operatic/Symphonic variants
        if (style.includes('operatic')) { formants = vowels['o']; f0 *= 1.2; duration = 2.0; noiseMix = 0.01 }
        if (style.includes('symphonic')) { formants = vowels['e']; f0 *= 1.1; duration = 1.8; noiseMix = 0.05 }

        const osc = ctx.createOscillator()
        osc.type = (style.includes('clean') || style.includes('angelic')) ? 'sine' : 'sawtooth'
        osc.frequency.setValueAtTime(f0, now)

        const noiseNode = ctx.createBufferSource()
        noiseNode.buffer = VocalProcessor.noiseBuffer
        noiseNode.loop = true
        
        const nGain = ctx.createGain()
        nGain.gain.setValueAtTime(noiseMix * 0.2, now)
        noiseNode.connect(nGain)
        noiseNode.start(now)

        const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.frequency.value = formants[0] * formantScale; f1.Q.value = 10
        const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.frequency.value = formants[1] * formantScale; f2.Q.value = 10
        const f3 = ctx.createBiquadFilter(); f3.type = 'bandpass'; f3.frequency.value = formants[2] * formantScale; f3.Q.value = 10

        const distNode = ctx.createWaveShaper()
        distNode.curve = this.makeDistortionCurve(distortionAmount)

        const env = ctx.createGain()
        env.gain.setValueAtTime(0, now)
        env.gain.linearRampToValueAtTime(0.5, now + 0.1)
        env.gain.exponentialRampToValueAtTime(0.001, now + duration)

        osc.connect(f1); osc.connect(f2); osc.connect(f3)
        nGain.connect(f1); nGain.connect(f2); nGain.connect(f3)
        
        const fSum = ctx.createGain()
        f1.connect(fSum); f2.connect(fSum); f3.connect(fSum)
        fSum.connect(distNode)
        distNode.connect(env)
        env.connect(this.engine.getChannelGain('metal-vox'))

        osc.start(now)
        osc.stop(now + duration)
        noiseNode.stop(now + duration)

        this.activeSamples.set(style, { nodes: [osc, noiseNode], env })
    }

    async decodeAudioFile(file: File): Promise<AudioBuffer> {
        const arrayBuffer = await file.arrayBuffer()
        return await this.engine.ctx.decodeAudioData(arrayBuffer)
    }

    // Trigger a synthesized metal vocal and vocal mode
    triggerSynthVocal(phrase: string, gender: 'male' | 'female' = 'male') {
        this.synthVocalStyle(phrase, this.engine.ctx.currentTime, gender)
    }

    // Dual Vocal Trigger: Triggers two voices simultaneously
    triggerDualVocal(phrase: string, gender1: 'male' | 'female', gender2: 'male' | 'female') {
        const now = this.engine.ctx.currentTime
        this.synthVocalStyle(phrase + '_dual1', now, gender1)
        this.synthVocalStyle(phrase + '_dual2', now + 0.02, gender2) // Slight offset for thickness
    }

    private makeDistortionCurve(amount: number) {
        const k = amount
        const n_samples = 44100
        const curve = new Float32Array(n_samples)
        for (let i = 0; i < n_samples; ++i) {
            const x = (i * 2) / n_samples - 1
            curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x))
        }
        return curve
    }

    /**
     * Spectral Vocal Extraction (Maximum Isolation heuristic)
     * Isolates audio within vocal frequency ranges based on profile
     */
    async processVocalExtraction(buffer: AudioBuffer, profile: 'soprano' | 'alto' | 'full' | 'ethereal' = 'full'): Promise<AudioBuffer> {
        const { ctx } = this.engine
        const offlineCtx = new OfflineAudioContext(
            buffer.numberOfChannels,
            buffer.length,
            buffer.sampleRate
        )

        const source = offlineCtx.createBufferSource()
        source.buffer = buffer

        // 1. Mid/Side Separation (Isolate Center)
        const midGain = offlineCtx.createGain()
        midGain.gain.value = 0.6 // Boost slightly
        
        const splitter = offlineCtx.createChannelSplitter(2)
        source.connect(splitter)
        splitter.connect(midGain, 0)
        splitter.connect(midGain, 1)

        // 2. Spectral Filtering (Profile-based focus)
        const highPass = offlineCtx.createBiquadFilter()
        highPass.type = 'highpass'
        
        const lowPass = offlineCtx.createBiquadFilter()
        lowPass.type = 'lowpass'
        
        const bandPass = offlineCtx.createBiquadFilter()
        bandPass.type = 'bandpass'
        bandPass.Q.value = 1.2

        switch (profile) {
            case 'soprano':
                highPass.frequency.value = 800
                lowPass.frequency.value = 8000
                bandPass.frequency.value = 3000
                break
            case 'alto':
                highPass.frequency.value = 250
                lowPass.frequency.value = 4000
                bandPass.frequency.value = 1200
                break
            case 'ethereal':
                highPass.frequency.value = 2500
                lowPass.frequency.value = 15000
                bandPass.frequency.value = 6000
                bandPass.Q.value = 0.5
                break
            case 'full':
            default:
                highPass.frequency.value = 350
                lowPass.frequency.value = 6000
                bandPass.frequency.value = 1500
                break
        }

        // Chain filters
        midGain.connect(highPass)
        highPass.connect(bandPass)
        bandPass.connect(lowPass)
        lowPass.connect(offlineCtx.destination)

        source.start(0)
        const renderedBuffer = await offlineCtx.startRendering()
        return renderedBuffer
    }
}
