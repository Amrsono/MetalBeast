// PianoRoll.tsx – Piano roll note editor

import { useRef, useState, useCallback } from 'react'
import { useAppStore, PianoRollNote } from '../../store/useAppStore'
import { getSynth } from '../layout/Header'
import { AudioEngine } from '../../audio/AudioEngine'

const TOTAL_STEPS = 32
const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
const BLACK_KEYS = [1, 3, 6, 8, 10]

function midiToName(midi: number) {
    const oct = Math.floor(midi / 12) - 1
    return `${NOTE_NAMES[midi % 12]}${oct}`
}

export function PianoRoll() {
    const { 
        pianoRollNotes, addPianoNote, removePianoNote,
        pianoRollOctave, setPianoRollOctave, 
        startLiveNote, stopLiveNote, clearPianoRoll,
        isRecording,
        pianoRollLoopActive, pianoRollLoopStart, pianoRollLoopEnd, setPianoRollLoopRegion
    } = useAppStore()
    
    const [snapLen, setSnapLen] = useState(1)
    const gridRef = useRef<HTMLDivElement>(null)

    // Display 2 octaves worth of midi notes
    const startMidi = (pianoRollOctave) * 12
    const noteRows = Array.from({ length: 24 }, (_, i) => startMidi + 23 - i)

    const handleNoteOn = (midi: number) => {
        AudioEngine.getInstance().resume()
        getSynth().noteOn(midi, 0.8)
        startLiveNote(midi)
    }

    const handleNoteOff = (midi: number) => {
        getSynth().noteOff(midi)
        stopLiveNote(midi)
    }

    const handleGridClick = useCallback((e: React.MouseEvent, midi: number, step: number) => {
        e.preventDefault()
        AudioEngine.getInstance().resume()
        const existing = pianoRollNotes.find(n => n.midi === midi && n.startStep === step)
        if (existing) {
            removePianoNote(existing.id)
        } else {
            const note: PianoRollNote = {
                id: `${midi}-${step}-${Date.now()}`,
                midi,
                startStep: step,
                lengthSteps: snapLen,
                velocity: 0.8,
            }
            addPianoNote(note)
            getSynth().noteOnOff(midi, 0.8, 0.25)
        }
    }, [pianoRollNotes, addPianoNote, removePianoNote, snapLen])

    const getNote = (midi: number, step: number) =>
        pianoRollNotes.find(n => n.midi === midi && step >= n.startStep && step < n.startStep + n.lengthSteps)

    const isBlack = (midi: number) => BLACK_KEYS.includes(midi % 12)

    return (
        <div className="panel-card p-4 flex flex-col gap-3 overflow-hidden">
            {/* Header */}
            <div className="flex items-center gap-4">
                <div className="flex items-center gap-2">
                    <h2 className="text-xs font-bold tracking-widest text-text-muted uppercase">Piano Roll Editor</h2>
                    {isRecording && (
                        <span className="flex items-center gap-1 text-[8px] bg-red-900/40 text-red-500 border border-red-900 px-1 py-px rounded animate-pulse">
                            <span className="w-1.5 h-1.5 bg-red-500 rounded-full"></span>
                            REC
                        </span>
                    )}
                </div>

                <div className="flex items-center gap-2">
                    <span className="text-xs text-text-muted font-mono">OCTAVE</span>
                    <button onClick={() => setPianoRollOctave(Math.max(1, pianoRollOctave - 1))} className="btn-neon" style={{ padding: '2px 8px', fontSize: 11 }}>-</button>
                    <span className="text-xs font-mono" style={{ color: '#00d4ff', width: 16, textAlign: 'center' }}>{pianoRollOctave}</span>
                    <button onClick={() => setPianoRollOctave(Math.min(8, pianoRollOctave + 1))} className="btn-neon" style={{ padding: '2px 8px', fontSize: 11 }}>+</button>
                </div>

                <div className="flex items-center gap-2">
                    <span className="text-xs text-text-muted font-mono">SNAP</span>
                    {[1, 2, 4].map(s => (
                        <button key={s} onClick={() => setSnapLen(s)}
                            className={`btn-neon ${snapLen === s ? 'active' : ''}`}
                            style={{ fontSize: 9, padding: '2px 8px' }}>
                            {s === 1 ? '1/16' : s === 2 ? '1/8' : '1/4'}
                        </button>
                    ))}
                </div>

                <div className="flex items-center gap-2">
                    <span className="text-xs text-text-muted font-mono">LOOP</span>
                    <button onClick={() => setPianoRollLoopRegion(pianoRollLoopStart, pianoRollLoopEnd, !pianoRollLoopActive)}
                        className={`btn-neon ${pianoRollLoopActive ? 'active' : ''}`}
                        style={{ fontSize: 9, padding: '2px 8px' }}>
                        {pianoRollLoopActive ? 'ON' : 'OFF'}
                    </button>
                </div>

                <div className="flex items-center gap-2 ml-auto">
                    <button onClick={clearPianoRoll} className="btn-neon btn-red" style={{ fontSize: 9, padding: '4px 10px' }}>
                        CLEAR ROLL
                    </button>
                </div>
            </div>

            <div className="flex overflow-hidden" style={{ height: 320 }}>
                {/* Piano keyboard */}
                <div className="flex flex-col" style={{ width: 48, flexShrink: 0 }}>
                    {noteRows.map(midi => (
                        <button
                            key={midi}
                            onPointerDown={() => handleNoteOn(midi)}
                            onPointerUp={() => handleNoteOff(midi)}
                            onMouseLeave={() => handleNoteOff(midi)}
                            className={`flex items-center justify-end pr-1 text-right transition-all ${isBlack(midi) ? 'piano-key-black' : 'piano-key-white'}`}
                            style={{
                                height: `${100 / noteRows.length}%`,
                                fontSize: 7,
                                color: isBlack(midi) ? '#64748b' : '#374151',
                                width: '100%',
                                border: 'none',
                                cursor: 'pointer',
                            }}
                            title={midiToName(midi)}
                        >
                            {midi % 12 === 0 ? <span style={{ fontSize: 7 }}>{midiToName(midi)}</span> : ''}
                        </button>
                    ))}
                </div>

                {/* Grid Container */}
                <div ref={gridRef} className="flex-1 overflow-x-auto" style={{ background: '#0a0a0f' }}>
                    {/* Loop Ruler */}
                    <div className="flex" style={{ width: TOTAL_STEPS * 24, height: 16, background: '#111118', borderBottom: '1px solid #2d2d4a' }}>
                        {Array.from({ length: TOTAL_STEPS }, (_, step) => {
                            const isInLoop = pianoRollLoopActive && step >= pianoRollLoopStart && step <= pianoRollLoopEnd
                            return (
                                <div key={step} 
                                    onClick={() => setPianoRollLoopRegion(step, pianoRollLoopEnd, pianoRollLoopActive)}
                                    onContextMenu={(e) => { e.preventDefault(); setPianoRollLoopRegion(pianoRollLoopStart, step, pianoRollLoopActive) }}
                                    className="cursor-pointer border-r border-border/10 flex items-center justify-center"
                                    style={{ 
                                        width: 24, 
                                        minWidth: 24, 
                                        background: isInLoop ? '#8b5cf633' : 'transparent',
                                        fontSize: 7,
                                        color: step === pianoRollLoopStart ? '#8b5cf6' : step === pianoRollLoopEnd ? '#ec4899' : '#374151'
                                    }}>
                                    {step === pianoRollLoopStart ? 'S' : step === pianoRollLoopEnd ? 'E' : step % 4 === 0 ? step : ''}
                                </div>
                            )
                        })}
                    </div>

                    {/* Matrix Grid */}
                    <div style={{ width: TOTAL_STEPS * 24, height: 'calc(100% - 16px)' }}>
                        {noteRows.map((midi, ri) => (
                            <div key={midi} className="flex" style={{ height: `${100 / noteRows.length}%` }}>
                                {Array.from({ length: TOTAL_STEPS }, (_, step) => {
                                    const note = getNote(midi, step)
                                    const isStart = note?.startStep === step
                                    const isFill = !!note && !isStart
                                    const isBlackRow = isBlack(midi)
                                    const isOutsideLoop = pianoRollLoopActive && (step < pianoRollLoopStart || step > pianoRollLoopEnd)
                                    return (
                                        <div
                                            key={step}
                                            onClick={(e) => handleGridClick(e, midi, step)}
                                            className="border-r border-b cursor-pointer transition-all hover:opacity-80"
                                            style={{
                                                width: 24,
                                                minWidth: 24,
                                                height: '100%',
                                                background: isStart ? '#8b5cf6' : isFill ? '#5b21b6' : isBlackRow ? '#111118' : '#1a1a26',
                                                opacity: isOutsideLoop ? 0.35 : 1,
                                                borderColor: step % 4 === 0 ? '#2d2d4a' : '#161620',
                                                boxShadow: isStart ? '0 0 8px #8b5cf688' : 'none',
                                            }}
                                        />
                                    )
                                })}
                            </div>
                        ))}
                    </div>
                </div>
            </div>
        </div>
    )
}
