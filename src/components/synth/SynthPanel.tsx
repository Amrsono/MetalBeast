// SynthPanel.tsx – Dual-oscillator subtractive synthesizer controls

import { useAppStore } from '../../store/useAppStore'
import { getSynth } from '../layout/Header'
import { AudioEngine } from '../../audio/AudioEngine'
import { Knob } from '../shared/Knob'

type UISynthType = Exclude<OscillatorType, 'custom'>
const WAVEFORMS: UISynthType[] = ['sine', 'triangle', 'sawtooth', 'square']
const WAVE_ICONS: Record<UISynthType, string> = {
    sine: '∿', triangle: '△', sawtooth: '⊿', square: '⊓',
}

function OscSelector({ value, onChange }: { value: UISynthType; onChange: (v: UISynthType) => void }) {
    return (
        <div className="flex gap-1">
            {WAVEFORMS.map(w => (
                <button key={w} onClick={() => onChange(w)}
                    className={`btn-neon btn-purple ${value === w ? 'active' : ''}`}
                    style={{ fontSize: 14, padding: '3px 10px' }}>
                    {WAVE_ICONS[w]}
                </button>
            ))}
        </div>
    )
}

export function SynthPanel() {
    const { synthParams, updateSynthParam, startLiveNote, stopLiveNote } = useAppStore()
    const synth = getSynth()

    const handleNoteOn = (midi: number) => {
        AudioEngine.getInstance().resume()
        synth.noteOn(midi, 0.8)
        startLiveNote(midi)
    }

    const handleNoteOff = (midi: number) => {
        synth.noteOff(midi)
        stopLiveNote(midi)
    }

    return (
        <div className="panel-card p-4 flex flex-col gap-4 overflow-y-auto">
            <div className="bg-mid rounded-lg p-3 border border-border">
                <div className="text-xs font-bold text-accent-cyan mb-3 font-mono tracking-wider section-label">ROUTING</div>
                <div className="flex gap-2 flex-wrap">
                    {(['lead', 'bass', 'pad', 'arp', 'cntr', 'keys', 'fx'] as const).map(ch => (
                        <button key={ch} onClick={() => updateSynthParam('channelId', ch)}
                            className={`btn-neon ${synthParams.channelId === ch ? 'active' : ''}`}
                            style={{ fontSize: 9, padding: '4px 8px' }}>
                            {ch.toUpperCase()}
                        </button>
                    ))}
                </div>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                {/* OSC 1 */}
                <div className="bg-mid rounded-lg p-3 border border-border">
                    <div className="text-xs font-bold text-accent-purple mb-2 font-mono tracking-wider section-label">OSC 1</div>
                    <OscSelector value={synthParams.osc1Type as UISynthType} onChange={v => updateSynthParam('osc1Type', v)} />
                    <div className="mt-3">
                        <Knob value={synthParams.osc1Gain} min={0} max={1} label="LEVEL" color="#8b5cf6"
                            onChange={v => updateSynthParam('osc1Gain', v)} />
                    </div>
                </div>

                {/* OSC 2 */}
                <div className="bg-mid rounded-lg p-3 border border-border">
                    <div className="text-xs font-bold text-accent-cyan mb-2 font-mono tracking-wider section-label">OSC 2</div>
                    <OscSelector value={synthParams.osc2Type as UISynthType} onChange={v => updateSynthParam('osc2Type', v)} />
                    <div className="mt-3 flex gap-3">
                        <Knob value={synthParams.osc2Gain} min={0} max={1} label="LEVEL" color="#00d4ff"
                            onChange={v => updateSynthParam('osc2Gain', v)} />
                        <Knob value={synthParams.detune} min={-50} max={50} label="DETUNE" unit="¢" color="#00d4ff"
                            onChange={v => updateSynthParam('detune', v)} />
                    </div>
                </div>
            </div>

            {/* ADSR */}
            <div className="bg-mid rounded-lg p-3 border border-border">
                <div className="text-xs font-bold text-accent-green mb-3 font-mono tracking-wider section-label">ENVELOPE (ADSR)</div>
                <div className="flex gap-4 flex-wrap">
                    <Knob value={synthParams.attack} min={0.001} max={4} label="ATTACK" unit="s" color="#10b981"
                        onChange={v => updateSynthParam('attack', v)} />
                    <Knob value={synthParams.decay} min={0.001} max={4} label="DECAY" unit="s" color="#10b981"
                        onChange={v => updateSynthParam('decay', v)} />
                    <Knob value={synthParams.sustain} min={0} max={1} label="SUSTAIN" color="#10b981"
                        onChange={v => updateSynthParam('sustain', v)} />
                    <Knob value={synthParams.release} min={0.001} max={8} label="RELEASE" unit="s" color="#10b981"
                        onChange={v => updateSynthParam('release', v)} />
                </div>
                {/* ADSR visualizer */}
                <ADSRVisualizer
                    a={synthParams.attack} d={synthParams.decay}
                    s={synthParams.sustain} r={synthParams.release}
                />
            </div>

            {/* Filter */}
            <div className="bg-mid rounded-lg p-3 border border-border">
                <div className="text-xs font-bold text-accent-pink mb-3 font-mono tracking-wider section-label">LOW-PASS FILTER</div>
                <div className="flex gap-4 flex-wrap">
                    <Knob value={synthParams.filterFreq} min={80} max={18000} label="CUTOFF" unit="Hz" color="#ec4899" size={56}
                        onChange={v => updateSynthParam('filterFreq', v)} />
                    <Knob value={synthParams.filterQ} min={0.1} max={20} label="RESONANCE" color="#ec4899" size={56}
                        onChange={v => updateSynthParam('filterQ', v)} />
                </div>
            </div>

            {/* Test keyboard */}
            <div className="bg-mid rounded-lg p-3 border border-border">
                <div className="text-xs font-bold text-accent-orange mb-3 font-mono tracking-wider section-label">TEST KEYBOARD</div>
                <div className="flex gap-1 flex-wrap">
                    {[60, 62, 64, 65, 67, 69, 71, 72, 74, 76].map(midi => (
                        <button key={midi} 
                            onPointerDown={() => handleNoteOn(midi)}
                            onPointerUp={() => handleNoteOff(midi)}
                            onMouseLeave={() => handleNoteOff(midi)}
                            className="btn-neon btn-purple"
                            style={{ fontSize: 11, padding: '8px 12px', minHeight: 44 }}>
                            {['C', 'D', 'E', 'F', 'G', 'A', 'B', 'C', 'D', 'E'][midi - 60 < 0 ? 0 : midi - 60 > 9 ? 9 : midi - 60]}
                            {Math.floor(midi / 12) - 1}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    )
}

function ADSRVisualizer({ a, d, s, r }: { a: number; d: number; s: number; r: number }) {
    const w = 240, h = 60
    const total = Math.max(a + d + 0.4 + r, 0.5)
    const ax = (a / total) * w * 0.7
    const dx = ax + (d / total) * w * 0.7
    const sx = dx + 0.15 * w
    const rx = sx + (r / total) * w * 0.5
    const sy = h - s * (h - 8) - 4

    const path = `M 0 ${h} L ${ax} 4 L ${dx} ${sy} L ${sx} ${sy} L ${Math.min(rx, w)} ${h}`

    return (
        <svg width="100%" height={h} viewBox={`0 0 ${w} ${h}`} className="mt-2">
            <defs>
                <linearGradient id="adsrGrad" x1="0%" y1="0%" x2="100%" y2="0%">
                    <stop offset="0%" stopColor="#10b981" />
                    <stop offset="100%" stopColor="#10b98144" />
                </linearGradient>
            </defs>
            <path d={path} fill="none" stroke="url(#adsrGrad)" strokeWidth={2} strokeLinejoin="round" />
            <path d={`${path} L ${Math.min(rx, w)} ${h} Z`} fill="#10b98122" />
        </svg>
    )
}
