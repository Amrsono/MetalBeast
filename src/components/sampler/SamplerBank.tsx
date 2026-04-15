// SamplerBank.tsx – 8-pad sampler with drag-and-drop WAV loading + 20 Pattern Arranger

import { useState, useRef } from 'react'
import { useAppStore } from '../../store/useAppStore'
import { Sampler } from '../../audio/Sampler'
import { AudioEngine } from '../../audio/AudioEngine'

export const sampler = new Sampler()
export const loadedBuffers = new Map<number, AudioBuffer>()
export const getSampler = () => sampler

export function SamplerBank() {
    const { 
        samplerPads, setSamplerPad, 
        samplerPattern, toggleSamplerStep, clearSamplerPattern,
        currentStep, isPlaying, setIsPlaying,
        currentPatternIdx, setPatternIdx,
        isArrangerMode, toggleArrangerMode,
        samplerArranger, addArrangerStep, removeArrangerStep, clearArranger,
        arrangerStep, arrangerRepeatCount,
        togglePadLoop
    } = useAppStore()
    
    const resetSong = () => {
        useAppStore.setState({ arrangerStep: 0, arrangerRepeatCount: 0, currentStep: 0 })
    }
    
    const [draggingOver, setDraggingOver] = useState<number | null>(null)
    const [activePad, setActivePad] = useState<number | null>(null)
    const fileInputRef = useRef<HTMLInputElement>(null)
    const [clickPadId, setClickPadId] = useState<number | null>(null)

    const handleDrop = async (e: React.DragEvent, id: number) => {
        e.preventDefault()
        setDraggingOver(null)
        const file = e.dataTransfer.files[0]
        if (!file) return
        AudioEngine.getInstance().resume()
        try {
            const buf = await sampler.loadFile(file)
            loadedBuffers.set(id, buf)
            setSamplerPad(id, { name: file.name.replace('.wav', '').replace('.mp3', '').slice(0, 12), buffer: buf })
        } catch {
            console.error('Failed to load sample')
        }
    }

    const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>, id: number) => {
        const file = e.target.files?.[0]
        if (!file) return
        AudioEngine.getInstance().resume()
        const buf = await sampler.loadFile(file)
        loadedBuffers.set(id, buf)
        setSamplerPad(id, { name: file.name.replace('.wav', '').slice(0, 12), buffer: buf })
    }

    const triggerPad = (id: number) => {
        AudioEngine.getInstance().resume()
        const buf = loadedBuffers.get(id)
        const pad = samplerPads.find(p => p.id === id)
        if (!buf || !pad) return
        setActivePad(id)
        sampler.trigger(buf, pad.volume, pad.pitch, undefined, pad.loopEnabled)
        setTimeout(() => setActivePad(null), 150)
    }

    return (
        <div className="panel-card p-4 flex flex-col gap-6 overflow-y-auto" style={{ maxHeight: '85vh' }}>
            {/* Top Half: Pads */}
            <div className="flex flex-col gap-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-xs font-bold tracking-widest text-text-muted uppercase">Sample Performance Pads</h2>
                    <span className="text-xs text-text-muted font-mono">DRAG & DROP .WAV / .MP3</span>
                </div>

                <div className="grid grid-cols-4 gap-3">
                    {samplerPads.map(pad => (
                        <div key={pad.id} className="flex flex-col gap-2">
                            <button
                                id={`pad-${pad.id}`}
                                onClick={() => triggerPad(pad.id)}
                                onDrop={(e) => handleDrop(e, pad.id)}
                                onDragOver={(e) => { e.preventDefault(); setDraggingOver(pad.id) }}
                                onDragLeave={() => setDraggingOver(null)}
                                className="relative rounded-lg flex flex-col items-center justify-center transition-all cursor-pointer"
                                style={{
                                    height: 90,
                                    background: activePad === pad.id
                                        ? pad.color
                                        : draggingOver === pad.id
                                            ? `${pad.color}33`
                                            : pad.buffer ? `${pad.color}22` : '#1a1a26',
                                    border: `2px solid ${draggingOver === pad.id ? pad.color : pad.buffer ? `${pad.color}88` : '#2d2d4a'}`,
                                    boxShadow: activePad === pad.id ? `0 0 24px ${pad.color}88` : pad.buffer ? `0 0 8px ${pad.color}33` : 'none',
                                    transform: activePad === pad.id ? 'scale(0.95)' : 'scale(1)',
                                }}
                            >
                                {draggingOver === pad.id ? (
                                    <span className="text-2xl">⬇</span>
                                ) : pad.buffer ? (
                                    <>
                                        <WaveformMini color={pad.color} />
                                        <span className="text-xs font-mono font-bold mt-1 px-1 text-center leading-tight truncate w-full"
                                            style={{ color: pad.color, fontSize: 9 }}>
                                            {pad.name}
                                        </span>
                                    </>
                                ) : (
                                    <>
                                        <span style={{ color: '#2d2d4a', fontSize: 24 }}>+</span>
                                        <span className="text-xs font-mono text-text-dim mt-1" style={{ fontSize: 8 }}>DROP FILE</span>
                                    </>
                                )}
                            </button>

                            {/* Pad controls */}
                            <div className="flex items-center gap-1">
                                <span className="text-xs font-mono" style={{ color: pad.color, fontSize: 8, width: 16 }}>VOL</span>
                                <input type="range" min={0} max={1} step={0.01} value={pad.volume}
                                    onChange={e => setSamplerPad(pad.id, { volume: Number(e.target.value) })}
                                    className="flex-1" style={{ accentColor: pad.color, height: 3 }} />
                            </div>
                            <div className="flex items-center gap-1">
                                <span className="text-xs font-mono" style={{ color: pad.color, fontSize: 8, width: 16 }}>PCH</span>
                                <input type="range" min={0.25} max={4} step={0.01} value={pad.pitch}
                                    onChange={e => setSamplerPad(pad.id, { pitch: Number(e.target.value) })}
                                    className="flex-1" style={{ accentColor: pad.color, height: 3 }} />
                            </div>
                            <div className="flex gap-1">
                                <button
                                    className="flex-1 text-xs font-mono py-0.5 rounded transition-all hover:bg-[#2d2d4a]"
                                    style={{ fontSize: 8, background: '#1a1a26', border: `1px solid ${pad.color}44`, color: pad.color }}
                                    onClick={() => { setClickPadId(pad.id); fileInputRef.current?.click() }}
                                >
                                    LOAD
                                </button>
                                <button
                                    className={`px-2 text-xs rounded border transition-all ${pad.loopEnabled ? 'bg-purple-900 border-purple-400 text-white' : 'border-white/10 text-white/30'}`}
                                    onClick={() => togglePadLoop(pad.id)}
                                    title="Toggle Continuous Loop"
                                    style={{ fontSize: 10 }}
                                >
                                    🔁
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Middle: Pattern Selector (20 Slots) */}
            <div className="flex flex-col gap-2 border-t border-white/5 pt-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-xs font-bold tracking-widest text-text-muted uppercase">Forge Patterns (20 Slots)</h2>
                    <span className="text-[9px] font-mono text-text-dim">SCROLL TO VIEW ALL</span>
                </div>
                <div className="flex gap-1 overflow-x-auto pb-2 no-scrollbar">
                    {Array.from({ length: 20 }, (_, i) => (
                        <button
                            key={i}
                            onClick={() => setPatternIdx(i)}
                            className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center font-mono border transition-all ${
                                currentPatternIdx === i 
                                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-400 shadow-[0_0_10px_rgba(34,211,238,0.3)]' 
                                : 'bg-[#1a1a26] border-white/10 text-white/30 hover:border-white/20'
                            }`}
                        >
                            {i + 1}
                        </button>
                    ))}
                </div>
            </div>

            {/* Bottom: Sample Sequencer */}
            <div className="flex flex-col gap-3 border-t border-white/5 pt-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-xs font-bold tracking-widest text-text-muted uppercase">
                        {isArrangerMode ? `Arranger Playback: Step ${arrangerStep + 1}` : `Editing Pattern ${currentPatternIdx + 1}`}
                    </h2>
                    <div className="flex gap-2">
                        <button 
                            className={`btn-neon ${isPlaying ? 'btn-red active' : 'btn-green shadow-[0_0_15px_rgba(16,185,129,0.3)]'}`} 
                            style={{ fontSize: 10, padding: '8px 20px' }}
                            onClick={() => setIsPlaying(!isPlaying)}
                        >
                            {isPlaying ? '■ STOP' : '▶ PLAY ARRANGEMENT'}
                        </button>
                        <button className="btn-neon" style={{ fontSize: 9 }} onClick={resetSong}>RESET SONG</button>
                        <button 
                            className={`btn-neon ${isArrangerMode ? 'active' : ''}`} 
                            style={{ fontSize: 10 }} 
                            onClick={() => toggleArrangerMode(!isArrangerMode)}
                        >
                            {isArrangerMode ? 'ARRANGER: ON' : 'ARRANGER: OFF'}
                        </button>
                        <button className="btn-neon btn-red" style={{ fontSize: 9 }} onClick={clearSamplerPattern}>CLEAR GRID</button>
                    </div>
                </div>

                <div className="flex flex-col gap-1.5">
                    {samplerPads.map(pad => (
                        <div key={pad.id} className="flex items-center gap-1">
                            <div className="w-20 flex items-center gap-1">
                                <button 
                                    onClick={() => togglePadLoop(pad.id)}
                                    className={`w-4 h-4 rounded text-[8px] flex items-center justify-center border ${pad.loopEnabled ? 'border-cyan-400 text-cyan-400 shadow-[0_0_5px_rgba(34,211,238,0.5)]' : 'border-white/10 text-white/20'}`}
                                >
                                    🔁
                                </button>
                                <span className="text-xs font-bold font-mono truncate flex-1" style={{ fontSize: 8, color: pad.color }}>
                                    {pad.name.slice(0, 10)}
                                </span>
                            </div>
                            <div className="flex-1 flex gap-1">
                                {Array.from({ length: 16 }, (_, step) => (
                                    <button
                                        key={step}
                                        onClick={() => toggleSamplerStep(pad.id, step)}
                                        className={`
                                            flex-1 rounded transition-all duration-75
                                            ${samplerPattern[pad.id]?.[step] ? '' : 'step-off'}
                                            ${isPlaying && currentStep === step ? 'step-current' : ''}
                                            ${step % 4 === 0 ? 'ml-0.5' : ''}
                                        `}
                                        style={{ 
                                            height: 24, 
                                            minWidth: 0,
                                            background: samplerPattern[pad.id]?.[step] ? pad.color : undefined,
                                            boxShadow: samplerPattern[pad.id]?.[step] ? `0 0 8px ${pad.color}66` : 'none'
                                        }}
                                    />
                                ))}
                            </div>
                        </div>
                    ))}
                </div>
            </div>

            {/* Song Arranger Timeline */}
            <div className="flex flex-col gap-3 border-t border-white/5 pt-4 pb-4">
                <div className="flex items-center justify-between">
                    <h2 className="text-xs font-bold tracking-widest text-text-muted uppercase">Song Order Arranger</h2>
                    <button 
                        className="btn-neon" 
                        style={{ fontSize: 9 }}
                        onClick={() => addArrangerStep(currentPatternIdx, currentPatternIdx, 1)}
                    >
                        ADD CURRENT PATTERN
                    </button>
                </div>

                <div className="flex gap-2 overflow-x-auto pb-4 no-scrollbar min-h-[80px] bg-black/20 rounded-xl p-3 border border-white/5">
                    {samplerArranger.length === 0 ? (
                        <div className="flex-1 flex items-center justify-center text-text-dim text-xs font-mono">
                            Timeline empty. Add patterns to compose your song.
                        </div>
                    ) : (
                        samplerArranger.map((item, idx) => (
                            <div 
                                key={idx} 
                                className={`flex-shrink-0 w-32 rounded-lg border p-2 flex flex-col gap-1 transition-all relative ${
                                    isArrangerMode && arrangerStep === idx ? 'bg-cyan-500/10 border-cyan-400 shadow-[0_0_15px_rgba(34,211,238,0.2)]' : 'bg-[#1a1a26] border-white/10'
                                }`}
                            >
                                <div className="flex items-center justify-between">
                                    <span className="text-[10px] font-bold text-cyan-400">P{item.samplerIdx + 1}</span>
                                    <button onClick={() => removeArrangerStep(idx)} className="text-red-500 hover:text-red-400 text-xs">×</button>
                                </div>
                                <div className="flex items-center gap-2 mt-1">
                                    <span className="text-[9px] text-text-dim lowercase">Repeats:</span>
                                    <input 
                                        type="number" 
                                        min="1" 
                                        max="64"
                                        value={item.repeats}
                                        onChange={(e) => {
                                            const val = parseInt(e.target.value) || 1
                                            const newArranger = [...samplerArranger]
                                            newArranger[idx] = { ...newArranger[idx], repeats: val }
                                            useAppStore.setState({ samplerArranger: newArranger })
                                        }}
                                        className="bg-black/40 border border-white/10 rounded w-10 text-[10px] text-center text-white outline-none"
                                    />
                                </div>
                                {isArrangerMode && arrangerStep === idx && (
                                    <div className="absolute -bottom-1 left-0 h-0.5 bg-cyan-400 transition-all" style={{ width: `${((arrangerRepeatCount * 16 + currentStep) / (item.repeats * 16)) * 100}%` }} />
                                )}
                            </div>
                        ))
                    )}
                </div>
            </div>

            <input
                ref={fileInputRef}
                type="file"
                accept=".wav,.mp3,.ogg"
                className="hidden"
                onChange={e => clickPadId !== null && handleFileSelect(e, clickPadId)}
            />
        </div>
    )
}

function WaveformMini({ color }: { color: string }) {
    const points = Array.from({ length: 20 }, (_, i) => {
        const y = 20 + (Math.sin(i * 0.8) * 10 + Math.random() * 8)
        return `${i * 3},${y}`
    }).join(' ')
    return (
        <svg width={60} height={30} viewBox="0 0 60 40">
            <polyline points={points} fill="none" stroke={color} strokeWidth={1.5}
                style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
        </svg>
    )
}
