// SamplerBank.tsx – 8-pad sampler with drag-and-drop WAV loading

import { useState, useRef } from 'react'
import { useAppStore } from '../../store/useAppStore'
import { Sampler } from '../../audio/Sampler'
import { AudioEngine } from '../../audio/AudioEngine'

const sampler = new Sampler()
const loadedBuffers = new Map<number, AudioBuffer>()

export function SamplerBank() {
    const { samplerPads, setSamplerPad } = useAppStore()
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
        sampler.trigger(buf, pad.volume, pad.pitch)
        setTimeout(() => setActivePad(null), 150)
    }

    return (
        <div className="panel-card p-4 flex flex-col gap-4">
            <div className="flex items-center justify-between">
                <h2 className="text-xs font-bold tracking-widest text-text-muted uppercase">Sampler</h2>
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
                                    <span className="text-xs font-mono font-bold mt-1 px-1 text-center leading-tight truncate w-full text-center"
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
                        <button
                            className="text-xs font-mono py-0.5 rounded"
                            style={{ fontSize: 8, background: '#1a1a26', border: `1px solid ${pad.color}44`, color: pad.color }}
                            onClick={() => { setClickPadId(pad.id); fileInputRef.current?.click() }}
                        >
                            LOAD FILE
                        </button>
                    </div>
                ))}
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
