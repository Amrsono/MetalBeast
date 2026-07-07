// Mixer.tsx – Per-channel mixer with volume, pan, mute, solo

import { useAppStore } from '../../store/useAppStore'
import { AudioEngine } from '../../audio/AudioEngine'
import { Knob } from '../shared/Knob'

export function Mixer() {
    const {
        mixerChannels, setMixerChannel,
        masterVolume, setMasterVolume,
        reverbAmount, setReverbAmount,
        delayAmount, setDelayAmount,
        delayTime, setDelayTime,
        delayFeedback, setDelayFeedback,
    } = useAppStore()

    const engine = AudioEngine.getInstance()

    const handleReverb = (v: number) => { setReverbAmount(v); engine.setReverbAmount(v) }
    const handleDelay = (v: number) => { setDelayAmount(v); engine.setDelayAmount(v) }
    const handleDelayTime = (v: number) => { setDelayTime(v); engine.setDelayTime(v) }
    const handleDelayFeedback = (v: number) => { setDelayFeedback(v); engine.setDelayFeedback(v) }

    return (
        <div className="panel-card p-4 flex flex-col gap-4 overflow-y-auto">
            <h2 className="text-xs font-bold tracking-widest text-text-muted uppercase">Mixer</h2>

            <div className="flex gap-4 overflow-x-auto">
                {/* Channel strips */}
                {mixerChannels.map(ch => (
                    <MixerChannel key={ch.id} ch={ch} onChange={d => setMixerChannel(ch.id, d)} />
                ))}

                {/* Master */}
                <div className="flex flex-col items-center gap-2 px-4 border-l border-border mixer-channel" style={{ minWidth: 72 }}>
                    <span className="text-xs font-bold font-mono tracking-wider" style={{ color: '#00d4ff' }}>MASTER</span>
                    {/* Fader */}
                    <div className="mixer-fader relative flex-1 flex justify-center items-center" style={{ height: 140 }}>
                        <div className="absolute h-full w-1 rounded-full" style={{ background: '#2d2d4a' }} />
                        <input
                            type="range" min={0} max={1} step={0.01} value={masterVolume}
                            onChange={e => { setMasterVolume(Number(e.target.value)); engine.setMasterVolume(Number(e.target.value)) }}
                            className="h-full"
                            style={{ writingMode: 'vertical-lr' as const, direction: 'rtl' as const, accentColor: '#00d4ff', cursor: 'pointer', width: 24 }}
                        />
                    </div>
                    <span className="text-xs font-mono" style={{ color: '#00d4ff' }}>{Math.round(masterVolume * 100)}</span>
                    <div className="w-full h-1 rounded-full mt-1" style={{ background: `linear-gradient(90deg, #10b981 ${masterVolume * 100}%, #1a1a26 0%)` }} />
                </div>
            </div>

            {/* FX Bus */}
            <div className="bg-mid rounded-lg p-3 border border-border">
                <div className="text-xs font-bold text-accent-purple mb-3 font-mono tracking-wider">FX BUS</div>
                <div className="flex gap-4 flex-wrap">
                    <Knob value={reverbAmount} min={0} max={1} label="REVERB" color="#8b5cf6" onChange={handleReverb} />
                    <Knob value={delayAmount} min={0} max={1} label="DELAY" color="#00d4ff" onChange={handleDelay} />
                    <Knob value={delayTime} min={0.05} max={1} label="DLY TIME" unit="s" color="#00d4ff" onChange={handleDelayTime} />
                    <Knob value={delayFeedback} min={0} max={0.9} label="FEEDBACK" color="#ec4899" onChange={handleDelayFeedback} />
                </div>
            </div>
        </div>
    )
}

interface MixerChProps {
    ch: { id: string; label: string; volume: number; pan: number; muted: boolean; soloed: boolean }
    onChange: (d: Partial<MixerChProps['ch']>) => void
}
function MixerChannel({ ch, onChange }: MixerChProps) {
    let chColor = '#f59e0b' // Default orange
    if (ch.id === 'kick' || ch.id === 'snare' || ch.id === 'hihat' || ch.id === 'perc') chColor = '#00d4ff' // Drums - Cyan
    if (ch.id.startsWith('metal-gt')) chColor = '#ef4444' // Metal Guitar - Red
    if (ch.id === 'metal-dr') chColor = '#f97316' // Metal Drums - Orange
    if (ch.id === 'metal-vox') chColor = '#10b981' // Metal Vox - Green
    if (ch.id === 'metal-vox-ext') chColor = '#06b6d4' // External Vox - Bright Cyan
    if (ch.id === 'metal-ambient') chColor = '#8b5cf6' // Metal Ambient - Purple
    if (ch.id.startsWith('deck')) chColor = '#10b981' // DJ Decks - Green

    return (
        <div className="flex flex-col items-center gap-2 px-3 border-r border-border mixer-channel" style={{ minWidth: 64 }}>
            <span className="text-xs font-bold font-mono tracking-wider section-label" style={{ color: chColor, fontSize: 9 }}>{ch.label}</span>

            {/* Pan */}
            <Knob value={ch.pan} min={-1} max={1} label="PAN" color={chColor} size={36}
                onChange={v => onChange({ pan: v })} />

            {/* Fader */}
            <div className="mixer-fader" style={{ height: 100, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                <input
                    type="range" min={0} max={1} step={0.01} value={ch.volume}
                    onChange={e => onChange({ volume: Number(e.target.value) })}
                    style={{ writingMode: 'vertical-lr' as const, direction: 'rtl' as const, accentColor: chColor, cursor: 'pointer', height: '100%', width: 20 }}
                />
            </div>

            <span className="text-xs font-mono" style={{ color: chColor, fontSize: 9 }}>{Math.round(ch.volume * 100)}</span>

            {/* Mute / Solo */}
            <button
                onClick={() => onChange({ muted: !ch.muted })}
                className={`btn-neon btn-red ${ch.muted ? 'active' : ''}`}
                style={{ fontSize: 8, padding: '2px 6px' }}>M</button>
            <button
                onClick={() => onChange({ soloed: !ch.soloed })}
                className={`btn-neon ${ch.soloed ? 'active' : ''}`}
                style={{ fontSize: 8, padding: '2px 6px' }}>S</button>
        </div>
    )
}
