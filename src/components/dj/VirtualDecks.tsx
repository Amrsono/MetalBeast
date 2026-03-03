// VirtualDecks.tsx – Rekordbox/Serato-style DJ decks

import { useRef, useState, useEffect } from 'react'
import { useAppStore } from '../../store/useAppStore'
import { Sampler } from '../../audio/Sampler'
import { AudioEngine } from '../../audio/AudioEngine'

const sampler = new Sampler()

interface DeckState {
    buffer: AudioBuffer | null
    name: string
    playing: boolean
    src: AudioBufferSourceNode | null
    position: number
    startTime: number
    pitch: number
    cues: number[]
}

export function VirtualDecks() {
    const { crossfader, setCrossfader } = useAppStore()
    const [deckA, setDeckA] = useState<DeckState>({ buffer: null, name: 'DECK A', playing: false, src: null, position: 0, startTime: 0, pitch: 1, cues: [] })
    const [deckB, setDeckB] = useState<DeckState>({ buffer: null, name: 'DECK B', playing: false, src: null, position: 0, startTime: 0, pitch: 1, cues: [] })
    const deckARef = useRef(deckA)
    const deckBRef = useRef(deckB)
    deckARef.current = deckA
    deckBRef.current = deckB

    const loadTrack = async (deck: 'A' | 'B', file: File) => {
        AudioEngine.getInstance().resume()
        const buf = await sampler.loadFile(file)
        const setState = deck === 'A' ? setDeckA : setDeckB
        setState(s => ({ ...s, buffer: buf, name: file.name.replace(/\.[^/.]+$/, '').slice(0, 20) }))
    }

    const playDeck = (deck: 'A' | 'B') => {
        const state = deck === 'A' ? deckARef.current : deckBRef.current
        const setState = deck === 'A' ? setDeckA : setDeckB
        if (!state.buffer) return
        const { ctx, masterGain } = AudioEngine.getInstance()
        if (state.src) { try { state.src.stop() } catch { } }
        const src = ctx.createBufferSource()
        src.buffer = state.buffer
        src.playbackRate.value = state.pitch
        src.connect(masterGain)
        src.start(0, state.position)
        setState(s => ({ ...s, playing: true, src, startTime: ctx.currentTime - state.position / state.pitch }))
    }

    const stopDeck = (deck: 'A' | 'B') => {
        const state = deck === 'A' ? deckARef.current : deckBRef.current
        const setState = deck === 'A' ? setDeckA : setDeckB
        const { ctx } = AudioEngine.getInstance()
        if (state.src) { try { state.src.stop() } catch { } }
        const pos = (ctx.currentTime - state.startTime) * state.pitch
        setState(s => ({ ...s, playing: false, src: null, position: pos }))
    }

    const setCue = (deck: 'A' | 'B', idx: number) => {
        const state = deck === 'A' ? deckARef.current : deckBRef.current
        const setState = deck === 'A' ? setDeckA : setDeckB
        const { ctx } = AudioEngine.getInstance()
        const pos = state.playing ? (ctx.currentTime - state.startTime) * state.pitch : state.position
        setState(s => {
            const cues = [...s.cues]
            cues[idx] = pos
            return { ...s, cues }
        })
    }

    const jumpCue = (deck: 'A' | 'B', idx: number) => {
        const state = deck === 'A' ? deckARef.current : deckBRef.current
        const setState = deck === 'A' ? setDeckA : setDeckB
        const pos = state.cues[idx]
        if (pos === undefined) return
        setState(s => ({ ...s, position: pos }))
        setTimeout(() => {
            if ((deck === 'A' ? deckARef.current : deckBRef.current).playing) playDeck(deck)
        }, 10)
    }

    const setPitch = (deck: 'A' | 'B', pitch: number) => {
        const setState = deck === 'A' ? setDeckA : setDeckB
        setState(s => {
            if (s.src) s.src.playbackRate.value = pitch
            return { ...s, pitch }
        })
    }

    return (
        <div className="panel-card p-4 flex flex-col gap-4">
            <h2 className="text-xs font-bold tracking-widest text-text-muted uppercase">Virtual DJ Decks</h2>
            <div className="flex gap-4">
                <Deck label="A" color="#10b981" state={deckA}
                    onLoad={f => loadTrack('A', f)}
                    onPlay={() => deckA.playing ? stopDeck('A') : playDeck('A')}
                    onCue={i => setCue('A', i)}
                    onJumpCue={i => jumpCue('A', i)}
                    onPitch={v => setPitch('A', v)}
                    crossfader={crossfader}
                    side="left"
                />
                {/* Crossfader */}
                <div className="flex flex-col items-center justify-end gap-3 px-2">
                    <div className="text-xs font-mono text-text-muted tracking-wider">XFADE</div>
                    <input
                        type="range" min={0} max={1} step={0.01} value={crossfader}
                        onChange={e => setCrossfader(Number(e.target.value))}
                        className="w-32"
                        style={{ accentColor: '#8b5cf6' }}
                    />
                    <div className="flex w-32 justify-between text-xs font-mono text-text-muted">
                        <span style={{ color: '#10b981' }}>A</span>
                        <span style={{ color: '#f59e0b' }}>B</span>
                    </div>
                </div>
                <Deck label="B" color="#f59e0b" state={deckB}
                    onLoad={f => loadTrack('B', f)}
                    onPlay={() => deckB.playing ? stopDeck('B') : playDeck('B')}
                    onCue={i => setCue('B', i)}
                    onJumpCue={i => jumpCue('B', i)}
                    onPitch={v => setPitch('B', v)}
                    crossfader={crossfader}
                    side="right"
                />
            </div>
        </div>
    )
}

