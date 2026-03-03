// Knob.tsx – Reusable rotary knob control

import { useRef, useCallback } from 'react'

interface KnobProps {
    value: number
    min: number
    max: number
    label: string
    unit?: string
    color?: string
    size?: number
    onChange: (v: number) => void
}

export function Knob({ value, min, max, label, unit = '', color = '#00d4ff', size = 48, onChange }: KnobProps) {
    const dragStart = useRef<{ y: number; val: number } | null>(null)

    const norm = (value - min) / (max - min)
    const angle = -135 + norm * 270

    const onMouseDown = useCallback((e: React.MouseEvent) => {
        e.preventDefault()
        dragStart.current = { y: e.clientY, val: value }
        const onMove = (ev: MouseEvent) => {
            if (!dragStart.current) return
            const dy = dragStart.current.y - ev.clientY
            const range = max - min
            const newVal = Math.max(min, Math.min(max, dragStart.current.val + (dy / 120) * range))
            onChange(Math.round(newVal * 1000) / 1000)
        }
        const onUp = () => {
            dragStart.current = null
            window.removeEventListener('mousemove', onMove)
            window.removeEventListener('mouseup', onUp)
        }
        window.addEventListener('mousemove', onMove)
        window.addEventListener('mouseup', onUp)
    }, [value, min, max, onChange])

    const r = size / 2 - 4
    const cx = size / 2
    const cy = size / 2
    const toRad = (deg: number) => (deg * Math.PI) / 180
    const trackStart = toRad(-135 + 90)
    const trackEnd = toRad(angle + 90)
    const x1 = cx + r * Math.cos(trackStart)
    const y1 = cy + r * Math.sin(trackStart)
    const x2 = cx + r * Math.cos(trackEnd)
    const y2 = cy + r * Math.sin(trackEnd)
    const largeArc = (angle - (-135)) > 180 ? 1 : 0

    const dotAngle = toRad(angle + 90)
    const dotR = r - 4
    const dotX = cx + dotR * Math.cos(dotAngle)
    const dotY = cy + dotR * Math.sin(dotAngle)

    return (
        <div className="flex flex-col items-center gap-1 select-none knob-drag" onMouseDown={onMouseDown}>
            <svg width={size} height={size} style={{ cursor: 'ns-resize' }}>
                {/* Background track */}
                <circle cx={cx} cy={cy} r={r} fill="none" stroke="#2d2d4a" strokeWidth={3} />
                {/* Arc track */}
                <path
                    d={`M ${x1} ${y1} A ${r} ${r} 0 ${largeArc} 1 ${x2} ${y2}`}
                    fill="none"
                    stroke={color}
                    strokeWidth={3}
                    strokeLinecap="round"
                    style={{ filter: `drop-shadow(0 0 4px ${color})` }}
                />
                {/* Center circle */}
                <circle cx={cx} cy={cy} r={r - 8} fill="#1a1a26" stroke="#2d2d4a" strokeWidth={1} />
                {/* Indicator dot */}
                <circle cx={dotX} cy={dotY} r={2.5} fill={color} style={{ filter: `drop-shadow(0 0 4px ${color})` }} />
            </svg>
            <span className="text-xs font-mono text-text-muted text-center leading-none">{label}</span>
            <span className="text-xs font-mono text-text-primary leading-none" style={{ color }}>
                {typeof value === 'number' && !Number.isInteger(value) ? value.toFixed(2) : value}{unit}
            </span>
        </div>
    )
}
