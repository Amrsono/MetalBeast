// Clock.ts – Sample-accurate step sequencer clock using lookahead scheduling

import { AudioEngine } from './AudioEngine'

export type StepCallback = (step: number, time: number) => void

export class Clock {
    private engine: AudioEngine
    private bpm = 120
    private steps = 16
    private currentStep = 0
    private nextStepTime = 0
    private timerID: ReturnType<typeof setTimeout> | null = null
    private lookahead = 0.1   // seconds ahead to schedule
    private scheduleInterval = 25 // ms between scheduler calls
    private callbacks: StepCallback[] = []
    private running = false

    constructor() {
        this.engine = AudioEngine.getInstance()
    }

    setBPM(bpm: number) {
        this.bpm = Math.max(40, Math.min(240, bpm))
    }

    onStep(cb: StepCallback) { this.callbacks.push(cb) }
    removeCallback(cb: StepCallback) {
        this.callbacks = this.callbacks.filter(c => c !== cb)
    }
    clearCallbacks() { this.callbacks = [] }

    start() {
        if (this.running) return
        this.engine.resume()
        this.running = true
        this.currentStep = 0
        this.nextStepTime = this.engine.ctx.currentTime + 0.05
        this.schedule()
    }

    stop() {
        this.running = false
        if (this.timerID !== null) clearTimeout(this.timerID)
        this.timerID = null
        this.currentStep = 0
    }

    getStep() { return this.currentStep }

    private stepDuration() { return 60 / this.bpm / 4 } // 16th notes

    private schedule() {
        const now = this.engine.ctx.currentTime
        while (this.nextStepTime < now + this.lookahead) {
            this.callbacks.forEach(cb => cb(this.currentStep, this.nextStepTime))
            this.nextStepTime += this.stepDuration()
            this.currentStep = (this.currentStep + 1) % this.steps
        }
        if (this.running) {
            this.timerID = setTimeout(() => this.schedule(), this.scheduleInterval)
        }
    }
}
