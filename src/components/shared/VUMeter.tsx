// VUMeter.tsx – Animated VU meter bars using AnalyserNode

import { useEffect, useRef } from 'react'
import { AudioEngine } from '../../audio/AudioEngine'

interface VUMeterProps {
    height?: number
}

export function VUMeter({ height = 60 }: VUMeterProps) {
    const canvasRef = useRef<HTMLCanvasElement>(null)
    const rafRef = useRef<number>(0)

    useEffect(() => {
        const engine = AudioEngine.getInstance()
        const analyser = engine.analyser
        analyser.fftSize = 256
        const bufLen = analyser.frequencyBinCount
        const dataArr = new Uint8Array(bufLen)
        const canvas = canvasRef.current
        if (!canvas) return
        const ctx = canvas.getContext('2d')!

        const draw = () => {
            rafRef.current = requestAnimationFrame(draw)
            analyser.getByteFrequencyData(dataArr)
            const W = canvas.width
            const H = canvas.height
            ctx.clearRect(0, 0, W, H)

            const barW = Math.max(2, W / bufLen - 1)
            for (let i = 0; i < bufLen; i++) {
                const pct = dataArr[i] / 255
                const barH = pct * H
                const hue = 160 + i * 0.6
                ctx.fillStyle = `hsl(${hue}, 90%, ${40 + pct * 35}%)`
                ctx.fillRect(i * (barW + 1), H - barH, barW, barH)
            }
        }
        draw()
        return () => cancelAnimationFrame(rafRef.current)
    }, [])

    return (
        <canvas
            ref={canvasRef}
            width={260}
            height={height}
            className="rounded w-full"
            style={{ imageRendering: 'pixelated' }}
        />
    )
}
