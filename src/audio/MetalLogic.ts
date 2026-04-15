// MetalLogic.ts – Procedural riff and beat generators for "Ritual" mode

import { MetalSynth, MetalHeatProfile } from './MetalSynth'
import { MetalDrums } from './MetalDrums'
import { VocalProcessor } from './VocalProcessor'

export interface MetalSessionConfig {
    subGenre: 'doom' | 'death' | 'sludge' | 'black'
    durationMins: number
    bpm: number
    riffType: 'chug' | 'tremolo' | 'powerchord' | 'solo'
}

export class MetalLogic {
    private guitar: MetalSynth
    private drums: MetalDrums
    private vocals: VocalProcessor
    private timer: number | null = null

    constructor(guitar: MetalSynth, drums: MetalDrums, vocals: VocalProcessor) {
        this.guitar = guitar
        this.drums = drums
        this.vocals = vocals
    }

    // Macro-Structure: Determines the "mood" of the session over time
    getMacroSection(currentTimeMins: number, totalMins: number) {
        const progress = currentTimeMins / (totalMins || 1)
        if (progress < 0.1) return 'intro'
        if (progress < 0.3) return 'build'
        if (progress < 0.6) return 'ritual'
        if (progress < 0.8) return 'chaos'
        return 'outro'
    }

    // Generate a single "Bar" of metal based on the genre
    generateStep(step: number, config: MetalSessionConfig, time: number) {
        const { subGenre, bpm } = config
        const section = this.getMacroSection(0, config.durationMins) // Simple placeholder for real-time
        
        // --- DRUMS ---
        if (subGenre === 'death') {
            this.drums.trigger('kick', 'death', time, 1.0)
            if (step % 2 === 1) this.drums.trigger('snare', 'death', time, 0.9)
            if (step % 8 === 0) this.drums.trigger('china', 'heavy', time, 0.4)
        } else if (subGenre === 'doom') {
            // Funeral Doom: Massive, slow hits
            if (step === 0) {
                this.drums.trigger('kick', 'doom', time, 1.2)
                this.drums.trigger('china', 'heavy', time, 0.8)
                if (Math.random() > 0.7) this.drums.trigger('ride', 'heavy', time, 0.5)
            }
            if (step === 8) {
                this.drums.trigger('snare', 'doom', time, 1.0)
                this.drums.trigger('china', 'heavy', time, 0.4)
            }
            // Occasional double-kick for momentum in "ritual" section
            if (section === 'ritual' && step === 14) this.drums.trigger('kick', 'doom', time, 0.8)
        } else if (subGenre === 'sludge') {
            if (step === 0 || step === 10) this.drums.trigger('kick', 'heavy', time, 1.0)
            if (step === 4 || step === 12) this.drums.trigger('snare', 'heavy', time, 0.9)
            this.drums.trigger('hihat', 'heavy', time, 0.5)
        } else if (subGenre === 'black') {
            this.drums.trigger('kick', 'death', time, 0.8)
            if (step % 2 === 0) this.drums.trigger('snare', 'death', time, 0.7)
        }

        // --- GUITAR ---
        const scale = subGenre === 'black' ? [48, 49, 52, 53, 56] : [40, 43, 41, 36]
        const riffType = config.riffType

        if (riffType === 'solo') {
            // Chaotic Shredding solos
            if (step % 1 === 0) { 
                const note = 60 + Math.floor(Math.random() * 24)
                this.guitar.guitarOn(note, subGenre as any, 1.0, 0.6, { shred: true })
            }
        } else if (subGenre === 'doom' || riffType === 'powerchord') {
            if (step === 0) {
                const root = scale[Math.floor(Math.random() * 2)] - 12
                this.guitar.guitarOn(root, 'doom', 1.0, 1.0, { hunting: true })
                this.guitar.guitarOn(root + 7, 'doom', 1.0, 0.7, { hunting: true })
            }
        } else if (subGenre === 'death' || riffType === 'tremolo') {
            if (step % 2 === 0) {
                const note = scale[Math.floor(step / 8) % scale.length]
                this.guitar.guitarOn(note, 'death', 1.0, 0.8, { shred: subGenre === 'death' })
            }
        } else if (subGenre === 'black') {
            const note = scale[step % scale.length] + 12
            this.guitar.guitarOn(note, 'black', 1.0, 0.6)
        } else if (subGenre === 'sludge' || riffType === 'chug') {
            if (step % 4 === 0) {
                const note = scale[0]
                this.guitar.guitarOn(note, 'sludge', 0.9, 0.9, { hunting: true })
            }
        }

        // --- VOCALS ---
        const vocalChance = section === 'intro' ? 0.05 : section === 'chaos' ? 0.2 : 0.1
        if (Math.random() < vocalChance) {
            const style = subGenre === 'black' ? 'scream' : subGenre === 'doom' ? 'demonic' : 'growl'
            
            // Dual Vocal Trigger
            if (Math.random() > 0.6) {
                this.vocals.triggerDualVocal(style, 'male', 'female')
            } else {
                this.vocals.triggerSynthVocal(style, Math.random() > 0.5 ? 'male' : 'female')
            }
        }

        // --- AMBIENCE ---
        if (subGenre === 'doom' && step === 0 && Math.random() > 0.6) {
            this.guitar.bellOn(36 + Math.floor(Math.random() * 12), 0.5, 'heavy')
        }
    }

    // Solos: Fast sequences
    triggerSolo(time: number, freq: number) {
        // Implementation for chaotic solos
    }
}
