// App.tsx – Root layout: Header + main panel switcher

import { useAppStore } from './store/useAppStore'
import { Header } from './components/layout/Header'
import { DrumSequencer } from './components/sequencer/DrumSequencer'
import { PianoRoll } from './components/pianoroll/PianoRoll'
import { SynthPanel } from './components/synth/SynthPanel'
import { SamplerBank } from './components/sampler/SamplerBank'
import { Mixer } from './components/mixer/Mixer'
import { VirtualDecks } from './components/dj/VirtualDecks'
import { EffectsRack } from './components/effects/EffectsRack'

export default function App() {
    const { activePanel } = useAppStore()

    return (
        <div className="flex flex-col h-full w-full overflow-hidden" style={{ background: '#0a0a0f' }}>
            <Header />
            <main className="flex-1 overflow-hidden p-3">
                {activePanel === 'sequencer' && (
                    <div className="h-full flex flex-col gap-3 overflow-y-auto">
                        <DrumSequencer />
                        <div className="text-xs text-text-muted text-center font-mono py-2">
                            Click steps to program drums · Press ▶ to play · Switch panels with the nav buttons above
                        </div>
                    </div>
                )}
                {activePanel === 'pianoroll' && (
                    <div className="h-full flex flex-col gap-3 overflow-y-auto">
                        <PianoRoll />
                    </div>
                )}
                {activePanel === 'synth' && (
                    <div className="h-full overflow-y-auto">
                        <SynthPanel />
                    </div>
                )}
                {activePanel === 'sampler' && (
                    <div className="h-full overflow-y-auto">
                        <SamplerBank />
                    </div>
                )}
                {activePanel === 'mixer' && (
                    <div className="h-full overflow-y-auto">
                        <Mixer />
                    </div>
                )}
                {activePanel === 'dj' && (
                    <div className="h-full overflow-y-auto">
                        <VirtualDecks />
                    </div>
                )}
                {activePanel === 'effects' && (
                    <div className="h-full overflow-y-auto">
                        <EffectsRack />
                    </div>
                )}
            </main>

            {/* Status bar */}
            <footer className="flex items-center gap-4 px-4 py-1 border-t border-border text-xs font-mono text-text-muted"
                style={{ background: '#0a0a0f', height: 24 }}>
                <span style={{ color: '#00d4ff' }}>BEAST DAW v1.0</span>
                <span>·</span>
                <span>Web Audio API</span>
                <span>·</span>
                <span>Click anywhere to unlock audio</span>
                <div className="flex-1" />
                <span>React 18 + Vite + TypeScript</span>
            </footer>
        </div>
    )
}
