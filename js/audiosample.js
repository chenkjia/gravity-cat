import { clamp } from "./math.js";
const TYPE_LOOKUP = ["square", "triangle", "sawtooth", "sine"];
;
;
export class AudioSample {
    constructor(ctx, sequence, baseVolume, type, ramp, attack = 1.0) {
        this.attack = 0.0;
        this.oscillator = undefined;
        this.ctx = ctx;
        this.baseSequence = Array.from(sequence);
        this.baseVolume = baseVolume;
        this.type = type;
        this.ramp = ramp;
        this.attack = attack;
    }
    play(volume) {
        const functions = ["setValueAtTime", "linearRampToValueAtTime", "exponentialRampToValueAtTime"];
        const time = this.ctx.currentTime;
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const func = functions[this.ramp];
        osc.type = TYPE_LOOKUP[this.type] ?? "square";
        volume *= this.baseVolume;
        let latestVolume = this.baseSequence[2] * volume;
        osc.frequency.setValueAtTime(this.baseSequence[0], time);
        gain.gain.setValueAtTime(this.attack * latestVolume, time);
        // TODO (from last year...): 
        // It feels weird to start from index 0 since
        // the first "note" is assigned twice. However, it does
        // not seem to play anything otherwise
        let timer = 0.0;
        for (let i = 0; i < this.baseSequence.length; i += 3) {
            const freq = this.baseSequence[i];
            const len = this.baseSequence[i + 1];
            latestVolume = clamp(this.baseSequence[i + 2] * volume, 0.0001, 1.0);
            osc.frequency[func](freq, time + timer);
            gain.gain[func](latestVolume, time + timer);
            timer += 1.0 / 60.0 * len;
        }
        gain.gain.exponentialRampToValueAtTime(latestVolume * 0.50, time + timer);
        osc.connect(gain).connect(this.ctx.destination);
        osc.start(time);
        osc.stop(time + timer);
        osc.onended = () => osc.disconnect();
        this.oscillator?.disconnect();
        this.oscillator = osc;
    }
}
