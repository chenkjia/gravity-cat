import { Vector } from "./vector.js";
import { negMod } from "./math.js";
import { approachValue } from "./utility.js";
import { saveProgress, loadProgress } from "./savedata.js";
const BACKGROUND_COLORS = ["#6db6ff", "#4992db"];
const BUTTON_COLORS = [
    ["#000000", "#b66d00", "#ffb649"],
    ["#000000", "#db6d00", "#ffdb6d"],
    ["#000000", "#499200", "#92db00"],
    ["#000000", "#6db600", "#dbff49"]
];
const BUTTON_COUNT_H = 4;
const BUTTON_COUNT_V = 3;
const BOX_WIDTH = 32;
const BOX_HEIGHT = 24;
const BOX_OFF_X = 16;
const BOX_OFF_Y = 16;
const BUTTONS_TOP_OFF = 0;
const CURSOR_MOVE_SPEED = 1.0 / 12.0;
export class LevelMenu {
    constructor(screenWidth, screenHeight, selectEvent) {
        this.moveTimer = 0.0;
        this.cursorMoving = false;
        this.backgroundTimer = 0.0;
        this.cursorPos = Vector.zero();
        this.cursorTarget = Vector.zero();
        this.cursorRenderPos = Vector.zero();
        this.selectEvent = selectEvent;
        this.buttonDepths = (new Array(BUTTON_COUNT_H * BUTTON_COUNT_V)).fill(0.0);
        this.clearedLevels = (new Array(BUTTON_COUNT_H * BUTTON_COUNT_V)).fill(false);
        this.screenWidth = screenWidth;
        this.screenHeight = screenHeight;
        this.computeCursorRenderPosition();
    }
    updateButtonDepths(tick) {
        for (let y = 0; y < BUTTON_COUNT_V; ++y) {
            for (let x = 0; x < BUTTON_COUNT_H; ++x) {
                const index = y * BUTTON_COUNT_H + x;
                const active = this.cursorTarget.x == x && this.cursorTarget.y == y;
                const target = Number(active);
                this.buttonDepths[index] = approachValue(this.buttonDepths[index], target, CURSOR_MOVE_SPEED * tick);
            }
        }
    }
    computeCursorRenderPosition() {
        const w = BUTTON_COUNT_H * BOX_WIDTH + (BUTTON_COUNT_H - 1) * BOX_OFF_X;
        const h = BUTTON_COUNT_V * BOX_HEIGHT + (BUTTON_COUNT_V - 1) * BOX_OFF_Y;
        const cornerx = this.screenWidth / 2 - w / 2;
        const cornery = this.screenHeight / 2 - h / 2 + BUTTONS_TOP_OFF;
        const cursorx = (1.0 - this.moveTimer) * this.cursorPos.x + this.moveTimer * this.cursorTarget.x;
        const cursory = (1.0 - this.moveTimer) * this.cursorPos.y + this.moveTimer * this.cursorTarget.y;
        this.cursorRenderPos.x = cornerx + cursorx * (BOX_WIDTH + BOX_OFF_X) + BOX_WIDTH / 2;
        this.cursorRenderPos.y = cornery + cursory * (BOX_HEIGHT + BOX_OFF_Y) + BOX_HEIGHT / 2;
    }
    drawBackground(canvas) {
        const loopx = ((canvas.width / 32) | 0) + 1;
        const loopy = ((canvas.height / 32) | 0) + 1;
        const shift = (this.backgroundTimer % 1) * 32;
        for (let y = 0; y < loopy; ++y) {
            for (let x = 0; x < loopx; ++x) {
                canvas.setColor(BACKGROUND_COLORS[Number(x % 2 == y % 2)]);
                canvas.fillRect(x * 32 - shift, (y - 1) * 32 + shift, 32, 32);
            }
        }
    }
    drawBoxes(canvas, assets) {
        const BOX_DEPTH = 6;
        const BOX_ACTIVE_DEPTH = 2;
        const w = BUTTON_COUNT_H * BOX_WIDTH + (BUTTON_COUNT_H - 1) * BOX_OFF_X;
        const h = BUTTON_COUNT_V * BOX_HEIGHT + (BUTTON_COUNT_V - 1) * BOX_OFF_Y;
        const cornerx = canvas.width / 2 - w / 2;
        const cornery = canvas.height / 2 - h / 2 + BUTTONS_TOP_OFF;
        const bmpFont = assets.getBitmap(4 /* BitmapIndex.FontOutlinesWhite */);
        let i = 1;
        for (let y = 0; y < BUTTON_COUNT_V; ++y) {
            const dy = cornery + (BOX_HEIGHT + BOX_OFF_Y) * y;
            for (let x = 0; x < BUTTON_COUNT_H; ++x) {
                const dx = cornerx + (BOX_WIDTH + BOX_OFF_X) * x;
                const active = x == this.cursorPos.x && y == this.cursorPos.y;
                const buttonDepth = this.buttonDepths[y * BUTTON_COUNT_H + x];
                const depthShift = ((BOX_DEPTH - BOX_ACTIVE_DEPTH) * buttonDepth) | 0;
                const levelCleared = this.clearedLevels[y * BUTTON_COUNT_H + x];
                const colorArray = BUTTON_COLORS[Number(active) + Number(levelCleared) * 2];
                canvas.setColor(colorArray[0]);
                canvas.fillRect(dx, dy + depthShift, BOX_WIDTH, BOX_HEIGHT + BOX_DEPTH - depthShift);
                canvas.setColor(colorArray[1]);
                canvas.fillRect(dx + 1, dy + depthShift + 1, BOX_WIDTH - 2, BOX_HEIGHT + BOX_DEPTH - 2 - depthShift);
                canvas.setColor(colorArray[2]);
                canvas.fillRect(dx + 1, dy + depthShift + 1, BOX_WIDTH - 2, BOX_HEIGHT - 2);
                canvas.drawText(bmpFont, `${i}`, dx + BOX_WIDTH / 2, dy + depthShift + BOX_HEIGHT / 2 - 7, -8, 0, 1 /* Align.Center */);
                ++i;
            }
        }
        // Cursor
        const bmpBase = assets.getBitmap(5 /* BitmapIndex.Base */);
        const handx = this.cursorRenderPos.x + BOX_WIDTH / 6.0;
        const handy = this.cursorRenderPos.y + BOX_HEIGHT / 4.0;
        const shifty = Math.round(Math.sin(this.backgroundTimer * Math.PI * 4));
        canvas.drawBitmap(bmpBase, 0 /* Flip.None */, handx, handy + shifty, 0, 64, 16, 16);
    }
    update(controller, audio, assets, tick) {
        const BACKGROUND_SPEED = 1.0 / 60.0;
        this.backgroundTimer = (this.backgroundTimer + BACKGROUND_SPEED * tick) % 4.0;
        this.updateButtonDepths(tick);
        if (controller.getAction(4 /* Controls.Select */).state == 3 /* InputState.Pressed */) {
            audio.playSample(assets.getSample(7 /* SampleIndex.Choose */), 0.60);
            this.cursorMoving = false;
            this.cursorPos.makeEqual(this.cursorTarget);
            this.selectEvent(this.cursorPos.y * 4 + this.cursorPos.x);
        }
        this.computeCursorRenderPosition();
        if (this.cursorMoving) {
            this.moveTimer += CURSOR_MOVE_SPEED * tick;
            if (this.moveTimer >= 1.0) {
                this.cursorMoving = false;
                this.moveTimer = 0.0;
                this.cursorPos.makeEqual(this.cursorTarget);
            }
            return;
        }
        const right = controller.getAction(0 /* Controls.Right */);
        const up = controller.getAction(1 /* Controls.Up */);
        const left = controller.getAction(2 /* Controls.Left */);
        const down = controller.getAction(3 /* Controls.Down */);
        const maxTimestamp = Math.max(right.timestamp, up.timestamp, left.timestamp, down.timestamp);
        if ((right.state & 1 /* InputState.DownOrPressed */) != 0 && right.timestamp >= maxTimestamp) {
            ++this.cursorTarget.x;
        }
        else if ((left.state & 1 /* InputState.DownOrPressed */) != 0 && left.timestamp >= maxTimestamp) {
            --this.cursorTarget.x;
        }
        else if ((down.state & 1 /* InputState.DownOrPressed */) != 0 && down.timestamp >= maxTimestamp) {
            ++this.cursorTarget.y;
        }
        else if ((up.state & 1 /* InputState.DownOrPressed */) != 0 && up.timestamp >= maxTimestamp) {
            --this.cursorTarget.y;
        }
        this.cursorTarget.x = negMod(this.cursorTarget.x, 4);
        this.cursorTarget.y = negMod(this.cursorTarget.y, 3);
        if (this.cursorTarget.x != this.cursorPos.x ||
            this.cursorTarget.y != this.cursorPos.y) {
            this.cursorMoving = true;
            this.moveTimer = 0.0;
            audio.playSample(assets.getSample(6 /* SampleIndex.Select */), 0.50);
        }
    }
    draw(canvas, assets) {
        const HEADER_Y = 12;
        this.drawBackground(canvas);
        // Header
        canvas.drawText(assets.getBitmap(4 /* BitmapIndex.FontOutlinesWhite */), "SELECT A LEVEL", canvas.width / 2, HEADER_Y, -7, 0, 1 /* Align.Center */, Math.PI * 4, 2, this.backgroundTimer * Math.PI * 2);
        // Boxes
        this.drawBoxes(canvas, assets);
    }
    getCursorCenter() {
        return this.cursorRenderPos.clone();
    }
    markLevelAsCleared(index) {
        this.clearedLevels[index] = true;
        saveProgress(this.clearedLevels);
    }
    everythingCleared() {
        for (const v of this.clearedLevels) {
            if (!v) {
                return false;
            }
        }
        return true;
    }
    loadProgress() {
        this.clearedLevels.length = 0;
        this.clearedLevels = loadProgress();
    }
}
