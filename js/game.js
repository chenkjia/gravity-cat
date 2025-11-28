import { Program } from "./program.js";
import { generateAssets } from "./assetgen.js";
import { Puzzle } from "./puzzle.js";
import { LEVEL_DATA } from "./leveldata.js";
import { drawFrame } from "./frame.js";
import { TILE_HEIGHT, TILE_WIDTH } from "./tilesize.js";
import { Menu, MenuButton } from "./menu.js";
import { LevelMenu } from "./levelmenu.js";
import { Transition } from "./transition.js";
const LEVEL_CLEAR_ANIMATION_TIME = 120;
const WATER_COLORS = ["#92dbff", "#49b6ff", "#248fdb"];
const WATER_YOFF = [0, 2, 8];
const ENDING_TEXT = `   CONGRATULATIONS!

YOU HAVE BEATEN THE GAME!
I HEREBY DECLARE YOU THE
MASTER OF THE GRAVITY.`;
const HINT_WIDTH = 352;
const HINTS = [
    "   HINT: COLLECT ALL GEMS TO WIN THE STAGE.",
    "   HINT: YOU NEED TO KEEP ALL HUMANS ALIVE."
];
const CONTROLS_APPEAR_TIME = 30;
const BOX_COLORS = ["#000049", "#929292", "#ffffff"];
export class Game extends Program {
    constructor(audioCtx) {
        super(audioCtx, 256, 192, [
            { id: 0 /* Controls.Right */, keys: ["ArrowRight", "KeyD"], specialKeys: [], prevent: true },
            { id: 2 /* Controls.Left */, keys: ["ArrowLeft", "KeyA"], specialKeys: [], prevent: true },
            { id: 1 /* Controls.Up */, keys: ["ArrowUp", "KeyW"], specialKeys: [], prevent: true },
            { id: 3 /* Controls.Down */, keys: ["ArrowDown", "KeyS"], specialKeys: [], prevent: true },
            { id: 4 /* Controls.Select */, keys: ["Space", "Enter"], specialKeys: [], prevent: true },
            { id: 5 /* Controls.Restart */, keys: [], specialKeys: ["r", "R"], prevent: true },
            { id: 6 /* Controls.Undo */, keys: ["Backspace"], specialKeys: [], prevent: true },
            { id: 7 /* Controls.Back */, keys: ["Escape"], specialKeys: [], prevent: false },
            { id: 8 /* Controls.Pause */, keys: ["Escape", "Enter"], specialKeys: [], prevent: false }
        ]);
        this.backgroundTimer = 0.0;
        this.levelClearTimer = 0.0;
        this.levelClearInitiated = false;
        this.endingTimer = 0.0;
        this.hintTimer = 0;
        this.levelIndex = 1;
        this.scene = 1 /* Scene.LevelMenu */;
        // Redundant
        this.puzzle = new Puzzle(LEVEL_DATA[this.levelIndex - 1]);
        this.pauseMenu = new Menu([
            new MenuButton("RESUME", () => true),
            new MenuButton("UNDO", () => {
                this.puzzle.undo();
                return true;
            }),
            new MenuButton("RESTART", () => {
                this.puzzle.restart();
                return true;
            }),
            new MenuButton(this.audio.getStateString(), () => {
                this.audio.toggleAudio();
                this.pauseMenu.changeMenuText(3, this.audio.getStateString());
                return false;
            }),
            new MenuButton("QUIT", () => {
                this.transition.activate(1 /* TransitionType.Fade */, 1.0 / 20.0, true, () => {
                    this.scene = 1 /* Scene.LevelMenu */;
                });
                return true;
            })
        ]);
        this.levelMenu = new LevelMenu(this.canvas.width, this.canvas.height, (i) => {
            const cursorPos = this.levelMenu.getCursorCenter();
            this.transition.activate(2 /* TransitionType.Circle */, 1.0 / 30.0, true, () => {
                this.scene = 0 /* Scene.Game */;
                this.changeLevel(i + 1);
                this.hintTimer = 0;
                this.transition.setCenter(this.canvas.width / 2, this.canvas.height / 2);
            }, cursorPos.x, cursorPos.y);
        });
        this.transition = new Transition(this.canvas.width, this.canvas.height);
        // Load progress and setup level menu
        this.levelMenu.loadProgress();
        if (this.levelMenu.everythingCleared()) {
            this.changeLevel(13);
            this.hintTimer = 0;
            this.scene = 0 /* Scene.Game */;
        }
    }
    changeLevel(newLevel) {
        this.levelIndex = newLevel;
        this.puzzle = new Puzzle(LEVEL_DATA[newLevel - 1]);
        this.levelClearInitiated = false;
        this.levelClearTimer = 0.0;
    }
    updateGameScene() {
        const HINT_SPEED = 0.25;
        const BACKGROUND_ANIMATION_SPEED = 1.0 / 240.0;
        if (this.pauseMenu.isActive()) {
            this.pauseMenu.update(this.controller, this.audio, this.assets, true);
            return;
        }
        this.hintTimer = (this.hintTimer + HINT_SPEED * this.tick) % HINT_WIDTH;
        if (!this.puzzle.hasCleared() &&
            this.controller.getAction(8 /* Controls.Pause */).state == 3 /* InputState.Pressed */) {
            this.audio.playSample(this.assets.getSample(10 /* SampleIndex.Pause */), 0.60);
            this.pauseMenu.activate(0);
            return;
        }
        this.puzzle.update(this.controller, this.audio, this.assets, this.tick);
        this.backgroundTimer = (this.backgroundTimer + BACKGROUND_ANIMATION_SPEED) % 1.0;
        if (this.puzzle.hasCleared()) {
            if (!this.levelClearInitiated) {
                this.audio.playSample(this.assets.getSample(5 /* SampleIndex.LevelClear */), 0.60);
                this.levelClearInitiated = true;
            }
            this.levelClearTimer += this.tick;
            if (this.levelClearTimer >= LEVEL_CLEAR_ANIMATION_TIME) {
                this.transition.activate(1 /* TransitionType.Fade */, 1.0 / 20.0, true, () => {
                    if (this.levelIndex == 13) {
                        this.scene = 2 /* Scene.Ending */;
                        return;
                    }
                    this.levelMenu.markLevelAsCleared(this.levelIndex - 1);
                    if (this.levelMenu.everythingCleared()) {
                        this.changeLevel(13);
                        return;
                    }
                    this.scene = 1 /* Scene.LevelMenu */;
                });
            }
            return;
        }
        // Restart
        if (this.controller.getAction(5 /* Controls.Restart */).state == 3 /* InputState.Pressed */) {
            this.audio.playSample(this.assets.getSample(9 /* SampleIndex.Restart */), 0.60);
            this.puzzle.restart();
        }
        // Undo
        if (this.controller.getAction(6 /* Controls.Undo */).state == 3 /* InputState.Pressed */) {
            this.audio.playSample(this.assets.getSample(8 /* SampleIndex.Undo */), 0.50);
            this.puzzle.undo();
        }
    }
    updateEnding() {
        const ENDING_TIME = 300;
        this.endingTimer += this.tick;
        if (this.endingTimer >= ENDING_TIME) {
            this.transition.activate(1 /* TransitionType.Fade */, 1.0 / 30.0, true, () => {
                this.scene = 1 /* Scene.LevelMenu */;
                this.endingTimer = 0.0; // Reset timer when transitioning away
            });
        }
    }
    drawLevelClearScreen() {
        const LEVEL_CLEAR_ANIMATION_STOP_TIME = 30;
        const canvas = this.canvas;
        const bmpLevelClear = this.assets.getBitmap(9 /* BitmapIndex.LevelClear */);
        const dx = canvas.width / 2 - bmpLevelClear.width / 2;
        const dy = canvas.height / 2 - bmpLevelClear.height / 2;
        const t = Math.min(1.0, this.levelClearTimer / LEVEL_CLEAR_ANIMATION_STOP_TIME);
        const shiftx = (canvas.width / 2 + bmpLevelClear.width / 2) * (1.0 - t);
        canvas.setColor("rgba(0,0,0,0.40)");
        canvas.fillRect();
        for (let i = 0; i < 2; ++i) {
            const dir = -1 + 2 * (1 - i);
            const shifty = bmpLevelClear.height / 2 * i;
            canvas.drawBitmap(bmpLevelClear, 0 /* Flip.None */, dx + dir * shiftx, dy + shifty, 0, shifty, bmpLevelClear.width, bmpLevelClear.height / 2);
        }
    }
    drawBackground() {
        const CLOUD_Y = 88;
        const canvas = this.canvas;
        canvas.clearScreen("#49b6ff");
        const bmp = this.assets.getBitmap(8 /* BitmapIndex.Background */);
        // Clouds
        const loop = Math.ceil(canvas.width / bmp.width) + 1;
        const shiftx = (this.backgroundTimer * bmp.width) | 0;
        for (let x = 0; x < loop; ++x) {
            canvas.drawBitmap(bmp, 0 /* Flip.None */, x * bmp.width - shiftx, CLOUD_Y, 0, 0, 128, 64);
        }
        // Water
        const waterSurface = CLOUD_Y + 64;
        for (let y = 0; y < 3; ++y) {
            canvas.setColor(WATER_COLORS[y]);
            const dy = waterSurface + WATER_YOFF[y];
            canvas.fillRect(0, dy, canvas.width, canvas.height - dy);
        }
        // Sun
        canvas.drawBitmap(bmp, 0 /* Flip.None */, canvas.width - 56, 8, 0, 64, 48, 48);
    }
    drawHint() {
        const canvas = this.canvas;
        if (this.levelIndex > HINTS.length) {
            return;
        }
        const bmpFontYellow = this.assets.getBitmap(3 /* BitmapIndex.FontYellow */);
        canvas.setColor("rgba(0,0,0,0.33)");
        canvas.fillRect(0, canvas.height - 20, canvas.width, 16);
        for (let i = 0; i < 2; ++i) {
            canvas.drawText(bmpFontYellow, HINTS[this.levelIndex - 1], -this.hintTimer + i * HINT_WIDTH, canvas.height - 16, -1);
        }
    }
    drawGameScene() {
        const canvas = this.canvas;
        this.drawBackground();
        this.puzzle.setCamera(canvas);
        drawFrame(canvas, this.assets, this.puzzle.width * TILE_WIDTH, this.puzzle.height * TILE_HEIGHT);
        this.puzzle.draw(canvas, this.assets);
        canvas.moveTo();
        canvas.drawText(this.assets.getBitmap(4 /* BitmapIndex.FontOutlinesWhite */), `LEVEL ${this.levelIndex}`, canvas.width / 2, 5, -7, 0, 1 /* Align.Center */, Math.PI * 2, 2, this.backgroundTimer * Math.PI * 6);
        this.drawHint();
        if (this.pauseMenu.isActive()) {
            this.pauseMenu.draw(canvas, this.assets, 2, 2, 0.50);
            return;
        }
        if (this.puzzle.hasCleared()) {
            this.drawLevelClearScreen();
        }
        // canvas.drawBitmap(this.assets.getBitmap(BitmapIndex.Terrain));
    }
    drawEnding() {
        const canvas = this.canvas;
        canvas.clearScreen("#000000");
        const bmpFont = this.assets.getBitmap(2 /* BitmapIndex.FontWhite */);
        canvas.drawText(bmpFont, ENDING_TEXT, canvas.width / 2 - 25 * 3.5, 64, -1, 4);
    }
    onInit() {
        this.assets.loadBitmaps([
            { id: 0 /* BitmapIndex.FontRaw */, path: "f.png" },
            { id: 1 /* BitmapIndex.BaseRaw */, path: "b.png" }
        ]);
    }
    onLoad() {
        generateAssets(this.assets, this.audio);
    }
    onUpdate() {
        const TITLE_SCREEN_BACKGROUND_SPEED = 1.0 / 480;
        if (this.transition.isActive()) {
            this.transition.update(this.tick);
            return;
        }
        switch (this.scene) {
            case 0 /* Scene.Game */:
                this.updateGameScene();
                break;
            case 1 /* Scene.LevelMenu */:
                this.levelMenu.update(this.controller, this.audio, this.assets, this.tick);
                break;
            case 2 /* Scene.Ending */:
                this.updateEnding();
                break;
            default:
                break;
        }
    }
    onRedraw() {
        switch (this.scene) {
            case 0 /* Scene.Game */:
                this.drawGameScene();
                break;
            case 1 /* Scene.LevelMenu */:
                this.levelMenu.draw(this.canvas, this.assets);
                break;
            case 2 /* Scene.Ending */:
                this.drawEnding();
                break;
            default:
                break;
        }
        this.transition.draw(this.canvas);
    }
}
