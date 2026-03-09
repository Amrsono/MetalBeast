// Header.tsx – Transport bar: BPM, play/stop, record, global controls

import { useEffect, useRef } from 'react'
import { useAppStore } from '../../store/useAppStore'
import { Clock } from '../../audio/Clock'
import { DrumSynth, DrumType } from '../../audio/DrumSynth'
import { Synth } from '../../audio/Synth'
import { Recorder } from '../../audio/Recorder'
import { AudioEngine } from '../../audio/AudioEngine'
import { VUMeter } from '../shared/VUMeter'

const clock = new Clock()
const drumSynth = new DrumSynth()
let synthInstance: Synth | null = null
let recorder: Recorder | null = null

export { clock, drumSynth }
export function getSynth() {
    if (!synthInstance) synthInstance = new Synth()
    return synthInstance
}

export function Header() {
    const {
        isPlaying, setIsPlaying, isRecording, setIsRecording,
        bpm, setBpm, setCurrentStep, drumPattern, drumVolumes, synthParams,
        pianoRollNotes, mixerChannels, masterVolume, setMasterVolume, activePanel, setActivePanel,
    } = useAppStore()

    const bpmRef = useRef(bpm)
    bpmRef.current = bpm

    useEffect(() => {
        clock.setBPM(bpm)
        AudioEngine.getInstance().setMasterVolume(masterVolume)
    }, [bpm, masterVolume])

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
        clock.clearCallbacks()
        clock.onStep((step, time) => {
            setCurrentStep(step)
            // Trigger drums
            const rows: DrumType[] = ['kick', 'snare', 'hihat', 'clap', 'tom']
            rows.forEach(row => {
                if (drumPattern[row]?.[step]) {
                    drumSynth.trigger(row, time, drumVolumes[row as keyof typeof drumVolumes])
                }
            })
            // Trigger piano roll notes
            const synth = getSynth()
            pianoRollNotes.forEach(note => {
                if (note.startStep === step) {
                    const stepDur = 60 / bpmRef.current / 4
                    synth.noteOnOff(note.midi, note.velocity, note.lengthSteps * stepDur)
                }
            })
        })
    }, [drumPattern, drumVolumes, pianoRollNotes, setCurrentStep])

    const handlePlayStop = () => {
        AudioEngine.getInstance().resume()
        if (isPlaying) {
            clock.stop()
            setIsPlaying(false)
            setCurrentStep(0)
        } else {
            clock.start()
            setIsPlaying(true)
        }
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

    const panels: Array<AppState['activePanel']> = ['sequencer', 'pianoroll', 'synth', 'sampler', 'mixer', 'dj', 'effects']
    type AppState = ReturnType<typeof useAppStore.getState>

    return (
        <header className="flex items-center gap-3 px-4 py-2 bg-darkest border-b border-border" style={{ height: 64 }}>
            {/* Logo */}
            <div className="flex items-center gap-2 mr-4">
                <div className="text-2xl font-bold tracking-widest" style={{ color: '#00d4ff', textShadow: '0 0 20px #00d4ff88', fontFamily: 'Space Mono' }}>
                    BEAST
                </div>
                <div className="text-xs text-text-muted font-mono">DAW v1.0</div>
            </div>

            {/* Transport */}
            <div className="flex items-center gap-2">
                <button
                    id="btn-play"
                    onClick={handlePlayStop}
                    className={`btn-neon ${isPlaying ? 'active' : ''}`}
                    style={{ width: 48, fontSize: 16 }}
                >
                    {isPlaying ? '⏹' : '▶'}
                </button>
                <button
                    id="btn-record"
                    onClick={handleRecord}
                    className={`btn-neon btn-red ${isRecording ? 'active recording-blink' : ''}`}
                    style={{ width: 40 }}
                >
                    ⏺
                </button>
            </div>

            {/* BPM */}
            <div className="flex items-center gap-2 mx-2">
                <span className="text-xs text-text-muted font-mono">BPM</span>
                <input
                    id="bpm-input"
                    type="number"
                    min={40}
                    max={240}
                    value={bpm}
                    onChange={e => setBpm(Number(e.target.value))}
                    className="w-16 text-center font-mono text-sm rounded px-1 py-0.5"
                    style={{ background: '#1a1a26', border: '1px solid #2d2d4a', color: '#00d4ff' }}
                />
                <div className="flex flex-col gap-0.5">
                    <button onClick={() => setBpm(bpm + 1)} className="text-text-muted hover:text-white leading-none text-xs px-1">▲</button>
                    <button onClick={() => setBpm(bpm - 1)} className="text-text-muted hover:text-white leading-none text-xs px-1">▼</button>
                </div>
            </div>

            {/* Master volume */}
            <div className="flex items-center gap-2 mx-2">
                <span className="text-xs text-text-muted font-mono">VOL</span>
                <input
                    type="range" min={0} max={1} step={0.01} value={masterVolume}
                    onChange={e => setMasterVolume(Number(e.target.value))}
                    className="w-20 accent-cyan-400"
                    style={{ accentColor: '#00d4ff' }}
                />
                <span className="text-xs font-mono text-text-muted w-8">{Math.round(masterVolume * 100)}%</span>
            </div>

            {/* VU Meter */}
            <div className="flex-1 max-w-xs mx-2">
                <VUMeter height={40} />
            </div>

            {/* Panel switcher */}
            <nav className="flex items-center gap-1 ml-auto">
                {(['sequencer', 'pianoroll', 'synth', 'sampler', 'mixer', 'dj', 'effects'] as const).map(p => (
                    <button
                        key={p}
                        id={`nav-${p}`}
                        onClick={() => setActivePanel(p)}
                        className={`btn-neon ${activePanel === p ? 'active' : ''}`}
                        style={{ fontSize: 9, padding: '4px 8px', letterSpacing: 0.5 }}
                    >
                        {p === 'sequencer' ? 'SEQ' : p === 'pianoroll' ? 'ROLL' : p === 'synth' ? 'SYNTH' : p === 'sampler' ? 'SMPL' : p === 'mixer' ? 'MIX' : p === 'dj' ? 'DJ' : 'FX'}
                    </button>
                ))}
            </nav>
        </header>
    )
}
