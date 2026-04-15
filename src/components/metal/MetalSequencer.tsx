// MetalSequencer.tsx – Manual grid for metal instruments

import { useAppStore, METAL_ROWS, METAL_LABELS, MetalRow } from '../../store/useAppStore'
import { getMetalEngines } from '../layout/Header'
import { AudioEngine } from '../../audio/AudioEngine'

const ROW_COLORS: Record<string, string> = {
    // GUITAR
    gt_chug: 'bg-red-800 shadow-[0_0_10px_#991b1b]',
    gt_trem: 'bg-red-600 shadow-[0_0_10px_#dc2626]',
    gt_power: 'bg-red-900 shadow-[0_0_10px_#7f1d1d]',
    gt_solo: 'bg-orange-600 shadow-[0_0_10px_#ea580c]',
    // BASS
    bs_clank: 'bg-orange-800 shadow-[0_0_10px_#9a3412]',
    bs_sub: 'bg-yellow-900 shadow-[0_0_10px_#713f12]',
    // DRUMS
    dr_kick: 'bg-gray-600 shadow-[0_0_10px_#4b5563]',
    dr_snare: 'bg-gray-400 shadow-[0_0_10px_#9ca3af]',
    dr_perc: 'bg-gray-800 shadow-[0_0_10px_#1f2937]',
    // ORCHESTRA
    flute: 'bg-green-400 shadow-[0_0_12px_#4ade80]',
    violin: 'bg-indigo-400 shadow-[0_0_12px_#818cf8]',
    bell: 'bg-blue-800 shadow-[0_0_10px_#1e40af]',
    // VOCALS
    ext_vox: 'bg-cyan-500 shadow-[0_0_15px_#22d3ee]',
    syn_vox: 'bg-green-600 shadow-[0_0_10px_#16a34a]',
}

const GROUP_BORDERS = [0, 4, 8, 12]

