// Header.tsx – Transport bar: BPM, play/stop, record, global controls

import { useEffect, useRef } from 'react'
import { useAppStore, MetalRow } from '../../store/useAppStore'
import { Clock } from '../../audio/Clock'
import { DrumSynth, DrumType } from '../../audio/DrumSynth'
import { Synth } from '../../audio/Synth'
import { Recorder } from '../../audio/Recorder'
import { AudioEngine } from '../../audio/AudioEngine'
import { MetalSynth } from '../../audio/MetalSynth'
import { MetalDrums } from '../../audio/MetalDrums'
import { VocalProcessor } from '../../audio/VocalProcessor'
import { MetalLogic } from '../../audio/MetalLogic'
import { VUMeter } from '../shared/VUMeter'
import { getSampler, loadedBuffers } from '../sampler/SamplerBank'

const clock = new Clock()
const drumSynth = new DrumSynth()
let synthInstance: Synth | null = null
let recorder: Recorder | null = null

// Metal singletons
let metalSynth: MetalSynth | null = null
let metalDrums: MetalDrums | null = null
let vocalProcessor: VocalProcessor | null = null
let metalLogic: MetalLogic | null = null

export { clock, drumSynth }
export function getSynth() {
    if (!synthInstance) synthInstance = new Synth()
    return synthInstance
}

export function getMetalEngines() {
    if (!metalSynth) metalSynth = new MetalSynth()
    if (!metalDrums) metalDrums = new MetalDrums()
    if (!vocalProcessor) vocalProcessor = new VocalProcessor()
    if (!metalLogic) metalLogic = new MetalLogic(metalSynth, metalDrums, vocalProcessor)
    return { metalSynth, metalDrums, vocalProcessor, metalLogic }
}

