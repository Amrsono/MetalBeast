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
    const { pianoRollNotes, addPianoNote, removePianoNote, pianoRollOctave, setPianoRollOctave } = useAppStore()
    const [snapLen, setSnapLen] = useState(1)
    const gridRef = useRef<HTMLDivElement>(null)

    // Display 2 octaves worth of midi notes
    const startMidi = (pianoRollOctave) * 12
    const noteRows = Array.from({ length: 24 }, (_, i) => startMidi + 23 - i)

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

    const handlePianoKeyClick = (midi: number) => {
        AudioEngine.getInstance().resume()
        getSynth().noteOnOff(midi, 0.8, 0.4)
    }

    const getNote = (midi: number, step: number) =>
        pianoRollNotes.find(n => n.midi === midi && step >= n.startStep && step < n.startStep + n.lengthSteps)

    const isBlack = (midi: number) => BLACK_KEYS.includes(midi % 12)

    return (
        <div className="panel-card p-4 flex flex-col gap-3 overflow-hidden">
            {/* Header */}
            <div className="flex items-center gap-4">
                <h2 className="text-xs font-bold tracking-widest text-text-muted uppercase">Piano Roll</h2>
                <div className="flex items-center gap-2">
                    <span className="text-xs text-text-muted font-mono">OCT</span>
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
            </div>

            <div className="flex overflow-hidden" style={{ height: 320 }}>
                {/* Piano keyboard */}
                <div className="flex flex-col" style={{ width: 48, flexShrink: 0 }}>
                    {noteRows.map(midi => (
                        <button
                            key={midi}
                            onClick={() => handlePianoKeyClick(midi)}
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

                {/* Grid */}
                <div ref={gridRef} className="flex-1 overflow-x-auto" style={{ background: '#0a0a0f' }}>
                    <div style={{ width: TOTAL_STEPS * 24, height: '100%' }}>
                        {noteRows.map((midi, ri) => (
                            <div key={midi} className="flex" style={{ height: `${100 / noteRows.length}%` }}>
                                {Array.from({ length: TOTAL_STEPS }, (_, step) => {
                                    const note = getNote(midi, step)
                                    const isStart = note?.startStep === step
                                    const isFill = !!note && !isStart
                                    const isBlackRow = isBlack(midi)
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
                                                borderColor: step % 4 === 0 ? '#2d2d4a' : '#161620',
                                                boxShadow: isStart ? '0 0 8px #8b5cf688' : 'none',
                                                borderRadius: isStart ? '2px 0 0 2px' : 0,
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
