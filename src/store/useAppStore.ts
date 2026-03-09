// useAppStore.ts – Zustand global state for the DAW

import { create } from 'zustand'
import { SynthParams, defaultSynthParams } from '../audio/Synth'

export type DrumRow = 'kick' | 'snare' | 'hihat' | 'clap' | 'tom'
export const DRUM_ROWS: DrumRow[] = ['kick', 'snare', 'hihat', 'clap', 'tom']
export const DRUM_LABELS: Record<DrumRow, string> = {
    kick: 'KICK', snare: 'SNARE', hihat: 'HI-HAT', clap: 'CLAP', tom: 'TOM'
}

export interface DrumPattern {
    [row: string]: boolean[]
}

export interface PianoRollNote {
    id: string
    midi: number
    startStep: number
    lengthSteps: number
    velocity: number
}

export interface SamplerPad {
    id: number
    name: string
    buffer: AudioBuffer | null
    volume: number
    pitch: number
    color: string
}

export interface MixerChannel {
    id: string
    label: string
    volume: number
    pan: number
    muted: boolean
    soloed: boolean
}

export interface AppState {
    // Transport
    isPlaying: boolean
    isRecording: boolean
    bpm: number
    currentStep: number
    activePanel: 'sequencer' | 'pianoroll' | 'synth' | 'sampler' | 'mixer' | 'dj' | 'effects'

    // Drum sequencer
    drumPattern: DrumPattern
    drumVolumes: Record<DrumRow, number>

    // Piano roll
    pianoRollNotes: PianoRollNote[]
    pianoRollOctave: number

    // Synth
    synthParams: SynthParams

    // Sampler pads
    samplerPads: SamplerPad[]

    // Mixer
    mixerChannels: MixerChannel[]
    masterVolume: number
    reverbAmount: number
    delayAmount: number
    delayTime: number
    delayFeedback: number

    // DJ
    deckAPlaying: boolean
    deckBPlaying: boolean
    crossfader: number
    deckAPitch: number
    deckBPitch: number

    // Actions
    setIsPlaying: (v: boolean) => void
    setIsRecording: (v: boolean) => void
    setBpm: (v: number) => void
    setCurrentStep: (v: number) => void
    setActivePanel: (p: AppState['activePanel']) => void

    toggleDrumStep: (row: DrumRow, step: number) => void
    clearDrumPattern: (row?: DrumRow) => void
    randomizeDrumPattern: () => void
    setDrumVolume: (row: DrumRow, vol: number) => void

    addPianoNote: (note: PianoRollNote) => void
    removePianoNote: (id: string) => void
    setPianoRollOctave: (o: number) => void

    updateSynthParam: <K extends keyof SynthParams>(key: K, value: SynthParams[K]) => void

    setSamplerPad: (id: number, pad: Partial<SamplerPad>) => void

    setMixerChannel: (id: string, ch: Partial<MixerChannel>) => void
    setMasterVolume: (v: number) => void
    setReverbAmount: (v: number) => void
    setDelayAmount: (v: number) => void
    setDelayTime: (v: number) => void
    setDelayFeedback: (v: number) => void

    setCrossfader: (v: number) => void
    setDeckAPitch: (v: number) => void
    setDeckBPitch: (v: number) => void
}

const makeDrumPattern = (): DrumPattern => {
    const p: DrumPattern = {}
    for (const row of ['kick', 'snare', 'hihat', 'clap', 'tom']) {
        p[row] = Array(16).fill(false)
    }
    // Default pattern
    p.kick = [true, false, false, false, true, false, false, false, true, false, false, false, true, false, false, false]
    p.snare = [false, false, false, false, true, false, false, false, false, false, false, false, true, false, false, false]
    p.hihat = [false, false, true, false, false, false, true, false, false, false, true, false, false, false, true, false]
    return p
}

const PAD_COLORS = ['#00d4ff', '#8b5cf6', '#ec4899', '#10b981', '#f59e0b', '#ef4444', '#06b6d4', '#a855f7']

