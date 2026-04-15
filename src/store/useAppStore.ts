// useAppStore.ts – Zustand global state for the DAW

import { create } from 'zustand'
import { SynthParams, defaultSynthParams } from '../audio/Synth'

export type DrumRow = 'kick' | 'snare' | 'hihat' | 'clap' | 'tom'
export const DRUM_ROWS: DrumRow[] = ['kick', 'snare', 'hihat', 'clap', 'tom']
export const DRUM_LABELS: Record<DrumRow, string> = {
    kick: 'KICK', snare: 'SNARE', hihat: 'HI-HAT', clap: 'CLAP', tom: 'TOM'
}

export type MetalRow = 
    'gt_chug' | 'gt_trem' | 'gt_power' | 'gt_solo' | 
    'bs_clank' | 'bs_sub' |
    'dr_kick' | 'dr_snare' | 'dr_perc' |
    'flute' | 'violin' | 'bell' |
    'ext_vox' | 'syn_vox'

export const METAL_ROWS: MetalRow[] = [
    'gt_chug', 'gt_trem', 'gt_power', 'gt_solo', 
    'bs_clank', 'bs_sub',
    'dr_kick', 'dr_snare', 'dr_perc',
    'flute', 'violin', 'bell',
    'ext_vox', 'syn_vox'
]

