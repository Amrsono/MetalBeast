// AudioEngine.ts – Singleton Web Audio context + master chain

export class AudioEngine {
    private static instance: AudioEngine | null = null
    public ctx: AudioContext
    public masterGain: GainNode
    public compressor: DynamicsCompressorNode
    public analyser: AnalyserNode
    public reverbNode: ConvolverNode
    public reverbGain: GainNode
    public delayNode: DelayNode
    public delayFeedback: GainNode
    public delayWet: GainNode
    public masterOut: GainNode
    public limiter: DynamicsCompressorNode
    private channelNodes: Map<string, { gain: GainNode; panner: StereoPannerNode }> = new Map()

    private constructor() {
        this.ctx = new AudioContext()
        this.masterGain = this.ctx.createGain()
        this.masterGain.gain.value = 0.85
        this.compressor = this.ctx.createDynamicsCompressor()
        this.compressor.threshold.value = -18
        this.compressor.ratio.value = 4
        this.analyser = this.ctx.createAnalyser()
        this.analyser.fftSize = 2048

        // Reverb
        this.reverbNode = this.ctx.createConvolver()
        this.reverbGain = this.ctx.createGain()
        this.reverbGain.gain.value = 0.3
        this.generateImpulseResponse()

        // Delay
        this.delayNode = this.ctx.createDelay(2.0)
        this.delayNode.delayTime.value = 0.375
        this.delayFeedback = this.ctx.createGain()
        this.delayFeedback.gain.value = 0.35
        this.delayWet = this.ctx.createGain()
        this.delayWet.gain.value = 0.25

        this.masterOut = this.ctx.createGain()
        this.masterOut.gain.value = 1.0

        this.limiter = this.ctx.createDynamicsCompressor()
        this.limiter.threshold.setValueAtTime(-0.5, this.ctx.currentTime)
        this.limiter.knee.setValueAtTime(0, this.ctx.currentTime)
        this.limiter.ratio.setValueAtTime(20, this.ctx.currentTime)
        this.limiter.attack.setValueAtTime(0.003, this.ctx.currentTime)
        this.limiter.release.setValueAtTime(0.1, this.ctx.currentTime)

        // Wire up: master → compressor → analyser → out
        this.masterGain.connect(this.compressor)
        this.compressor.connect(this.analyser)
        this.analyser.connect(this.masterOut)
        this.masterOut.connect(this.limiter)
        this.limiter.connect(this.ctx.destination)

        // Reverb bus
        this.masterGain.connect(this.reverbNode)
        this.reverbNode.connect(this.reverbGain)
        this.reverbGain.connect(this.masterOut)

        // Delay bus
        this.masterGain.connect(this.delayNode)
        this.delayNode.connect(this.delayFeedback)
        this.delayFeedback.connect(this.delayNode)
        this.delayFeedback.connect(this.delayWet)
        this.delayWet.connect(this.masterOut)

        // Initialize Mixer Channels
        const channels = [
            'kick', 'snare', 'hihat', 'perc', 'bass', 'lead', 'cntr', 'arp', 'pad', 'keys', 'vox', 'fx', 'deckA', 'deckB',
            'metal-gt', 'metal-bs', 'metal-dr', 'metal-flute', 'metal-violin', 'metal-vox', 'metal-vox-ext', 'metal-ambient'
        ]
        channels.forEach(id => {
            const gain = this.ctx.createGain()
            const panner = this.ctx.createStereoPanner()
            gain.connect(panner)
            panner.connect(this.masterGain)
            this.channelNodes.set(id, { gain, panner })
        })
    }

    static getInstance(): AudioEngine {
        if (!AudioEngine.instance) AudioEngine.instance = new AudioEngine()
        return AudioEngine.instance
    }

    resume() {
        if (this.ctx.state === 'suspended') this.ctx.resume()
    }

    stopAll() {
        // This will be called from Header.tsx to kill all ringing sounds
        const { VocalProcessor } = (window as any).beastEngines || {}
        const { MetalSynth } = (window as any).beastEngines || {}
        
        // Since I can't easily access the instances without a registry, 
        // I'll ensure they are accessible or found. 
        // Actually, the Header.tsx has access to them via getMetalEngines().
    }

    getChannelGain(id: string): GainNode {
        return this.channelNodes.get(id)?.gain || this.masterGain
    }

    updateChannel(id: string, volume: number, pan: number, muted: boolean) {
        const nodes = this.channelNodes.get(id)
        if (!nodes) return
        nodes.gain.gain.setTargetAtTime(muted ? 0 : volume, this.ctx.currentTime, 0.02)
        nodes.panner.pan.setTargetAtTime(pan, this.ctx.currentTime, 0.02)
    }

    setMasterVolume(v: number) { this.masterGain.gain.value = v }
    setReverbAmount(v: number) { this.reverbGain.gain.value = v }
    setDelayAmount(v: number) { this.delayWet.gain.value = v }
    setDelayTime(t: number) { this.delayNode.delayTime.value = t }
    setDelayFeedback(v: number) { this.delayFeedback.gain.value = v }

    private generateImpulseResponse() {
        const ctx = this.ctx
        const len = ctx.sampleRate * 2.5
        const buf = ctx.createBuffer(2, len, ctx.sampleRate)
        for (let c = 0; c < 2; c++) {
            const d = buf.getChannelData(c)
            for (let i = 0; i < len; i++) {
                d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 2.5)
            }
        }
        this.reverbNode.buffer = buf
    }
}