export const useAppStore = create<AppState>((set, get) => ({
    isPlaying: false,
    isRecording: false,
    bpm: 120,
    currentStep: 0,
    activePanel: 'sequencer',

    drumPattern: makeDrumPattern(),
    drumVolumes: { kick: 0.9, snare: 0.75, hihat: 0.5, clap: 0.7, tom: 0.65 },

    pianoRollNotes: [],
    pianoRollOctave: 4,

    synthParams: defaultSynthParams,

    samplerPads: Array.from({ length: 8 }, (_, i) => ({
        id: i, name: `PAD ${i + 1}`, buffer: null, volume: 0.8, pitch: 1.0, color: PAD_COLORS[i],
    })),

    mixerChannels: [
        { id: 'kick', label: 'KICK', volume: 0.9, pan: 0, muted: false, soloed: false },
        { id: 'snare', label: 'SNARE', volume: 0.8, pan: 0, muted: false, soloed: false },
        { id: 'hihat', label: 'HIHAT', volume: 0.6, pan: 0.2, muted: false, soloed: false },
        { id: 'perc', label: 'PERC', volume: 0.7, pan: -0.2, muted: false, soloed: false },
        { id: 'bass', label: 'BASS', volume: 0.85, pan: 0, muted: false, soloed: false },
        { id: 'lead', label: 'LEAD', volume: 0.75, pan: -0.1, muted: false, soloed: false },
        { id: 'cntr', label: 'CNTR', volume: 0.7, pan: 0.1, muted: false, soloed: false },
        { id: 'arp', label: 'ARP', volume: 0.7, pan: -0.15, muted: false, soloed: false },
        { id: 'pad', label: 'PAD', volume: 0.7, pan: 0.15, muted: false, soloed: false },
        { id: 'keys', label: 'KEYS', volume: 0.75, pan: 0, muted: false, soloed: false },
        { id: 'vox', label: 'VOX', volume: 0.8, pan: 0, muted: false, soloed: false },
        { id: 'fx', label: 'FX', volume: 0.8, pan: 0, muted: false, soloed: false },
        { id: 'deckA', label: 'DECK A', volume: 0.8, pan: -0.5, muted: false, soloed: false },
        { id: 'deckB', label: 'DECK B', volume: 0.8, pan: 0.5, muted: false, soloed: false },
    ],
    masterVolume: 0.85,
    reverbAmount: 0.25,
    delayAmount: 0.2,
    delayTime: 0.375,
    delayFeedback: 0.35,

    deckAPlaying: false,
    deckBPlaying: false,
    crossfader: 0.5,
    deckAPitch: 1.0,
    deckBPitch: 1.0,

    setIsPlaying: (v) => set({ isPlaying: v }),
    setIsRecording: (v) => set({ isRecording: v }),
    setBpm: (v) => set({ bpm: v }),
    setCurrentStep: (v) => set({ currentStep: v }),
    setActivePanel: (p) => set({ activePanel: p }),

    toggleDrumStep: (row, step) => set((s) => {
        const pattern = { ...s.drumPattern }
        const arr = [...pattern[row]]
        arr[step] = !arr[step]
        pattern[row] = arr
        return { drumPattern: pattern }
    }),

    clearDrumPattern: (row) => set((s) => {
        const pattern = { ...s.drumPattern }
        if (row) { pattern[row] = Array(16).fill(false) }
        else { for (const r of Object.keys(pattern)) pattern[r] = Array(16).fill(false) }
        return { drumPattern: pattern }
    }),

    randomizeDrumPattern: () => set((s) => {
        const pattern = { ...s.drumPattern }
        for (const row of Object.keys(pattern)) {
            pattern[row] = Array(16).fill(false).map(() => Math.random() > 0.7)
        }
        return { drumPattern: pattern }
    }),

    setDrumVolume: (row, vol) => set((s) => ({
        drumVolumes: { ...s.drumVolumes, [row]: vol }
    })),

    addPianoNote: (note) => set((s) => ({ pianoRollNotes: [...s.pianoRollNotes, note] })),
    removePianoNote: (id) => set((s) => ({ pianoRollNotes: s.pianoRollNotes.filter(n => n.id !== id) })),
    setPianoRollOctave: (o) => set({ pianoRollOctave: o }),

    updateSynthParam: (key, value) => set((s) => ({
        synthParams: { ...s.synthParams, [key]: value }
    })),

    setSamplerPad: (id, pad) => set((s) => ({
        samplerPads: s.samplerPads.map(p => p.id === id ? { ...p, ...pad } : p)
    })),

    setMixerChannel: (id, ch) => set((s) => ({
        mixerChannels: s.mixerChannels.map(c => c.id === id ? { ...c, ...ch } : c)
    })),
    setMasterVolume: (v) => set({ masterVolume: v }),
    setReverbAmount: (v) => set({ reverbAmount: v }),
    setDelayAmount: (v) => set({ delayAmount: v }),
    setDelayTime: (v) => set({ delayTime: v }),
    setDelayFeedback: (v) => set({ delayFeedback: v }),

    setCrossfader: (v) => set({ crossfader: v }),
    setDeckAPitch: (v) => set({ deckAPitch: v }),
    setDeckBPitch: (v) => set({ deckBPitch: v }),
}))
