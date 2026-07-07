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
        drumPatterns, drumPattern, toggleDrumStep, clearDrumPattern, randomizeDrumPattern,
        currentStep, isPlaying, drumVolumes, setDrumVolume,
        currentPatternIdx, setPatternIdx, isArrangerMode, samplerArranger, arrangerStep
    } = useAppStore()

    // Determine which pattern to display
    let displayPattern = drumPattern
    let displayLabel = `Editing Pattern ${currentPatternIdx + 1}`

    if (isArrangerMode && samplerArranger.length > 0) {
        const item = samplerArranger[arrangerStep]
        if (item) {
            displayPattern = drumPatterns[item.drumIdx] || drumPattern
            displayLabel = `Arranger Playing: Pattern ${item.drumIdx + 1} (Step ${arrangerStep + 1})`
        }
    }

    const handlePadClick = (row: DrumRow, step: number) => {
        AudioEngine.getInstance().resume()
        toggleDrumStep(row, step)
        if (!displayPattern[row][step]) {
            drumSynth.trigger(row, AudioEngine.getInstance().ctx.currentTime, drumVolumes[row])
        }
    }

    return (
        <div className="panel-card p-4 flex flex-col gap-3">
            {/* Header */}
            <div className="flex items-center justify-between mb-1">
                <div className="flex flex-col">
                    <h2 className="text-xs font-bold tracking-widest text-text-muted uppercase">Drum Sequencer</h2>
                    <span className="text-[10px] text-cyan-400 font-mono">{displayLabel}</span>
                </div>
                <div className="flex gap-2">
                    <button className="btn-neon" style={{ fontSize: 9 }} onClick={() => randomizeDrumPattern()}>RND</button>
                    <button className="btn-neon btn-red" style={{ fontSize: 9 }} onClick={() => clearDrumPattern()}>CLR</button>
                </div>
            </div>

            {/* Pattern Selector for Drums */}
            {!isArrangerMode && (
                <div className="flex gap-1 overflow-x-auto pb-2 no-scrollbar border-b border-white/5 mb-2">
                    {Array.from({ length: 20 }, (_, i) => (
                        <button
                            key={i}
                            onClick={() => setPatternIdx(i)}
                            className={`pattern-btn flex-shrink-0 w-8 h-8 rounded flex items-center justify-center font-mono text-[10px] border transition-all ${
                                currentPatternIdx === i 
                                ? 'bg-cyan-500/20 border-cyan-400 text-cyan-400' 
                                : 'bg-[#1a1a26] border-white/10 text-white/30 hover:border-white/20'
                            }`}
                        >
                            {i + 1}
                        </button>
                    ))}
                </div>
            )}

            {/* Step numbers */}
            <div className="flex gap-1" style={{ marginLeft: 'clamp(56px, 9vw, 80px)' }}>
                {Array.from({ length: 16 }, (_, i) => (
                    <div key={i} className="flex-1 text-center font-mono"
                        style={{ color: i % 4 === 0 ? '#00d4ff' : '#374151', fontSize: 'clamp(8px, 1.1vw, 11px)' }}>
                        {i + 1}
                    </div>
                ))}
            </div>

            {/* Rows */}
            <div className="drum-step-grid flex flex-col gap-1">
            {DRUM_ROWS.map(row => (
                <div key={row} className="flex items-center gap-1">
                    {/* Row label */}
                    <div className="drum-row-label flex flex-col gap-0.5" style={{ width: 'clamp(52px, 8vw, 72px)', flexShrink: 0 }}>
                        <span className="font-bold font-mono tracking-wider section-label" style={{ fontSize: 'clamp(9px, 1.1vw, 11px)', color: row === 'kick' ? '#00d4ff' : row === 'snare' ? '#8b5cf6' : row === 'hihat' ? '#ec4899' : row === 'clap' ? '#f59e0b' : '#10b981' }}>
                            {DRUM_LABELS[row]}
                        </span>
                        <input
                            type="range" min={0} max={1} step={0.05}
                            value={drumVolumes[row]}
                            onChange={e => setDrumVolume(row, Number(e.target.value))}
                            className="w-full"
                            style={{ accentColor: row === 'kick' ? '#00d4ff' : row === 'snare' ? '#8b5cf6' : row === 'hihat' ? '#ec4899' : row === 'clap' ? '#f59e0b' : '#10b981', cursor: 'pointer' }}
                        />
                    </div>

                    {/* Steps */}
                    {Array.from({ length: 16 }, (_, step) => (
                        <button
                            key={step}
                            id={`step-${row}-${step}`}
                            onClick={() => handlePadClick(row, step)}
                            className={`
                tablet-step flex-1 rounded transition-all duration-75
                ${drumPattern[row]?.[step] ? ROW_COLORS[row] : 'step-off'}
                ${isPlaying && currentStep === step ? 'step-current' : ''}
                ${GROUP_BORDERS.includes(step) ? 'ml-0.5' : ''}
              `}
                            style={{ height: 32, minWidth: 0 }}
                        />
                    ))}
                </div>
            ))}
            </div>

            {/* Bottom bar: step length indicator */}
            <div className="flex gap-1 mt-1" style={{ marginLeft: 'clamp(56px, 9vw, 80px)' }}>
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
