// MetalLab.tsx – The "Hellish" multi-tool for metal production

import { useState, useEffect } from 'react'
import { useAppStore } from '../../store/useAppStore'
import { getMetalEngines } from '../layout/Header'
import { MetalHeatProfile } from '../../audio/MetalSynth'
import { MetalSequencer } from './MetalSequencer'

export function MetalLab() {
    const {
        metalSubGenre, setMetalSubGenre,
        metalGuitarHeat, setMetalGuitarHeat,
        metalVocalMode, setMetalVocalMode,
        metalRitualActive, setMetalRitualActive,
        metalSessionDuration, setMetalSessionDuration,
        metalRiffType, setMetalRiffType,
        metalGuitarHunting, setMetalGuitarHunting,
        metalGuitarShred, setMetalGuitarShred,
        metalVocalGender, setMetalVocalGender,
        metalVocalIsolationProfile, setMetalVocalIsolationProfile,
        metalVocalIsolationProgress, setMetalVocalIsolationProgress,
        metalDualVocalActive, setMetalDualVocalActive,
        metalIsExporting, setMetalIsExporting,
        metalExportProgress, setMetalExportProgress,
        metalExtVocalBuffer, setMetalExtVocalBuffer,
        metalGuitarSustain, setMetalGuitarSustain,
        toggleMetalStep,
        applyMetalPreset,
        bpm, setBpm, isPlaying
    } = useAppStore()

    const [isMicOn, setIsMicOn] = useState(false)
    const { metalSynth, metalDrums, vocalProcessor } = getMetalEngines()

    const handleToggleRitual = () => {
        setMetalRitualActive(!metalRitualActive)
    }

    const handleToggleMic = async () => {
        if (isMicOn) {
            vocalProcessor.stopMic()
            setIsMicOn(false)
        } else {
            await vocalProcessor.startMic()
            vocalProcessor.updateMicFX(metalVocalMode)
            setIsMicOn(true)
        }
    }

    useEffect(() => {
        if (isMicOn) vocalProcessor.updateMicFX(metalVocalMode)
    }, [metalVocalMode, isMicOn])

    const handleTriggerSynthVox = () => {
        if (metalDualVocalActive) {
            vocalProcessor.triggerDualVocal(metalVocalMode, 'male', 'female')
        } else {
            vocalProcessor.triggerSynthVocal(metalVocalMode, metalVocalGender)
        }
    }

    const handleTriggerBell = () => {
        const variety: any = Math.random() > 0.7 ? 'ethereal' : Math.random() > 0.4 ? 'distant' : 'heavy'
        metalSynth.bellOn(36 + Math.floor(Math.random() * 12), 0.7, variety)
    }

    const handleFileUploadIsolation = async (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0]
        if (!file) return
        
        try {
            setMetalVocalIsolationProgress(0.1)
            const buffer = await vocalProcessor.decodeAudioFile(file)
            setMetalVocalIsolationProgress(0.4)
            
            // Perform isolation based on selected profile
            const isolated = await vocalProcessor.processVocalExtraction(buffer, metalVocalIsolationProfile)
            setMetalVocalIsolationProgress(0.9)
            
            setMetalExtVocalBuffer(isolated)
            setMetalVocalIsolationProgress(1.0)
            
            // MAGIC: Automatically sync to forge at Step 0
            const state = useAppStore.getState()
            if (!state.metalPattern['ext_vox']?.[0]) {
                toggleMetalStep('ext_vox', 0)
            }

            setTimeout(() => setMetalVocalIsolationProgress(0), 1500)
        } catch (err) {
            console.error('Isolation failed', err)
            setMetalVocalIsolationProgress(0)
        }
    }

    const handleExportRitual = async () => {
        // Implementation for export logic
        setMetalIsExporting(true)
        setMetalExportProgress(0)
        
        // Simulate progress for now as we'd need a complex offline context loop
        const interval = setInterval(() => {
            setMetalExportProgress(prev => {
                if (prev >= 1) {
                    clearInterval(interval)
                    setMetalIsExporting(false)
                    return 1
                }
                return prev + 0.05
            })
        }, 300)
    }

    const handleSyncVocalToForge = () => {
        if (!metalExtVocalBuffer) return
        toggleMetalStep('ext_vox', 0) // Program step 0 automatically
    }

    const subGenres: Array<typeof metalSubGenre> = ['doom', 'death', 'sludge', 'black']
    const riffTypes: Array<typeof metalRiffType> = ['chug', 'tremolo', 'powerchord', 'solo']
    const isolationProfiles: Array<typeof metalVocalIsolationProfile> = ['full', 'soprano', 'alto', 'ethereal']

    return (
        <div className="h-full flex flex-col gap-4 text-zinc-400 font-mono select-none overflow-hidden">
            {/* RITUAL COMMAND BAR */}
            <div className="flex items-center justify-between p-3 bg-zinc-950/80 border border-zinc-800 rounded-lg backdrop-blur-md">
                <div className="flex items-center gap-6">
                    <div className="flex flex-col">
                        <span className="text-[10px] text-zinc-600 font-black">GENRE</span>
                        <div className="flex gap-1.5 mt-1">
                            {subGenres.map(g => (
                                <button
                                    key={g}
                                    onClick={() => {
                                        setMetalSubGenre(g)
                                        if (g === 'doom') setBpm(45)
                                        if (g === 'death') setBpm(220)
                                        if (g === 'sludge') setBpm(75)
                                        if (g === 'black') setBpm(175)
                                    }}
                                    className={`px-2 py-0.5 text-[9px] border transition-all ${metalSubGenre === g ? 'bg-red-600 border-red-500 text-white shadow-[0_0_15px_#ef444466]' : 'border-zinc-800 hover:border-zinc-600 hover:text-white'}`}
                                >
                                    {g.toUpperCase()}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div className="h-8 w-px bg-zinc-800" />
                    <div className="flex items-center gap-4">
                        <button 
                            onClick={handleToggleRitual}
                            className={`px-4 py-1.5 border-2 text-[10px] font-black tracking-widest transition-all ${metalRitualActive ? 'bg-red-600 text-black border-red-400 animate-pulse' : 'border-zinc-800 text-zinc-600 hover:text-red-500'}`}
                        >
                            {metalRitualActive ? 'RITUAL ACTIVE' : 'ENGAGE RITUAL'}
                        </button>
                    </div>
                </div>

                <div className="flex items-center gap-3">
                    <button 
                         onClick={handleExportRitual}
                         className="px-3 py-1 border border-zinc-800 text-[9px] hover:border-zinc-400 hover:text-white"
                    >
                        RENDER WAV
                    </button>
                    <button onClick={() => { metalSynth.allNotesOff(); vocalProcessor.allNotesOff() }} className="p-1 px-3 border border-red-900/40 text-red-900 text-[10px] hover:bg-red-900 hover:text-white">
                        PANIC KILL
                    </button>
                </div>
            </div>

            {/* THE OBSIDIAN CONSOLE - 8 TRACK RACK */}
            <div className="flex gap-2 flex-1 min-h-0">
                {/* TRACK 1: GUITAR */}
                <div className="flex-1 min-w-[100px] flex flex-col items-center bg-zinc-950/40 border border-zinc-900 rounded p-2 gap-3 relative group hover:border-red-900 transition-colors">
                    <div className="text-[10px] font-black text-red-600 mb-1">GT-I</div>
                    <div className="w-full h-24 bg-zinc-900/50 rounded flex flex-col p-2 gap-2">
                        <input type="range" vertical="true" min="0" max="1" step="0.01" value={metalGuitarHeat} onChange={e => setMetalGuitarHeat(Number(e.target.value))} className="w-full h-1 flex-1 accent-red-600" />
                        <span className="text-[8px] text-center uppercase opacity-50">HEAT</span>
                    </div>
                    <div className="flex flex-col gap-1 w-full">
                        <button onClick={() => setMetalGuitarHunting(!metalGuitarHunting)} className={`w-full py-1 text-[8px] border ${metalGuitarHunting ? 'bg-red-900 border-red-600 text-white' : 'border-zinc-900 text-zinc-600'}`}>HUNT</button>
                        <button onClick={() => setMetalGuitarShred(!metalGuitarShred)} className={`w-full py-1 text-[8px] border ${metalGuitarShred ? 'bg-orange-900 border-orange-600 text-white' : 'border-zinc-900 text-zinc-600'}`}>SHRD</button>
                    </div>
                    <div className="mt-auto pointer-events-none text-red-900/20 font-black text-xl">01</div>
                </div>

                {/* TRACK 2: BASS */}
                <div className="flex-1 min-w-[100px] flex flex-col items-center bg-zinc-950/40 border border-zinc-900 rounded p-2 gap-3 hover:border-orange-900 transition-colors">
                    <div className="text-[10px] font-black text-orange-600 mb-1">BS-II</div>
                    <div className="w-full h-24 bg-zinc-900/50 rounded flex flex-col p-2 gap-2">
                         <div className="flex justify-around items-end h-full gap-1">
                            {Array.from({length: 8}).map((_, i) => <div key={i} className="w-1 bg-orange-900/40 rounded-t" style={{height: `${Math.random()*100}%`}}/>)}
                         </div>
                    </div>
                    <button onClick={() => metalSynth.bassOn(36, 0.8, 0.9)} className="w-full p-2 border border-orange-900 text-orange-900 text-[10px] hover:text-orange-500">CLANG</button>
                    <div className="mt-auto text-orange-900/20 font-black text-xl">02</div>
                </div>

                {/* TRACK 3: DRUMS */}
                <div className="flex-1 min-w-[100px] flex flex-col items-center bg-zinc-950/40 border border-zinc-900 rounded p-2 gap-3 hover:border-zinc-600 transition-colors">
                    <div className="text-[10px] font-black text-zinc-400 mb-1">DR-III</div>
                    <div className="grid grid-cols-2 gap-1 w-full">
                        {['K','S'].map(d => <button key={d} className="h-8 border border-zinc-800 text-[10px] hover:border-zinc-400">{d}</button>)}
                    </div>
                    <div className="flex flex-col gap-1 w-full text-[8px] text-zinc-600 text-center uppercase tracking-widest border-t border-zinc-900 pt-2">
                        <span>Steel</span>
                        <span>Kit</span>
                    </div>
                    <div className="mt-auto text-zinc-800 font-black text-xl">03</div>
                </div>

                {/* TRACK 4: FLUTE */}
                <div className="flex-1 min-w-[100px] flex flex-col items-center bg-zinc-950/40 border border-zinc-900 rounded p-2 gap-3 hover:border-green-800 transition-colors">
                    <div className="text-[10px] font-black text-green-500 mb-1">FL-IV</div>
                    <div className="w-full h-12 bg-green-950/20 border border-green-900/30 rounded flex items-center justify-center">
                        <div className="w-1 h-8 bg-green-500/40 animate-pulse" />
                    </div>
                    <button onClick={() => metalSynth.fluteOn(60, 0.6)} className="w-full p-1 border border-green-950 text-[9px] hover:text-green-400">BLOW</button>
                    <div className="mt-auto text-green-900/20 font-black text-xl">04</div>
                </div>

                {/* TRACK 5: VIOLIN */}
                <div className="flex-1 min-w-[100px] flex flex-col items-center bg-zinc-950/40 border border-zinc-900 rounded p-2 gap-3 hover:border-indigo-800 transition-colors">
                    <div className="text-[10px] font-black text-indigo-400 mb-1">VN-V</div>
                     <div className="w-full h-12 flex gap-0.5 items-center justify-center">
                        {Array.from({length: 5}).map((_, i) => <div key={i} className="w-px h-10 bg-indigo-900" />)}
                    </div>
                    <button onClick={() => metalSynth.violinOn(64, 0.7)} className="w-full p-1 border border-indigo-950 text-[9px] hover:text-indigo-400">BOW</button>
                    <div className="mt-auto text-indigo-900/20 font-black text-xl">05</div>
                </div>

                {/* TRACK 6: AMBIENT */}
                <div className="flex-1 min-w-[100px] flex flex-col items-center bg-zinc-950/40 border border-zinc-900 rounded p-2 gap-3 hover:border-blue-900 transition-colors">
                    <div className="text-[10px] font-black text-blue-500 mb-1">AM-VI</div>
                    <button onClick={handleTriggerBell} className="w-full aspect-square border-2 border-zinc-900 rounded-full flex items-center justify-center text-[10px] hover:border-blue-700">🔔</button>
                    <div className="mt-auto text-blue-900/20 font-black text-xl">06</div>
                </div>

                {/* TRACK 7: VOX I (EXT) */}
                <div className="flex-1 min-w-[100px] flex flex-col items-center bg-zinc-950/40 border border-zinc-900 rounded p-2 gap-3 hover:border-cyan-800 transition-colors">
                    <div className="text-[10px] font-black text-cyan-400 mb-1">VX-I</div>
                    <label className={`w-full flex-1 border border-dashed flex flex-col items-center justify-center text-[8px] transition-all cursor-pointer text-center p-1 ${metalExtVocalBuffer ? 'border-cyan-400 text-cyan-400' : 'border-cyan-950 text-cyan-900 hover:text-cyan-400 hover:border-cyan-400'}`}>
                        {metalExtVocalBuffer ? 'TRACK READY' : 'UPLOAD'}
                        <input type="file" accept="audio/*" className="hidden" onChange={handleFileUploadIsolation} />
                    </label>
                    {metalExtVocalBuffer && (
                        <button 
                            onClick={handleSyncVocalToForge}
                            className="w-full py-0.5 border border-cyan-800 text-[8px] text-cyan-800 hover:text-cyan-400 hover:border-cyan-400"
                        >
                            SYNC TO FORGE
                        </button>
                    )}
                    <div className="mt-auto text-cyan-900/20 font-black text-xl">07</div>
                </div>

                {/* TRACK 8: VOX II (SYN) */}
                <div className="flex-1 min-w-[100px] flex flex-col items-center bg-zinc-950/40 border border-zinc-900 rounded p-2 gap-3 hover:border-green-800 transition-colors">
                    <div className="text-[10px] font-black text-green-600 mb-1">VX-II</div>
                    <div className="flex flex-col gap-1 w-full">
                        <button onClick={() => setMetalVocalGender(metalVocalGender === 'male' ? 'female' : 'male')} className="text-[8px] border border-zinc-800 py-0.5 uppercase">{metalVocalGender}</button>
                        <button onClick={handleTriggerSynthVox} className="py-2 border border-green-950 text-[9px] text-green-900 hover:text-green-500">GROWL</button>
                    </div>
                    <div className="mt-auto text-green-900/20 font-black text-xl">08</div>
                </div>
            </div>

            {/* THE MASTER FORGE SEQUENCER */}
            <div className="flex-1 min-h-[300px] overflow-y-auto pr-1 custom-scrollbar">
                <MetalSequencer />
            </div>
        </div>
    )
}
