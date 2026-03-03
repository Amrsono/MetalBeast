// EffectsRack.tsx – EQ, reverb, delay, filter controls

import { useAppStore } from '../../store/useAppStore'
import { Knob } from '../shared/Knob'
import { AudioEngine } from '../../audio/AudioEngine'
import { useRef, useEffect } from 'react'

export function EffectsRack() {
    const { reverbAmount, setReverbAmount, delayAmount, setDelayAmount,
        delayTime, setDelayTime, delayFeedback, setDelayFeedback } = useAppStore()
    const engine = AudioEngine.getInstance()
    const canvasRef = useRef<HTMLCanvasElement>(null)

    // Draw simple EQ curve visualizer
    useEffect(() => {
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')!
        const W = canvas.width, H = canvas.height
        ctx.clearRect(0, 0, W, H)
        ctx.fillStyle = '#0a0a0f'
        ctx.fillRect(0, 0, W, H)
        // Grid lines
        ctx.strokeStyle = '#1a1a26'
        ctx.lineWidth = 1
        for (let i = 1; i < 4; i++) { ctx.beginPath(); ctx.moveTo(0, H * i / 4); ctx.lineTo(W, H * i / 4); ctx.stroke() }
        for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(W * i / 6, 0); ctx.lineTo(W * i / 6, H); ctx.stroke() }
        // Flat EQ curve
        const grad = ctx.createLinearGradient(0, 0, W, 0)
        grad.addColorStop(0, '#8b5cf688')
        grad.addColorStop(0.5, '#00d4ff')
        grad.addColorStop(1, '#ec489988')
        ctx.strokeStyle = grad
        ctx.lineWidth = 2.5
        ctx.shadowColor = '#00d4ff'
        ctx.shadowBlur = 8
        ctx.beginPath()
        ctx.moveTo(0, H / 2)
        for (let x = 0; x < W; x++) {
            const y = H / 2 + Math.sin(x * 0.04) * 8 * Math.sin(x * 0.01)
            ctx.lineTo(x, y)
        }
        ctx.stroke()
    }, [])

    return (
        <div className="panel-card p-4 flex flex-col gap-4 overflow-y-auto">
            <h2 className="text-xs font-bold tracking-widest text-text-muted uppercase">Effects Rack</h2>

            {/* EQ visualizer */}
            <div className="bg-mid rounded-lg overflow-hidden border border-border">
                <div className="px-3 pt-2 text-xs font-bold font-mono text-accent-purple tracking-wider">EQUALIZER</div>
                <canvas ref={canvasRef} width={600} height={80} className="w-full" />
                <div className="flex gap-4 p-3">
                    <EQBand label="LOW" freq="100Hz" color="#10b981" />
                    <EQBand label="LOW MID" freq="500Hz" color="#00d4ff" />
                    <EQBand label="MID" freq="2kHz" color="#8b5cf6" />
                    <EQBand label="HIGH MID" freq="5kHz" color="#f59e0b" />
                    <EQBand label="HIGH" freq="12kHz" color="#ec4899" />
                </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
                {/* Reverb */}
                <div className="bg-mid rounded-lg p-4 border border-border">
                    <div className="text-xs font-bold font-mono text-accent-purple tracking-wider mb-3">REVERB</div>
                    <div className="flex gap-4 flex-wrap">
                        <Knob value={reverbAmount} min={0} max={1} label="AMOUNT" color="#8b5cf6"
                            onChange={v => { setReverbAmount(v); engine.setReverbAmount(v) }} />
                        <Knob value={0.6} min={0} max={1} label="ROOM SIZE" color="#8b5cf6"
                            onChange={() => { }} />
                        <Knob value={0.4} min={0} max={1} label="DAMPING" color="#8b5cf6"
                            onChange={() => { }} />
                    </div>
                </div>

                {/* Delay */}
                <div className="bg-mid rounded-lg p-4 border border-border">
                    <div className="text-xs font-bold font-mono text-accent-cyan tracking-wider mb-3">DELAY</div>
                    <div className="flex gap-4 flex-wrap">
                        <Knob value={delayAmount} min={0} max={1} label="AMOUNT" color="#00d4ff"
                            onChange={v => { setDelayAmount(v); engine.setDelayAmount(v) }} />
                        <Knob value={delayTime} min={0.05} max={1} label="TIME" unit="s" color="#00d4ff"
                            onChange={v => { setDelayTime(v); engine.setDelayTime(v) }} />
                        <Knob value={delayFeedback} min={0} max={0.9} label="FEEDBACK" color="#ec4899"
                            onChange={v => { setDelayFeedback(v); engine.setDelayFeedback(v) }} />
                    </div>
                </div>
            </div>

            {/* Analyser */}
            <div className="bg-mid rounded-lg p-3 border border-border">
                <div className="text-xs font-bold font-mono text-accent-green tracking-wider mb-2">SPECTRUM ANALYSER</div>
                <SpectrumAnalyser />
            </div>
        </div>
    )
}

function EQBand({ label, freq, color }: { label: string; freq: string; color: string }) {
    return (
        <div className="flex flex-col items-center gap-1">
            <span className="text-xs font-mono" style={{ color, fontSize: 8 }}>{label}</span>
            <Knob value={0} min={-12} max={12} label="" unit="dB" color={color} size={36} onChange={() => { }} />
            <span className="text-xs text-text-muted font-mono" style={{ fontSize: 7 }}>{freq}</span>
        </div>
    )
}

function SpectrumAnalyser() {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const rafRef = useRef<number>(0)

    useEffect(() => {
        const engine = AudioEngine.getInstance()
        const analyser = engine.analyser
        analyser.fftSize = 512
        const bufLen = analyser.frequencyBinCount
        const data = new Uint8Array(bufLen)
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')!

        const draw = () => {
            rafRef.current = requestAnimationFrame(draw)
            analyser.getByteFrequencyData(data)
            const W = canvas.width, H = canvas.height
            ctx.clearRect(0, 0, W, H)
            ctx.fillStyle = '#0a0a0f'
            ctx.fillRect(0, 0, W, H)
            const barW = W / bufLen * 2
            for (let i = 0; i < bufLen / 2; i++) {
                const pct = data[i] / 255
                const h = pct * H
                const hue = 180 - pct * 60
                const g = ctx.createLinearGradient(0, H - h, 0, H)
                g.addColorStop(0, `hsla(${hue}, 100%, 60%, 0.9)`)
                g.addColorStop(1, `hsla(${hue + 40}, 80%, 40%, 0.5)`)
                ctx.fillStyle = g
                ctx.fillRect(i * (barW + 1), H - h, barW, h)
            }
        }
        draw()
        return () => cancelAnimationFrame(rafRef.current)
    }, [])

    return <canvas ref={canvasRef} width={600} height={80} className="w-full rounded" />
}
