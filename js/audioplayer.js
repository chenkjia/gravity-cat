import { AudioSample } from "./audiosample.js";
export class AudioPlayer {
    constructor(ctx, globalVolume = 0.60) {
        this.enabled = true;
        this.globalVolume = globalVolume;
        this.ctx = ctx;
    }
    createSample(sequence, baseVolume = 1.0, type = 0 /* OscType.Square */, ramp = 2 /* Ramp.Exponential */, attackTime = 0.40) {
        return new AudioSample(this.ctx, sequence, baseVolume, type, ramp, attackTime);
    }
    playSample(sample, volume = 0.60) {
        if (!this.enabled) {
            return;
        }
        try {
            sample.play(volume * this.globalVolume);
        }
        catch (e) { }
    }
    toggleAudio(state = !this.enabled) {
        this.enabled = state;
    }
    getStateString() {
        return "AUDIO: " + (this.enabled ? "ON " : "OFF");
    }
}
