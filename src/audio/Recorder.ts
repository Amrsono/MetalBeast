// Recorder.ts – Live recording using MediaRecorder + WAV export

import { AudioEngine } from './AudioEngine'

export class Recorder {
    private engine: AudioEngine
    private mediaRecorder: MediaRecorder | null = null
    private chunks: Blob[] = []
    private dest: MediaStreamAudioDestinationNode | null = null
    public isRecording = false

    constructor() {
        this.engine = AudioEngine.getInstance()
    }

    start() {
        const { ctx, masterOut } = this.engine
        this.dest = ctx.createMediaStreamDestination()
        masterOut.connect(this.dest)
        this.chunks = []
        this.mediaRecorder = new MediaRecorder(this.dest.stream, {
            mimeType: 'audio/webm;codecs=opus',
        })
        this.mediaRecorder.ondataavailable = (e) => {
            if (e.data.size > 0) this.chunks.push(e.data)
        }
        this.mediaRecorder.start(100)
        this.isRecording = true
    }

    stop(): Promise<Blob> {
        return new Promise((resolve) => {
            if (!this.mediaRecorder) return resolve(new Blob())
            this.mediaRecorder.onstop = () => {
                const blob = new Blob(this.chunks, { type: 'audio/webm' })
                if (this.dest) {
                    this.engine.masterOut.disconnect(this.dest)
                    this.dest = null
                }
                this.isRecording = false
                resolve(blob)
            }
            this.mediaRecorder.stop()
        })
    }

    downloadBlob(blob: Blob, filename = 'beast-recording.webm') {
        const url = URL.createObjectURL(blob)
        const a = document.createElement('a')
        a.href = url
        a.download = filename
        a.click()
        URL.revokeObjectURL(url)
    }
}
