// Sampler.ts – Drag-and-drop WAV sample loader and trigger

import { AudioEngine } from './AudioEngine'

export interface SamplePad {
    id: number
    name: string
    buffer: AudioBuffer | null
    volume: number
    pitch: number
}

export class Sampler {
    private engine: AudioEngine

    private activeSources: Set<AudioBufferSourceNode> = new Set()

    constructor() {
        this.engine = AudioEngine.getInstance()
    }

    async loadFile(file: File): Promise<AudioBuffer> {
        const arrayBuffer = await file.arrayBuffer()
        return await this.engine.ctx.decodeAudioData(arrayBuffer)
    }

    trigger(buffer: AudioBuffer, volume = 1.0, pitch = 1.0, time?: number, loop = false) {
        const { ctx } = this.engine
        const src = ctx.createBufferSource()
        const gain = ctx.createGain()
        
        src.buffer = buffer
        src.playbackRate.value = pitch
        src.loop = loop
        
        gain.gain.value = volume
        const channelGain = this.engine.getChannelGain('vox')
        
        src.connect(gain)
        gain.connect(channelGain)
        
        const t = time ?? ctx.currentTime
        src.start(t)
        
        this.activeSources.add(src)
        src.onended = () => this.activeSources.delete(src)
        
        return src
    }

    stopAll() {
        this.activeSources.forEach(src => {
            try { src.stop() } catch {}
        })
        this.activeSources.clear()
    }
}