function Deck({ label, color, state, onLoad, onPlay, onCue, onJumpCue, onPitch, crossfader, side }: {
    label: string; color: string; state: DeckState
    onLoad: (f: File) => void; onPlay: () => void
    onCue: (i: number) => void; onJumpCue: (i: number) => void
    onPitch: (v: number) => void; crossfader: number; side: 'left' | 'right'
}) {
    const fileRef = useRef<HTMLInputElement>(null)
    const vol = side === 'left' ? 1 - crossfader : crossfader

    return (
        <div className="flex-1 bg-mid rounded-xl p-4 border border-border flex flex-col gap-3" style={{ borderColor: `${color}44` }}>
            {/* Header */}
            <div className="flex items-center justify-between">
                <div className="font-bold font-mono tracking-widest text-sm" style={{ color }}> DECK {label}</div>
                <div className="font-mono text-xs text-text-muted truncate max-w-xs">{state.name}</div>
                <button className="btn-neon" style={{ fontSize: 9, borderColor: `${color}44`, color }}
                    onClick={() => fileRef.current?.click()}>LOAD</button>
                <input ref={fileRef} type="file" accept=".wav,.mp3,.ogg" className="hidden" onChange={e => e.target.files?.[0] && onLoad(e.target.files[0])} />
            </div>

            {/* Waveform display */}
            <DeckWaveform buffer={state.buffer} playing={state.playing} color={color} />

            {/* Controls row */}
            <div className="flex items-center gap-3">
                <button id={`deck-${label}-play`} onClick={onPlay}
                    className="btn-neon text-lg"
                    style={{
                        width: 48, height: 48, borderColor: `${color}66`, color, fontSize: 20,
                        background: state.playing ? `${color}22` : 'transparent',
                        boxShadow: state.playing ? `0 0 20px ${color}55` : 'none'
                    }}>
                    {state.playing ? '⏸' : '▶'}
                </button>

                {/* Pitch fader */}
                <div className="flex flex-col items-center gap-1">
                    <span className="text-xs font-mono text-text-muted" style={{ fontSize: 8 }}>PITCH</span>
                    <input type="range" min={0.5} max={2} step={0.01} value={state.pitch}
                        onChange={e => onPitch(Number(e.target.value))}
                        className="w-24"
                        style={{ accentColor: color }} />
                    <span className="text-xs font-mono" style={{ color, fontSize: 9 }}>{((state.pitch - 1) * 100).toFixed(0)}%</span>
                </div>

                {/* Volume indicator */}
                <div className="flex flex-col items-center gap-1">
                    <span className="text-xs font-mono text-text-muted" style={{ fontSize: 8 }}>XFADE VOL</span>
                    <div className="w-16 h-2 rounded-full" style={{ background: '#1a1a26', border: '1px solid #2d2d4a' }}>
                        <div className="h-full rounded-full transition-all" style={{ width: `${vol * 100}%`, background: color }} />
                    </div>
                </div>
            </div>

            {/* Hot cues */}
            <div className="flex gap-2">
                {[0, 1, 2].map(i => (
                    <div key={i} className="flex flex-col gap-1">
                        <button onClick={() => onCue(i)}
                            className="text-xs font-mono px-2 py-1 rounded"
                            style={{ background: state.cues[i] !== undefined ? `${color}33` : '#1a1a26', border: `1px solid ${color}44`, color, fontSize: 8 }}>
                            SET {i + 1}
                        </button>
                        <button onClick={() => onJumpCue(i)}
                            disabled={state.cues[i] === undefined}
                            className="text-xs font-mono px-2 py-1 rounded"
                            style={{ background: state.cues[i] !== undefined ? color : '#1a1a26', color: state.cues[i] !== undefined ? '#000' : '#374151', border: `1px solid ${color}44`, fontSize: 8 }}>
                            CUE {i + 1}
                        </button>
                    </div>
                ))}
            </div>
        </div>
    )
}

