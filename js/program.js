import { Controller } from "./controller.js";
import { RenderTarget } from "./gfx.js";
import { Assets } from "./assets.js";
import { AudioPlayer } from "./audioplayer.js";
export class Program {
    constructor(audioCtx, canvasWidth, canvasHeight, controllerActions, ticksPerSecond = 60, globalAudioVolume = 0.60) {
        this.timeSum = 0.0;
        this.oldTime = 0.0;
        this.initialized = false;
        this.tick = 1.0;
        this.canvas = new RenderTarget(canvasWidth, canvasHeight, true);
        this.controller = new Controller(controllerActions);
        this.audio = new AudioPlayer(audioCtx, globalAudioVolume);
        this.assets = new Assets();
        ticksPerSecond = Math.max(1, ticksPerSecond) | 0;
        this.tick = 1.0 / ticksPerSecond / (1.0 / 60.0);
    }
    loop(ts) {
        const MAX_REFRESH_COUNT = 5;
        const BASE_FRAME_TIME = 1000.0 / 60.0;
        const frameTime = BASE_FRAME_TIME * this.tick;
        const loaded = this.assets.loaded;
        this.timeSum = Math.min(this.timeSum + (ts - this.oldTime), MAX_REFRESH_COUNT * frameTime);
        this.oldTime = ts;
        const refreshScreen = this.timeSum >= frameTime;
        let firstFrame = true;
        for (; this.timeSum >= frameTime; this.timeSum -= frameTime) {
            this.controller.preUpdate();
            if (this.initialized) {
                this.onUpdate();
            }
            if (loaded && !this.initialized) {
                this.onLoad();
                this.initialized = true;
            }
            if (firstFrame) {
                this.controller.postUpdate();
                firstFrame = false;
            }
        }
        if (refreshScreen && loaded) {
            this.onRedraw();
        }
        window.requestAnimationFrame((ts) => this.loop(ts));
    }
    run() {
        this.onInit();
        this.loop(0.0);
    }
    // NOTE: I could have onInit?() instead, but defining
    // these make some Closure warning go away (although I 
    // did lose 5 bytes in the process...)
    onInit() { }
    ;
    onLoad() { }
    ;
    onUpdate() { }
    ;
    onRedraw() { }
    ;
}
