// DrumSequencer.tsx – 16-step drum grid

import { useAppStore, DRUM_ROWS, DRUM_LABELS, DrumRow } from '../../store/useAppStore'
import { drumSynth } from '../layout/Header'
import { AudioEngine } from '../../audio/AudioEngine'

const ROW_COLORS: Record<DrumRow, string> = {
    kick: 'step-on-kick',
    snare: 'step-on-snare',
    hihat: 'step-on-hihat',
    clap: 'step-on-clap',
    tom: 'step-on-tom',
}

const GROUP_BORDERS = [0, 4, 8, 12]

export function DrumSequencer() {
    const {
        drumPattern, toggleDrumStep, clearDrumPattern, randomizeDrumPattern,
        currentStep, isPlaying, drumVolumes, setDrumVolume,
    } = useAppStore()

    const handlePadClick = (row: DrumRow, step: number) => {
        AudioEngine.getInstance().resume()
        toggleDrumStep(row, step)
        if (!drumPattern[row][step]) {
            drumSynth.trigger(row, AudioEngine.getInstance().ctx.currentTime, drumVolumes[row])
        }
    }

    return (
        <div className="panel-card p-4 flex flex-col gap-3">
            {/* Header */}
            <div className="flex items-center justify-between mb-1">
                <h2 className="text-xs font-bold tracking-widest text-text-muted uppercase">Drum Sequencer</h2>
                <div className="flex gap-2">
                    <button className="btn-neon" style={{ fontSize: 9 }} onClick={() => randomizeDrumPattern()}>RND</button>
                    <button className="btn-neon btn-red" style={{ fontSize: 9 }} onClick={() => clearDrumPattern()}>CLR</button>
                </div>
            </div>

            {/* Step numbers */}
            <div className="flex gap-1 ml-16">
                {Array.from({ length: 16 }, (_, i) => (
                    <div key={i} className="flex-1 text-center text-xs font-mono"
                        style={{ color: i % 4 === 0 ? '#00d4ff' : '#374151', fontSize: 8 }}>
                        {i + 1}
                    </div>
                ))}
            </div>

            {/* Rows */}
            {DRUM_ROWS.map(row => (
                <div key={row} className="flex items-center gap-1">
                    {/* Row label */}
                    <div className="w-14 flex flex-col gap-0.5">
                        <span className="text-xs font-bold font-mono tracking-wider" style={{ fontSize: 9, color: row === 'kick' ? '#00d4ff' : row === 'snare' ? '#8b5cf6' : row === 'hihat' ? '#ec4899' : row === 'clap' ? '#f59e0b' : '#10b981' }}>
                            {DRUM_LABELS[row]}
                        </span>
                        <input
                            type="range" min={0} max={1} step={0.05}
                            value={drumVolumes[row]}
                            onChange={e => setDrumVolume(row, Number(e.target.value))}
                            className="w-full"
                            style={{ accentColor: row === 'kick' ? '#00d4ff' : row === 'snare' ? '#8b5cf6' : row === 'hihat' ? '#ec4899' : row === 'clap' ? '#f59e0b' : '#10b981', height: 3, cursor: 'pointer' }}
                        />
                    </div>

                    {/* Steps */}
                    {Array.from({ length: 16 }, (_, step) => (
                        <button
                            key={step}
                            id={`step-${row}-${step}`}
                            onClick={() => handlePadClick(row, step)}
                            className={`
                flex-1 rounded transition-all duration-75
                ${drumPattern[row]?.[step] ? ROW_COLORS[row] : 'step-off'}
                ${isPlaying && currentStep === step ? 'step-current' : ''}
                ${GROUP_BORDERS.includes(step) ? 'ml-0.5' : ''}
              `}
                            style={{ height: 32, minWidth: 0 }}
                        />
                    ))}
                </div>
            ))}

            {/* Bottom bar: step length indicator */}
            <div className="flex gap-1 ml-16 mt-1">
                {Array.from({ length: 16 }, (_, i) => (
                    <div key={i} className="flex-1 rounded-full transition-all duration-75"
                        style={{
                            height: 3,
                            background: isPlaying && currentStep === i ? '#00d4ff' : '#1a1a26',
                            boxShadow: isPlaying && currentStep === i ? '0 0 8px #00d4ff' : 'none',
                        }}
                    />
                ))}
            </div>
        </div>
    )
}