export const METAL_LABELS: Record<MetalRow, string> = {
    gt_chug: 'G-CHUG', gt_trem: 'G-TREM', gt_power: 'G-POW', gt_solo: 'G-SOLO',
    bs_clank: 'B-CLNK', bs_sub: 'B-SUB',
    dr_kick: 'D-KICK', dr_snare: 'D-SNR', dr_perc: 'D-PRC',
    flute: 'FLUTE', violin: 'VIOLX', bell: 'BELL',
    ext_vox: 'VX-EXT', syn_vox: 'VX-SYN'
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
    loopEnabled: boolean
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
    activePanel: 'sequencer' | 'pianoroll' | 'synth' | 'sampler' | 'mixer' | 'dj' | 'effects' | 'metal'

    // Drum sequencer
    drumPatterns: DrumPattern[]
    drumPattern: DrumPattern // Currently editing pattern
    drumVolumes: Record<DrumRow, number>

    // Piano roll
    pianoRollNotes: PianoRollNote[]
    pianoRollOctave: number

    // Synth
    synthParams: SynthParams

    // Sampler pads
    samplerPads: SamplerPad[]
    samplerPatterns: DrumPattern[]
    samplerPattern: DrumPattern // Currently editing pattern
    currentPatternIdx: number
    
    // Song Arranger
    isArrangerMode: boolean
    samplerArranger: { samplerIdx: number, drumIdx: number, repeats: number }[]
    arrangerStep: number
    arrangerRepeatCount: number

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
    
    // Metal
    metalSubGenre: 'doom' | 'death' | 'sludge' | 'black'
    metalGuitarHeat: number
    metalVocalMode: 'growl' | 'scream' | 'clean'
    metalRitualActive: boolean
    metalSessionDuration: number // in minutes
    metalRiffType: 'chug' | 'tremolo' | 'powerchord' | 'solo'
    metalGuitarHunting: boolean
    metalGuitarShred: boolean
    metalVocalGender: 'male' | 'female'
    metalPattern: DrumPattern // Reusing DrumPattern interface (Record<string, boolean[]>)
    metalRowRepeat: Record<MetalRow, boolean>
    metalLoopActive: boolean
    metalLoopStart: number
    metalLoopEnd: number
    metalVoxSamples: Record<string, AudioBuffer | null>
    metalExtVocalBuffer: AudioBuffer | null
    metalExtVocalLoop: boolean
    metalVocalIsolationProfile: 'soprano' | 'alto' | 'full' | 'ethereal'
    metalVocalIsolationProgress: number
    metalDualVocalActive: boolean
    metalIsExporting: boolean
    metalExportProgress: number
    metalGuitarSustain: boolean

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

    recordingNotes: Record<number, { startStep: number, midi: number }>
    startLiveNote: (midi: number) => void
    stopLiveNote: (midi: number) => void
    clearPianoRoll: () => void

    pianoRollLoopActive: boolean
    pianoRollLoopStart: number
    pianoRollLoopEnd: number
    setPianoRollLoopRegion: (start: number, end: number, active: boolean) => void

    addPianoNote: (note: PianoRollNote) => void
    removePianoNote: (id: string) => void
    setPianoRollOctave: (o: number) => void

    updateSynthParam: <K extends keyof SynthParams>(key: K, value: SynthParams[K]) => void

    toggleSamplerStep: (padId: number, step: number) => void
    clearSamplerPattern: () => void
    setPatternIdx: (index: number) => void
    toggleArrangerMode: (active: boolean) => void
    addArrangerStep: (samplerIdx: number, drumIdx: number, repeats: number) => void
    removeArrangerStep: (index: number) => void
    clearArranger: () => void
    advanceArranger: (step: number) => void

    setSamplerPad: (id: number, pad: Partial<SamplerPad>) => void
    togglePadLoop: (id: number) => void

    setMixerChannel: (id: string, ch: Partial<MixerChannel>) => void
    setMasterVolume: (v: number) => void
    setReverbAmount: (v: number) => void
    setDelayAmount: (v: number) => void
    setDelayTime: (v: number) => void
    setDelayFeedback: (v: number) => void

    setCrossfader: (v: number) => void
    setDeckAPitch: (v: number) => void
    setDeckBPitch: (v: number) => void

    setMetalSubGenre: (g: 'doom' | 'death' | 'sludge' | 'black') => void
    setMetalGuitarHeat: (v: number) => void
    setMetalVocalMode: (m: 'growl' | 'scream' | 'clean') => void
    setMetalRitualActive: (v: boolean) => void
    setMetalSessionDuration: (v: number) => void
    setMetalRiffType: (t: 'chug' | 'tremolo' | 'powerchord' | 'solo') => void
    setMetalGuitarHunting: (v: boolean) => void
    setMetalGuitarShred: (v: boolean) => void
    setMetalVocalGender: (v: 'male' | 'female') => void
    toggleMetalStep: (row: MetalRow, step: number) => void
    clearMetalPattern: (row?: MetalRow) => void
    randomizeMetalPattern: () => void
    toggleMetalRowRepeat: (row: MetalRow) => void
    setMetalLoopRange: (start: number, end: number) => void
    setMetalLoopActive: (active: boolean) => void
    setMetalVoxSample: (style: MetalRow, buffer: AudioBuffer) => void
    setMetalExtVocalBuffer: (buffer: AudioBuffer | null) => void
    setMetalExtVocalLoop: (loop: boolean) => void
    setMetalVocalIsolationProfile: (p: 'soprano' | 'alto' | 'full' | 'ethereal') => void
    setMetalVocalIsolationProgress: (v: number) => void
    setMetalDualVocalActive: (v: boolean) => void
    setMetalIsExporting: (v: boolean) => void
    setMetalExportProgress: (v: number | ((prev: number) => number)) => void
    setMetalGuitarSustain: (v: boolean) => void
    applyMetalPreset: (p: 'gilded' | 'earthquake' | 'funeral' | 'shredder') => void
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

    drumPatterns: Array.from({ length: 20 }, makeDrumPattern),
    drumPattern: makeDrumPattern(),
    drumVolumes: { kick: 0.9, snare: 0.75, hihat: 0.5, clap: 0.7, tom: 0.65 },

    pianoRollNotes: [],
    pianoRollOctave: 4,

    synthParams: defaultSynthParams,

    recordingNotes: {},

    pianoRollLoopActive: true,
    pianoRollLoopStart: 0,
    pianoRollLoopEnd: 31,

    samplerPatterns: Array.from({ length: 20 }, () => {
        const p: DrumPattern = {}
        for (let i = 0; i < 8; i++) p[i] = Array(16).fill(false)
        return p
    }),
    samplerPattern: (() => {
        const p: DrumPattern = {}
        for (let i = 0; i < 8; i++) p[i] = Array(16).fill(false)
        return p
    })(),
    currentPatternIdx: 0,

    isArrangerMode: false,
    samplerArranger: [],
    arrangerStep: 0,
    arrangerRepeatCount: 0,

    samplerPads: Array.from({ length: 8 }, (_, i) => ({
        id: i, name: `PAD ${i + 1}`, buffer: null, volume: 0.8, pitch: 1.0, color: PAD_COLORS[i], loopEnabled: false,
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
        { id: 'metal-gt', label: 'M-GUIT', volume: 0.85, pan: 0, muted: false, soloed: false },
        { id: 'metal-bs', label: 'M-BASS', volume: 0.9, pan: 0, muted: false, soloed: false },
        { id: 'metal-dr', label: 'M-DRUM', volume: 0.8, pan: 0, muted: false, soloed: false },
        { id: 'metal-flute', label: 'M-FLUTE', volume: 0.7, pan: -0.3, muted: false, soloed: false },
        { id: 'metal-violin', label: 'M-VIOLIN', volume: 0.7, pan: 0.3, muted: false, soloed: false },
        { id: 'metal-vox', label: 'M-VOX', volume: 0.75, pan: 0, muted: false, soloed: false },
        { id: 'metal-vox-ext', label: 'EXT-VOX', volume: 0.9, pan: 0.1, muted: false, soloed: false },
        { id: 'metal-ambient', label: 'M-AMBI', volume: 0.6, pan: -0.3, muted: false, soloed: false },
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

    metalSubGenre: 'doom',
    metalGuitarHeat: 0.8,
    metalVocalMode: 'growl',
    metalRitualActive: false,
    metalSessionDuration: 20,
    metalRiffType: 'chug',
    metalGuitarHunting: false,
    metalGuitarShred: false,
    metalVocalGender: 'male',
    metalPattern: (() => {
        const p: DrumPattern = {}
        for (const row of METAL_ROWS) p[row] = Array(16).fill(false)
        return p
    })(),
    metalRowRepeat: (() => {
        const r: Record<string, boolean> = {}
        for (const row of METAL_ROWS) r[row] = false
        return r as Record<MetalRow, boolean>
    })(),
    metalVoxSamples: {},
    metalLoopActive: false,
    metalLoopStart: 0,
    metalLoopEnd: 7,
    metalExtVocalBuffer: null,
    metalExtVocalLoop: false,
    metalVocalIsolationProfile: 'full',
    metalVocalIsolationProgress: 0,
    metalDualVocalActive: false,
    metalIsExporting: false,
    metalExportProgress: 0,
    metalGuitarSustain: true,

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
        
        // SYNC with master slots
        const dPatterns = [...s.drumPatterns]
        dPatterns[s.currentPatternIdx] = pattern
        
        return { drumPattern: pattern, drumPatterns: dPatterns }
    }),

    clearDrumPattern: (row) => set((s) => {
        const pattern = { ...s.drumPattern }
        if (row) { pattern[row] = Array(16).fill(false) }
        else { for (const r of Object.keys(pattern)) pattern[r] = Array(16).fill(false) }
        
        const dPatterns = [...s.drumPatterns]
        dPatterns[s.currentPatternIdx] = pattern
        
        return { drumPattern: pattern, drumPatterns: dPatterns }
    }),

    randomizeDrumPattern: () => set((s) => {
        const pattern = { ...s.drumPattern }
        for (const row of Object.keys(pattern)) {
            pattern[row] = Array(16).fill(false).map(() => Math.random() > 0.7)
        }
        
        const dPatterns = [...s.drumPatterns]
        dPatterns[s.currentPatternIdx] = pattern
        
        return { drumPattern: pattern, drumPatterns: dPatterns }
    }),

    setDrumVolume: (row, vol) => set((s) => ({
        drumVolumes: { ...s.drumVolumes, [row]: vol }
    })),

    addPianoNote: (note) => set((s) => ({ pianoRollNotes: [...s.pianoRollNotes, note] })),
    removePianoNote: (id) => set((s) => ({ pianoRollNotes: s.pianoRollNotes.filter(n => n.id !== id) })),
    setPianoRollOctave: (o) => set({ pianoRollOctave: o }),

    startLiveNote: (midi) => set((s) => {
        if (!s.isRecording) return s
        return {
            recordingNotes: {
                ...s.recordingNotes,
                [midi]: { startStep: s.currentStep, midi }
            }
        }
    }),

    stopLiveNote: (midi) => set((s) => {
        if (!s.isRecording || !s.recordingNotes[midi]) return s
        const start = s.recordingNotes[midi]
        const length = (s.currentStep >= start.startStep) 
            ? s.currentStep - start.startStep + 1
            : (32 - start.startStep) + s.currentStep + 1 // Wrap around support for 32 steps

        const newNote: PianoRollNote = {
            id: `live-${midi}-${start.startStep}-${Date.now()}`,
            midi,
            startStep: start.startStep % 32,
            lengthSteps: Math.max(1, length),
            velocity: 0.8
        }

        const newRecordingNotes = { ...s.recordingNotes }
        delete newRecordingNotes[midi]

        return {
            pianoRollNotes: [...s.pianoRollNotes, newNote],
            recordingNotes: newRecordingNotes
        }
    }),

    clearPianoRoll: () => set({ pianoRollNotes: [] }),

    setPianoRollLoopRegion: (start, end, active) => set({
        pianoRollLoopStart: start,
        pianoRollLoopEnd: end,
        pianoRollLoopActive: active
    }),

    setSamplerPad: (id, pad) => set((s) => ({
        samplerPads: s.samplerPads.map(p => p.id === id ? { ...p, ...pad } : p)
    })),

    togglePadLoop: (id) => set((s) => ({
        samplerPads: s.samplerPads.map(p => p.id === id ? { ...p, loopEnabled: !p.loopEnabled } : p)
    })),

    updateSynthParam: (key, value) => set((s) => ({
        synthParams: { ...s.synthParams, [key]: value }
    })),

    setPatternIdx: (idx) => set((s) => {
        // Save current pattern before switching
        const sPatterns = [...s.samplerPatterns]
        const dPatterns = [...s.drumPatterns]
        sPatterns[s.currentPatternIdx] = s.samplerPattern
        dPatterns[s.currentPatternIdx] = s.drumPattern
        
        return {
            currentPatternIdx: idx,
            samplerPattern: sPatterns[idx],
            drumPattern: dPatterns[idx],
            samplerPatterns: sPatterns,
            drumPatterns: dPatterns
        }
    }),

    toggleSamplerStep: (padId, step) => set((s) => {
        const pattern = { ...s.samplerPattern }
        const row = [...(pattern[padId] || Array(16).fill(false))]
        row[step] = !row[step]
        pattern[padId] = row
        
        // SYNC with master slots
        const sPatterns = [...s.samplerPatterns]
        sPatterns[s.currentPatternIdx] = pattern
        
        return { samplerPattern: pattern, samplerPatterns: sPatterns }
    }),

    clearSamplerPattern: () => set((s) => {
        const p: DrumPattern = {}
        for (let i = 0; i < 8; i++) p[i] = Array(16).fill(false)
        
        const sPatterns = [...s.samplerPatterns]
        sPatterns[s.currentPatternIdx] = p
        
        return { samplerPattern: p, samplerPatterns: sPatterns }
    }),

    advanceArranger: (step: number) => set((s) => {
        if (!s.isArrangerMode || s.samplerArranger.length === 0) return {}
        if (step !== 15) return {}

        const arrStep = s.arrangerStep
        const arrItem = s.samplerArranger[arrStep]
        if (!arrItem) return {}

        const nextRepeat = s.arrangerRepeatCount + 1
        if (nextRepeat >= arrItem.repeats) {
            const nextStep = (arrStep + 1) % s.samplerArranger.length
            return { arrangerStep: nextStep, arrangerRepeatCount: 0 }
        } else {
            return { arrangerRepeatCount: nextRepeat }
        }
    }),

    toggleArrangerMode: (active) => set({ isArrangerMode: active, arrangerStep: 0, arrangerRepeatCount: 0 }),
    
    addArrangerStep: (sIdx, dIdx, repeats) => set((s) => ({
        samplerArranger: [...s.samplerArranger, { samplerIdx: sIdx, drumIdx: dIdx, repeats }]
    })),

    removeArrangerStep: (idx) => set((s) => ({
        samplerArranger: s.samplerArranger.filter((_, i) => i !== idx)
    })),

    clearArranger: () => set({ samplerArranger: [], arrangerStep: 0, arrangerRepeatCount: 0 }),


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

    setMetalSubGenre: (g) => set({ metalSubGenre: g }),
    setMetalGuitarHeat: (v) => set({ metalGuitarHeat: v }),
    setMetalVocalMode: (m) => set({ metalVocalMode: m }),
    setMetalRitualActive: (v) => set({ metalRitualActive: v }),
    setMetalSessionDuration: (v) => set({ metalSessionDuration: v }),
    setMetalRiffType: (t) => set({ metalRiffType: t }),
    setMetalGuitarHunting: (v) => set({ metalGuitarHunting: v }),
    setMetalGuitarShred: (v) => set({ metalGuitarShred: v }),
    setMetalVocalGender: (v) => set({ metalVocalGender: v }),

    toggleMetalStep: (row, step) => set((s) => {
        const pattern = { ...s.metalPattern }
        const arr = [...pattern[row]]
        arr[step] = !arr[step]
        pattern[row] = arr
        return { metalPattern: pattern }
    }),

    clearMetalPattern: (row) => set((s) => {
        const pattern = { ...s.metalPattern }
        if (row) { pattern[row] = Array(16).fill(false) }
        else { for (const r of Object.keys(pattern)) pattern[r] = Array(16).fill(false) }
        return { metalPattern: pattern }
    }),

    randomizeMetalPattern: () => set((s) => {
        const pattern = { ...s.metalPattern }
        for (const row of Object.keys(pattern)) {
            pattern[row] = Array(16).fill(false).map(() => Math.random() > 0.8)
        }
        return { metalPattern: pattern }
    }),

    toggleMetalRowRepeat: (row) => set((s) => ({
        metalRowRepeat: { ...s.metalRowRepeat, [row]: !s.metalRowRepeat[row] }
    })),

    setMetalLoopRange: (start, end) => set({ metalLoopStart: start, metalLoopEnd: end }),
    setMetalLoopActive: (active) => set({ metalLoopActive: active }),
    setMetalVoxSample: (style, buffer) => set((s) => ({
        metalVoxSamples: { ...s.metalVoxSamples, [style]: buffer }
    })),
    setMetalExtVocalBuffer: (buffer) => set({ metalExtVocalBuffer: buffer }),
    setMetalExtVocalLoop: (loop) => set({ metalExtVocalLoop: loop }),
    setMetalVocalIsolationProfile: (p) => set({ metalVocalIsolationProfile: p }),
    setMetalVocalIsolationProgress: (v) => set({ metalVocalIsolationProgress: v }),
    setMetalDualVocalActive: (v) => set({ metalDualVocalActive: v }),
    setMetalIsExporting: (v) => set({ metalIsExporting: v }),
    setMetalExportProgress: (v) => set((s) => ({
        metalExportProgress: typeof v === 'function' ? v(s.metalExportProgress) : v
    })),
    setMetalGuitarSustain: (v) => set({ metalGuitarSustain: v }),
    applyMetalPreset: (p) => set((s) => {
        switch (p) {
            case 'gilded':
                return { 
                    bpm: 45, metalSubGenre: 'doom', metalGuitarHeat: 0.85, 
                    metalGuitarHunting: true, metalGuitarShred: false, metalGuitarSustain: true 
                }
            case 'earthquake':
                return { 
                    bpm: 40, metalSubGenre: 'sludge', metalGuitarHeat: 1.0, 
                    metalGuitarHunting: true, metalGuitarShred: false, metalGuitarSustain: true 
                }
            case 'funeral':
                return { 
                    bpm: 35, metalSubGenre: 'doom', metalGuitarHeat: 0.7, 
                    metalGuitarHunting: true, metalGuitarShred: false, metalGuitarSustain: true 
                }
            case 'shredder':
                return { 
                    bpm: 180, metalSubGenre: 'death', metalGuitarHeat: 0.9, 
                    metalGuitarHunting: false, metalGuitarShred: true, metalGuitarSustain: false 
                }
            default: return {}
        }
    }),
}))