function DeckWaveform({ buffer, playing, color }: { buffer: AudioBuffer | null; playing: boolean; color: string }) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const animRef = useRef<number>(0)
    const posRef = useRef(0)

    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')!
        const W = canvas.width, H = canvas.height

        if (!buffer) {
            ctx.clearRect(0, 0, W, H)
            ctx.fillStyle = '#1a1a26'
            ctx.fillRect(0, 0, W, H)
            ctx.fillStyle = '#2d2d4a'
            ctx.font = '10px Space Mono'
            ctx.textAlign = 'center'
            ctx.fillText('DROP TRACK', W / 2, H / 2)
            return
        }

        const data = buffer.getChannelData(0)
        const step = Math.ceil(data.length / W)
        ctx.clearRect(0, 0, W, H)
        ctx.fillStyle = '#0a0a0f'
        ctx.fillRect(0, 0, W, H)

        for (let i = 0; i < W; i++) {
            let max = 0
            for (let j = 0; j < step; j++) {
                const s = Math.abs(data[i * step + j] || 0)
                if (s > max) max = s
            }
            const h = max * H * 0.85
            const gradient = ctx.createLinearGradient(0, H / 2 - h / 2, 0, H / 2 + h / 2)
            gradient.addColorStop(0, `${color}88`)
            gradient.addColorStop(0.5, color)
            gradient.addColorStop(1, `${color}88`)
            ctx.fillStyle = gradient
            ctx.fillRect(i, H / 2 - h / 2, 1, h)
        }
    }, [buffer, color])

    useEffect(() => {
        if (!playing || !buffer) { cancelAnimationFrame(animRef.current); return }
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx2 = canvas.getContext('2d')!
        const W = canvas.width
        let frame = 0
        const draw = () => {
            posRef.current = (posRef.current + 0.5) % W
            ctx2.clearRect(posRef.current - 1, 0, 2, canvas.height)
            ctx2.fillStyle = '#ffffff44'
            ctx2.fillRect(posRef.current, 0, 2, canvas.height)
            frame++
            animRef.current = requestAnimationFrame(draw)
        }
        animRef.current = requestAnimationFrame(draw)
        return () => cancelAnimationFrame(animRef.current)
    }, [playing, buffer])

    return <canvas ref={canvasRef} width={320} height={60} className="rounded w-full" style={{ background: '#0a0a0f', border: '1px solid #2d2d4a' }} />
}