export function Header() {
    // Selectors to prevent re-renders on every pattern change
    const isPlaying = useAppStore(s => s.isPlaying)
    const setIsPlaying = useAppStore(s => s.setIsPlaying)
    const isRecording = useAppStore(s => s.isRecording)
    const setIsRecording = useAppStore(s => s.setIsRecording)
    const bpm = useAppStore(s => s.bpm)
    const setBpm = useAppStore(s => s.setBpm)
    const setCurrentStep = useAppStore(s => s.setCurrentStep)
    const drumVolumes = useAppStore(s => s.drumVolumes)
    const synthParams = useAppStore(s => s.synthParams)
    const mixerChannels = useAppStore(s => s.mixerChannels)
    const masterVolume = useAppStore(s => s.masterVolume)
    const setMasterVolume = useAppStore(s => s.setMasterVolume)
    const activePanel = useAppStore(s => s.activePanel)
    const setActivePanel = useAppStore(s => s.setActivePanel)
    const metalPattern = useAppStore(s => s.metalPattern)
    const metalRowRepeat = useAppStore(s => s.metalRowRepeat)
    const metalSubGenre = useAppStore(s => s.metalSubGenre)
    const metalGuitarHeat = useAppStore(s => s.metalGuitarHeat)
    const metalVoxSamples = useAppStore(s => s.metalVoxSamples)
    const metalExtVocalBuffer = useAppStore(s => s.metalExtVocalBuffer)
    const metalExtVocalLoop = useAppStore(s => s.metalExtVocalLoop)
    const metalGuitarSustain = useAppStore(s => s.metalGuitarSustain)
    const metalLoopActive = useAppStore(s => s.metalLoopActive)
    const metalLoopStart = useAppStore(s => s.metalLoopStart)
    const metalLoopEnd = useAppStore(s => s.metalLoopEnd)
    const pianoRollLoopActive = useAppStore(s => s.pianoRollLoopActive)
    const pianoRollLoopStart = useAppStore(s => s.pianoRollLoopStart)
    const pianoRollLoopEnd = useAppStore(s => s.pianoRollLoopEnd)

    const bpmRef = useRef(bpm)
    bpmRef.current = bpm

    useEffect(() => {
        clock.setBPM(bpm)
        AudioEngine.getInstance().setMasterVolume(masterVolume)
    }, [bpm, masterVolume])

    useEffect(() => {
        if (isPlaying) {
            AudioEngine.getInstance().resume()
            clock.start()
        } else {
            clock.stop()
        }
    }, [isPlaying])

    useEffect(() => {
        const engine = AudioEngine.getInstance()
        mixerChannels.forEach(ch => {
            engine.updateChannel(ch.id, ch.volume, ch.pan, ch.muted)
        })
    }, [mixerChannels])

    useEffect(() => {
        const synth = getSynth()
        synth.updateParams(synthParams)
    }, [synthParams])

    useEffect(() => {
        if (activePanel === 'pianoroll') {
            clock.totalSteps = 32
            clock.setLoopRegion(pianoRollLoopStart, pianoRollLoopEnd, pianoRollLoopActive)
        } else if (activePanel === 'metal') {
            clock.totalSteps = 16
            clock.setLoopRegion(metalLoopStart, metalLoopEnd, metalLoopActive)
        } else {
            clock.totalSteps = 16
            clock.setLoopRegion(0, 15, false)
        }
    }, [activePanel, metalLoopActive, metalLoopStart, metalLoopEnd, pianoRollLoopActive, pianoRollLoopStart, pianoRollLoopEnd])

    useEffect(() => {
        clock.clearCallbacks()
        clock.onStep((step, time) => {
            try {
                const state = useAppStore.getState()
                
                // 1. ARRANGER PROGRESSION
                let activeSamplerPattern = state.samplerPattern
                let activeDrumPattern = state.drumPattern

                if (state.isArrangerMode && state.samplerArranger.length > 0) {
                    const arrStep = state.arrangerStep
                    const arrItem = state.samplerArranger[arrStep]
                    
                    if (arrItem) {
                        activeSamplerPattern = state.samplerPatterns[arrItem.samplerIdx] || state.samplerPattern
                        activeDrumPattern = state.drumPatterns[arrItem.drumIdx] || state.drumPattern
                        
                        // Switch patterns and repeat count atomically
                        if (step === 15) {
                            state.advanceArranger(step)
                        }
                    }
                }

                setCurrentStep(step)
                
                // 2. DRUM SEQUENCER
                const drumRows: DrumType[] = ['kick', 'snare', 'hihat', 'clap', 'tom']
                drumRows.forEach(row => {
                    if (activeDrumPattern?.[row]?.[step]) {
                        drumSynth.trigger(row, time, state.drumVolumes[row as keyof typeof state.drumVolumes] || 0.8)
                    }
                })

                // 3. PIANO ROLL notes
                state.pianoRollNotes.forEach(note => {
                    if (note.startStep === step) {
                        const synth = getSynth()
                        const stepDur = 60 / bpmRef.current / 4
                        synth.noteOnOff(note.midi, note.velocity, note.lengthSteps * stepDur)
                    }
                })

                // 4. SAMPLER PADS
                const sampler = getSampler()
                for (let i = 0; i < 8; i++) {
                    if (activeSamplerPattern?.[i]?.[step % 16]) {
                        // Avoid machine-gun triggers for long highlighted blocks
                        const prevStep = (step - 1 + 16) % 16
                        const isNewBlock = !activeSamplerPattern[i]?.[prevStep]
                        
                        if (isNewBlock || step === 0) {
                            const buf = loadedBuffers.get(i)
                            const pad = state.samplerPads.find(p => p.id === i)
                            if (buf && pad) {
                                sampler.trigger(buf, pad.volume, pad.pitch, time, pad.loopEnabled)
                            }
                        }
                    }
                }

                // 5. METAL PROCEDURAL ENGINE
                if (state.metalRitualActive) {
                    const { metalLogic } = getMetalEngines()
                    const config = {
                        subGenre: state.metalSubGenre,
                        durationMins: state.metalSessionDuration,
                        bpm: bpmRef.current,
                        riffType: state.metalRiffType
                    }
                    const timeSync = AudioEngine.getInstance().ctx.currentTime + (time - AudioEngine.getInstance().ctx.currentTime)
                    metalLogic.generateStep(step, config, timeSync)
                }

                // 6. METAL SEQUENCER
                if (metalPattern) {
                    const { metalSynth, metalDrums, vocalProcessor } = getMetalEngines()
                    const timeSync = AudioEngine.getInstance().ctx.currentTime + (time - AudioEngine.getInstance().ctx.currentTime)

                    const isTrigger = (rowIdx: string) => {
                        const patternVal = metalPattern[rowIdx as MetalRow]?.[step]
                        const repeatVal = metalRowRepeat[rowIdx as MetalRow]
                        if (patternVal) return true
                        if (!repeatVal) return false
                        
                        if (metalSubGenre === 'doom' || metalSubGenre === 'sludge') {
                            return step === 0 
                        }
                        return (['tremolo', 'solo', 'kick'].includes(rowIdx)) ? true : step % 2 === 0 
                    }

                    if (isTrigger('chug')) metalSynth.guitarOn(36, metalSubGenre as any, metalGuitarHeat, 0.8, { sustain: metalGuitarSustain })
                    if (isTrigger('tremolo')) metalSynth.guitarOn(36, 'death', metalGuitarHeat, 0.8, { sustain: metalGuitarSustain })
                    if (isTrigger('powerchord')) metalSynth.guitarOn(36, 'doom', metalGuitarHeat, 0.8, { sustain: metalGuitarSustain, hunting: true })
                    if (isTrigger('solo')) {
                        const soloNotes = [60, 63, 65, 67]
                        metalSynth.guitarOn(soloNotes[step % 4], metalSubGenre as any, metalGuitarHeat, 0.8, { shred: true })
                    }
                    if (isTrigger('ext_vox')) {
                        vocalProcessor.stopVocal('ext_vox')
                        vocalProcessor.triggerVocal('ext_vox', timeSync, metalExtVocalBuffer)
                    }
                    if (isTrigger('kick')) metalDrums.trigger('kick', metalSubGenre === 'black' ? 'death' : metalSubGenre, timeSync, 1.0)
                    if (isTrigger('snare')) metalDrums.trigger('snare', metalSubGenre === 'black' ? 'death' : metalSubGenre, timeSync, 0.9)
                    
                    const voxStyles = ['v_m_growl', 'v_m_demonic', 'v_m_harsh', 'v_m_clean', 'v_f_growl', 'v_f_clean', 'v_f_angelic', 'v_f_operatic', 'v_f_symphonic']
                    voxStyles.forEach(style => {
                        if (isTrigger(style)) vocalProcessor.triggerVocal(style, timeSync, metalVoxSamples[style])
                    })

                    if (isTrigger('bell')) {
                        metalSynth.bellOn(36 + Math.floor(Math.random() * 12))
                    }
                }
            } catch (err) {
                console.warn("DAW Clock Trigger Error:", err)
            }
        })
    }, [setCurrentStep, activePanel, metalLoopActive, metalLoopStart, metalLoopEnd, pianoRollLoopActive, pianoRollLoopStart, pianoRollLoopEnd])

    const handlePlay = () => {
        AudioEngine.getInstance().resume()
        if (!isPlaying) {
            clock.start()
            setIsPlaying(true)
        }
    }

    const handleStop = () => {
        if (isPlaying) {
            clock.stop()
            setIsPlaying(false)
            
            // KILL ALL SOUNDS
            const engines = getMetalEngines()
            engines.metalSynth.allNotesOff()
            engines.vocalProcessor.allNotesOff()
        }
    }

    const handleReset = () => {
        handleStop()
        clock.reset()
        setCurrentStep(clock.getStep())
    }

    const handleRecord = async () => {
        AudioEngine.getInstance().resume()
        if (isRecording) {
            if (recorder) {
                const blob = await recorder.stop()
                recorder.downloadBlob(blob, 'beast-session.webm')
                recorder = null
            }
            setIsRecording(false)
        } else {
            recorder = new Recorder()
            recorder.start()
            setIsRecording(true)
        }
    }

    const panels: Array<AppState['activePanel']> = ['sequencer', 'pianoroll', 'synth', 'sampler', 'mixer', 'dj', 'effects', 'metal']
    type AppState = ReturnType<typeof useAppStore.getState>

    const panelMeta: Record<string, { label: string; icon: string }> = {
        sequencer:  { label: 'SEQ',   icon: '▦' },
        pianoroll:  { label: 'ROLL',  icon: '🎹' },
        synth:      { label: 'SYNTH', icon: '◎' },
        sampler:    { label: 'SMPL',  icon: '▤' },
        mixer:      { label: 'MIX',   icon: '⇅' },
        dj:         { label: 'DJ',    icon: '⟳' },
        effects:    { label: 'FX',    icon: '⬡' },
        metal:      { label: 'METAL', icon: '🤘' },
    }

    return (
        /* ── Outer wrapper: flex-col so transport row + tab row stack ── */
        <header className="flex flex-col w-full bg-darkest border-b border-border" style={{ flexShrink: 0 }}>

            {/* ── ROW 1: Transport ── */}
            <div className="flex items-center gap-2 md:gap-3 px-3 md:px-4 flex-wrap md:flex-nowrap"
                 style={{ minHeight: 52, borderBottom: '1px solid rgba(45,45,74,0.5)' }}>

                {/* Logo */}
                <div className="flex items-center gap-2 mr-2 md:mr-4">
                    <div className="font-bold tracking-widest whitespace-nowrap"
                         style={{ color: '#00d4ff', textShadow: '0 0 20px #00d4ff88', fontFamily: 'Space Mono', fontSize: 'clamp(14px, 2vw, 22px)' }}>
                        BEAST V2
                    </div>
                </div>

                {/* Transport buttons */}
                <div className="flex items-center gap-2">
                    <button onClick={handleReset}
                            className="btn-neon transport-btn"
                            title="Reset to Start"
                            style={{ padding: '8px 12px', fontSize: 16 }}>⏮</button>
                    <button onClick={isPlaying ? handleStop : handlePlay}
                            className={`btn-neon transport-btn ${isPlaying ? 'active' : ''}`}
                            style={{ minWidth: 80 }}>
                        {isPlaying ? '⏹ STOP' : '▶ PLAY'}
                    </button>
                    <button onClick={handleRecord}
                            className={`btn-neon btn-red transport-btn ${isRecording ? 'active recording-blink' : ''}`}
                            style={{ minWidth: 44 }}
                            title="Record">⏺</button>
                </div>

                {/* BPM */}
                <div className="flex items-center gap-2 mx-1 md:mx-2">
                    <span className="text-xs text-text-muted font-mono hidden sm:block">BPM</span>
                    <input
                        id="bpm-input"
                        type="number"
                        min={40}
                        max={240}
                        value={bpm}
                        onChange={e => setBpm(Number(e.target.value))}
                        className="bpm-input-tablet font-mono text-sm rounded px-1 py-0.5"
                        style={{ background: '#1a1a26', border: '1px solid #2d2d4a', color: '#00d4ff', width: 64, textAlign: 'center' }}
                    />
                    <div className="flex flex-col gap-0.5">
                        <button onClick={() => setBpm(bpm + 1)}
                                className="text-text-muted hover:text-white leading-none text-xs px-1"
                                style={{ minHeight: 'auto' }}>▲</button>
                        <button onClick={() => setBpm(bpm - 1)}
                                className="text-text-muted hover:text-white leading-none text-xs px-1"
                                style={{ minHeight: 'auto' }}>▼</button>
                    </div>
                </div>

                {/* Master Volume */}
                <div className="flex items-center gap-2 mx-1 md:mx-2">
                    <span className="text-xs text-text-muted font-mono hidden sm:block">VOL</span>
                    <input
                        type="range" min={0} max={1} step={0.01} value={masterVolume}
                        onChange={e => setMasterVolume(Number(e.target.value))}
                        className="accent-cyan-400"
                        style={{ accentColor: '#00d4ff', width: 'clamp(60px, 8vw, 100px)' }}
                    />
                    <span className="text-xs font-mono text-text-muted w-8">{Math.round(masterVolume * 100)}%</span>
                </div>

                {/* VU Meter — visible on sm and up */}
                <div className="hidden sm:block flex-1 max-w-xs mx-2" style={{ minWidth: 80 }}>
                    <VUMeter height={36} />
                </div>

                {/* ── Mobile-only nav (small screens: original style inline nav) ── */}
                <nav className="flex md:hidden items-center gap-1 ml-auto overflow-x-auto py-1 no-scrollbar">
                    {panels.map(p => (
                        <button
                            key={p}
                            id={`nav-${p}`}
                            onClick={() => setActivePanel(p)}
                            className={`btn-neon whitespace-nowrap ${activePanel === p ? 'active' : ''} ${p === 'metal' ? 'btn-red' : ''}`}
                            style={{
                                fontSize: 9,
                                padding: '4px 8px',
                                letterSpacing: 0.5,
                                minWidth: 'fit-content',
                                borderColor: p === 'metal' ? '#ef444488' : undefined,
                                color: p === 'metal' ? '#ef4444' : undefined,
                                boxShadow: (p === 'metal' && activePanel === p) ? '0 0 20px #ef444466' : undefined
                            }}
                        >
                            {panelMeta[p].label}
                        </button>
                    ))}
                </nav>
            </div>

            {/* ── ROW 2: Tab bar — tablet & desktop only ── */}
            <div className="hidden md:flex items-center tab-bar-nav"
                 style={{ height: 54, background: 'rgba(10,10,15,0.6)' }}>

                {panels.map(p => (
                    <button
                        key={p}
                        id={`nav-${p}`}
                        onClick={() => setActivePanel(p)}
                        className={`tab-pill ${activePanel === p ? 'tab-active' : ''} ${p === 'metal' ? 'tab-metal' : ''}`}
                    >
                        <span className="tab-icon">{panelMeta[p].icon}</span>
                        <span>{panelMeta[p].label}</span>
                    </button>
                ))}

                {/* Divider + subtle right-side info */}
                <div className="ml-auto flex items-center gap-3 pr-4">
                    <div className="w-px h-6 bg-border opacity-40" />
                    <span className="text-xs font-mono text-text-muted opacity-50 hidden lg:block">
                        BEAST DAW v2.0
                    </span>
                </div>
            </div>
        </header>
    )
}