export function MetalSequencer() {
    const {
        metalPattern, toggleMetalStep, clearMetalPattern, randomizeMetalPattern,
        currentStep, isPlaying, metalSubGenre, metalGuitarHeat, metalVocalMode,
        metalRowRepeat, toggleMetalRowRepeat,
        metalLoopActive, metalLoopStart, metalLoopEnd, setMetalLoopRange, setMetalLoopActive,
        metalVoxSamples, setMetalVoxSample, metalExtVocalBuffer, metalGuitarSustain
    } = useAppStore()

    const { metalSynth, metalDrums, vocalProcessor } = getMetalEngines()

    const handlePadClick = (row: MetalRow, step: number) => {
        AudioEngine.getInstance().resume()
        
        const isCurrentlyActive = metalPattern[row][step]
        toggleMetalStep(row, step)
        
        const now = AudioEngine.getInstance().ctx.currentTime
        if (isCurrentlyActive) {
            // STOP previous
            if (row.startsWith('gt_')) metalSynth.guitarOff(row === 'gt_solo' ? 60 : 36)
            if (row.startsWith('bs_')) metalSynth.guitarOff(30) // Close enough target
            if (row === 'syn_vox') vocalProcessor.allNotesOff()
        } else {
            // PLAY preview
            if (row === 'gt_chug') metalSynth.guitarOn(36, metalSubGenre as any, metalGuitarHeat, 0.8, { sustain: metalGuitarSustain })
            if (row === 'gt_trem') metalSynth.guitarOn(36, 'death', metalGuitarHeat, 0.8, { sustain: metalGuitarSustain })
            if (row === 'gt_power') metalSynth.guitarOn(36, 'doom', metalGuitarHeat, 0.8, { sustain: metalGuitarSustain, hunting: true })
            if (row === 'gt_solo') metalSynth.guitarOn(60, metalSubGenre as any, metalGuitarHeat, 0.8, { shred: true })
            
            if (row === 'bs_clank') metalSynth.bassOn(36, metalGuitarHeat, 0.9)
            if (row === 'bs_sub') metalSynth.bassOn(24, 0.1, 1.0)

            if (row === 'dr_kick') metalDrums.trigger('kick', metalSubGenre as any, now, 1.0)
            if (row === 'dr_snare') metalDrums.trigger('snare', metalSubGenre as any, now, 0.9)
            
            if (row === 'flute') metalSynth.fluteOn(60, 0.6)
            if (row === 'violin') metalSynth.violinOn(64, 0.7)
            if (row === 'bell') metalSynth.bellOn(36 + Math.floor(Math.random() * 12), 0.7, 'heavy')

            if (row === 'syn_vox') vocalProcessor.triggerSynthVocal(metalVocalMode, 'male')
            if (row === 'ext_vox' && metalExtVocalBuffer) {
                // ... same external trigger logic
                vocalProcessor.stopVocal('ext_vox')
                vocalProcessor.triggerVocal('ext_vox', now, metalExtVocalBuffer)
            }
        }
    }

    const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, row: MetalRow) => {
        const file = e.target.files?.[0]
        if (!file) return
        try {
            const buffer = await vocalProcessor.decodeAudioFile(file)
            setMetalVoxSample(row, buffer)
        } catch (err) {
            console.error('Failed to load sample', err)
        }
    }

    return (
        <div className="bg-black/40 border border-red-900/30 p-4 rounded flex flex-col gap-2">
            {/* Header */}
            <div className="flex items-center justify-between mb-1">
                <h2 className="text-[10px] font-black tracking-[0.2em] text-red-900 uppercase">Manual Forge Sequencer</h2>
                
                {/* Loop Region Controls */}
                <div className="flex items-center gap-4 px-3 py-1 bg-red-950/20 border border-red-900/30 rounded">
                    <div className="flex items-center gap-2">
                        <span className="text-[8px] text-red-900 uppercase font-black">Ritual Region</span>
                        <input 
                            type="number" min={1} max={16} value={metalLoopStart + 1}
                            onChange={(e) => setMetalLoopRange(Number(e.target.value) - 1, metalLoopEnd)}
                            className="bg-black border border-red-900/40 text-[10px] text-red-500 w-8 text-center"
                        />
                        <span className="text-red-900 text-[8px]">TO</span>
                        <input 
                            type="number" min={1} max={16} value={metalLoopEnd + 1}
                            onChange={(e) => setMetalLoopRange(metalLoopStart, Number(e.target.value) - 1)}
                            className="bg-black border border-red-900/40 text-[10px] text-red-500 w-8 text-center"
                        />
                    </div>
                    <button 
                        onClick={() => setMetalLoopActive(!metalLoopActive)}
                        className={`text-[9px] px-2 py-0.5 border font-bold transition-all ${metalLoopActive ? 'bg-red-600 border-red-400 text-white shadow-[0_0_10px_#ef4444]' : 'border-red-900/40 text-red-900 hover:text-red-500'}`}
                    >
                        {metalLoopActive ? 'LOOP ON' : 'LOOP OFF'}
                    </button>
                </div>

                <div className="flex gap-2">
                    <button className="px-2 py-0.5 border border-red-900 text-[9px] hover:bg-red-900 hover:text-white" onClick={() => randomizeMetalPattern()}>RND</button>
                    <button className="px-2 py-0.5 border border-gray-800 text-[9px] hover:bg-white hover:text-black" onClick={() => clearMetalPattern()}>CLR</button>
                </div>
            </div>

            {/* Grid */}
            <div className="flex flex-col gap-1">
                {METAL_ROWS.map(row => (
                    <div key={row} className="flex items-center gap-1">
                        {/* Label & Repeat & Upload */}
                        <div className="w-24 flex items-center gap-1 shrink-0 bg-black/20 p-1 rounded">
                            <button 
                                onClick={() => toggleMetalRowRepeat(row)}
                                className={`text-[8px] p-0.5 rounded border transition-colors ${metalRowRepeat[row] ? 'bg-red-600 border-red-500 text-white' : 'border-red-950 text-red-900 hover:text-red-500'}`}
                                title="Repeat Row"
                            >
                                🔁
                            </button>
                            
                            {(row === 'ext_vox' || row === 'syn_vox') && (
                                <label className="cursor-pointer group flex items-center justify-center bg-red-950/20 border border-red-950/40 rounded p-0.5 hover:bg-red-900/40 transition-colors" title="Upload Suno MP3">
                                    <span className="text-[10px] scale-75 group-hover:scale-100 transition-transform">📤</span>
                                    <input 
                                        type="file" accept="audio/*" className="hidden" 
                                        onChange={(e) => handleFileUpload(e, row)}
                                    />
                                </label>
                            )}

                            <div className={`text-[8px] font-black font-mono flex-1 truncate ${(row === 'ext_vox' || row === 'syn_vox') ? 'text-green-500/80' : 'text-red-700/60'}`}>
                                {METAL_LABELS[row]}
                                {metalVoxSamples[row] && <span className="ml-1 text-[7px] text-cyan-400">●</span>}
                            </div>
                        </div>

                        {/* Steps */}
                        {Array.from({ length: 16 }, (_, step) => {
                            const isInLoop = metalLoopActive && step >= metalLoopStart && step <= metalLoopEnd
                            return (
                                <button
                                    key={step}
                                    onClick={() => handlePadClick(row, step)}
                                    className={`
                                        flex-1 rounded-sm h-10 transition-all duration-75 relative
                                        ${metalPattern[row]?.[step] ? ROW_COLORS[row] : 'bg-red-950/10 border border-red-950/20'}
                                        ${isPlaying && currentStep === step ? 'border-2 border-red-500 scale-y-105 z-10' : ''}
                                        ${GROUP_BORDERS.includes(step) ? 'ml-0.5' : ''}
                                    `}
                                >
                                    {isInLoop && (
                                        <div className="absolute inset-0 bg-red-600/10 pointer-events-none border-x border-red-600/20" />
                                    )}
                                </button>
                            )
                        })}
                    </div>
                ))}
            </div>

            {/* Step numbers & Progress bar */}
            <div className="flex gap-1 ml-24 mt-1">
                {Array.from({ length: 16 }, (_, i) => (
                    <div key={i} className="flex-1 h-0.5 rounded-full transition-all duration-75"
                        style={{
                            background: isPlaying && currentStep === i ? '#ef4444' : '#1a0000',
                            boxShadow: isPlaying && currentStep === i ? '0 0 10px #ef4444' : 'none',
                        }}
                    />
                ))}
            </div>
        </div>
    )
}
