import { negMod } from "./math.js";
const BOX_COLORS = ["#00246d", "#929292", "#ffffff", "#000000"];
const drawBox = (canvas, dx, dy, dw, dh) => {
    const SHADOW_OFFSET = 2;
    const extraThickness = BOX_COLORS.length - 1;
    // Shadow
    canvas.setColor("rgba(0,0,0,0.33)");
    canvas.fillRect(dx - extraThickness + SHADOW_OFFSET, dy - extraThickness + SHADOW_OFFSET, dw + extraThickness * 2, dh + extraThickness * 2);
    // The box, THE BOX!
    for (let i = BOX_COLORS.length - 1; i >= 0; --i) {
        canvas.setColor(BOX_COLORS[i]);
        canvas.fillRect(dx - i, dy - i, dw + i * 2, dh + i * 2);
    }
};
export class MenuButton {
    get text() {
        return this.buttonText;
    }
    constructor(text, callback) {
        this.buttonText = text;
        this.callback = callback;
    }
    evaluate() {
        return this.callback();
    }
    changeText(newText) {
        this.buttonText = newText;
    }
}
export class Menu {
    constructor(buttons, makeActive = false) {
        this.cursorPos = 0;
        this.buttons = buttons;
        this.active = makeActive;
        this.width = Math.max(...this.buttons.map(b => b.text.length + 2));
        this.height = this.buttons.length;
    }
    changeMenuText(buttonIndex, newText) {
        this.buttons[buttonIndex].changeText(newText);
        if (newText.length >= this.width - 2) {
            this.width = newText.length + 2;
        }
    }
    activate(cursorPos = this.cursorPos) {
        this.cursorPos = negMod(cursorPos, this.buttons.length);
        this.active = true;
    }
    update(controller, audio, assets, canQuit = false) {
        if (!this.active) {
            return;
        }
        if (canQuit && controller.getAction(7 /* Controls.Back */).state == 3 /* InputState.Pressed */) {
            audio.playSample(assets.getSample(7 /* SampleIndex.Choose */), 0.60);
            this.active = false;
            return;
        }
        const oldPos = this.cursorPos;
        if (controller.getAction(1 /* Controls.Up */).state == 3 /* InputState.Pressed */) {
            --this.cursorPos;
        }
        else if (controller.getAction(3 /* Controls.Down */).state == 3 /* InputState.Pressed */) {
            ++this.cursorPos;
        }
        if (oldPos != this.cursorPos) {
            this.cursorPos = negMod(this.cursorPos, this.buttons.length);
            audio.playSample(assets.getSample(6 /* SampleIndex.Select */), 0.50);
        }
        if (controller.getAction(4 /* Controls.Select */).state == 3 /* InputState.Pressed */) {
            if (this.buttons[this.cursorPos].evaluate()) {
                this.active = false;
            }
            audio.playSample(assets.getSample(7 /* SampleIndex.Choose */), 0.60);
        }
    }
    draw(canvas, assets, xoff = 0, yoff = 0, darkenAlpha = 0.0) {
        const FONT_YOFF = 12;
        if (!this.active) {
            return;
        }
        if (darkenAlpha > 0.0) {
            canvas.setColor(`rgba(0,0,0,${darkenAlpha})`);
            canvas.fillRect();
        }
        const dx = canvas.width / 2 - this.width * 4;
        const dy = canvas.height / 2 - this.height * FONT_YOFF / 2;
        const bmpFontWhite = assets.getBitmap(2 /* BitmapIndex.FontWhite */);
        const bmpFontYellow = assets.getBitmap(3 /* BitmapIndex.FontYellow */);
        // Box
        drawBox(canvas, dx, dy, this.width * 8 + xoff * 2, this.height * FONT_YOFF + yoff * 2);
        // Text
        for (let i = 0; i < this.buttons.length; ++i) {
            const b = this.buttons[i];
            const text = (i == this.cursorPos ? "$%" : "") + b.text;
            const font = i == this.cursorPos ? bmpFontYellow : bmpFontWhite;
            canvas.drawText(font, text, dx + xoff + 2, dy + yoff + 2 + i * FONT_YOFF, -1);
        }
    }
    isActive() {
        return this.active;
    }
    setCursor(pos) {
        this.cursorPos = negMod(pos, this.buttons.length - 1);
    }
}
