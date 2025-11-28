import { clamp } from "./math.js";
import { Vector } from "./vector.js";
;
;
const createCanvas = (width, height, embed = true) => {
    let div = null;
    if (embed) {
        div = document.createElement("div");
        div.id = "d"; // TODO: Does this have any purpose?
        div.setAttribute("style", "position: absolute; top: 0; left: 0; z-index: -1;");
    }
    const canvas = document.createElement("canvas");
    canvas.setAttribute("style", "position: absolute;" +
        "z-index: -1;" +
        "image-rendering: optimizeSpeed;" +
        "image-rendering: pixelated;" +
        "image-rendering: -moz-crisp-edges;");
    canvas.width = width;
    canvas.height = height;
    if (embed && div != null) {
        div.appendChild(canvas);
        document.body.appendChild(div);
    }
    const ctx = canvas.getContext("2d");
    ctx.imageSmoothingEnabled = false;
    ctx.globalAlpha = 1.0;
    return [canvas, ctx];
};
export class RenderTarget {
    constructor(width, height, embed = false) {
        this.translation = new Vector();
        this.width = width;
        this.height = height;
        [this.canvas, this.ctx] = createCanvas(width, height, embed);
        if (embed) {
            window.addEventListener("resize", () => {
                this.resize(window.innerWidth, window.innerHeight);
            });
            this.resize(window.innerWidth, window.innerHeight);
        }
    }
    resize(width, height) {
        const canvasRatio = this.canvas.width / this.canvas.height;
        const targetRatio = width / height;
        let newWidth = width;
        let newHeight = height;
        if (targetRatio >= canvasRatio) {
            newWidth = Math.round(newHeight * canvasRatio);
        }
        else {
            newHeight = Math.round(newWidth / canvasRatio);
        }
        const cornerx = (width / 2 - newWidth / 2) | 0;
        const cornery = (height / 2 - newHeight / 2) | 0;
        this.canvas.style.width = String(newWidth) + "px";
        this.canvas.style.height = String(newHeight) + "px";
        this.canvas.style.left = String(cornerx) + "px";
        this.canvas.style.top = String(cornery) + "px";
    }
    clearScreen(colorStr) {
        this.ctx.fillStyle = colorStr;
        this.ctx.fillRect(0, 0, this.canvas.width, this.canvas.height);
    }
    setColor(str) {
        this.ctx.fillStyle = str;
        this.ctx.strokeStyle = str;
    }
    fillRect(dx = 0.0, dy = 0.0, dw = this.width, dh = this.height) {
        this.ctx.fillRect((dx + this.translation.x) | 0, (dy + this.translation.y) | 0, dw | 0, dh | 0);
    }
    drawBitmap(bmp, flip = 0 /* Flip.None */, dx = 0.0, dy = 0.0, sx = 0.0, sy = 0.0, sw = bmp.width, sh = bmp.height, dw = sw, dh = sh, centerx = dw / 2.0, centery = dh / 2.0, rotation = undefined) {
        sx |= 0;
        sy |= 0;
        sw |= 0;
        sh |= 0;
        dx = (dx + this.translation.x) | 0;
        dy = (dy + this.translation.y) | 0;
        dw |= 0;
        dh |= 0;
        const ctx = this.ctx;
        const transform = flip != 0 /* Flip.None */ || rotation !== undefined;
        if (transform) {
            ctx.save();
        }
        if ((flip & 1 /* Flip.Horizontal */) != 0) {
            ctx.translate(sw, 0);
            ctx.scale(-1, 1);
            dx *= -1;
        }
        if ((flip & 2 /* Flip.Vertical */) != 0) {
            ctx.translate(0, sh);
            ctx.scale(1, -1);
            dy *= -1;
        }
        if (rotation !== undefined) {
            ctx.translate(centerx + dx, centery + dy);
            ctx.rotate(-rotation);
            dx = -centerx;
            dy = -centery;
        }
        ctx.drawImage(bmp, sx, sy, sw, sh, dx, dy, dw, dh);
        if (transform) {
            ctx.restore();
        }
    }
    drawHorizontallyWavingBitmap(bmp, amplitude, period, shift, flip = 0 /* Flip.None */, dx = 0, dy = 0, sx = 0, sy = 0, sw = bmp.width, sh = bmp.height) {
        const phaseStep = Math.PI * 2 / period;
        // TODO: This should not work like this
        const xshift = -Math.sin(shift) * amplitude / 2;
        for (let y = 0; y < sh; ++y) {
            const phase = shift + phaseStep * y;
            const x = dx + Math.sin(phase) * amplitude + xshift;
            const py = (flip & 2 /* Flip.Vertical */) != 0 ? (sh - 1) - y : y;
            this.drawBitmap(bmp, 1 /* Flip.Horizontal */ & flip, x, dy + y, sx, sy + py, sw, 1);
        }
    }
    drawText(font, text, dx, dy, xoff = 0, yoff = 0, align = 0 /* Align.Left */, period = 0.0, amplitude = 0.0, shift = 0.0) {
        const LINE_SHIFT = 2;
        const cw = (font.width / 16) | 0;
        const ch = cw;
        dx = (dx + this.translation.x) | 0;
        dy = (dy + this.translation.y) | 0;
        const len = (text.length + 1) * (cw + xoff);
        if (align == 1 /* Align.Center */) {
            dx -= (len / 2.0) | 0;
        }
        else if (align == 2 /* Align.Right */) {
            dx -= len | 0;
        }
        let x = dx;
        let y = dy;
        const waveShift = period / text.length;
        for (let i = 0; i < text.length; ++i) {
            const chr = text.charCodeAt(i);
            if (chr == '\n'.charCodeAt(0)) {
                x = dx;
                y += ch + yoff;
                continue;
            }
            const wave = Math.round(Math.sin(shift + i * waveShift) * amplitude);
            this.ctx.drawImage(font, (chr % 16) * cw, (((chr / 16) | 0) - LINE_SHIFT) * ch, cw, ch, x, y + wave, cw, ch);
            x += cw + xoff;
        }
    }
    fillEllipse(cx, cy, hradius, vradius = hradius) {
        cx = (cx + this.translation.x) | 0;
        cy = (cy + this.translation.y) | 0;
        hradius |= 0;
        vradius |= 0;
        for (let y = -vradius; y <= vradius; ++y) {
            const ny = y / vradius;
            const r = Math.round(Math.sqrt(1 - ny * ny) * hradius);
            if (r <= 0) {
                continue;
            }
            this.ctx.fillRect(cx - r, cy + y, r * 2, 1);
        }
    }
    fillCircleOutside(r, cx = this.width / 2, cy = this.height / 2) {
        cx = (cx + this.translation.x) | 0;
        cy = (cy + this.translation.y) | 0;
        const start = Math.max(0, cy - r) | 0;
        const end = Math.min(this.height, cy + r) | 0;
        if (start > 0) {
            this.fillRect(0, 0, this.width, start);
        }
        if (end < this.height) {
            this.fillRect(0, end, this.width, this.height - end);
        }
        for (let y = start; y < end; ++y) {
            const dy = y - cy;
            if (Math.abs(dy) >= r) {
                this.ctx.fillRect(0, y, this.width, 1);
                continue;
            }
            const px1 = Math.round(cx - Math.sqrt(r * r - dy * dy));
            const px2 = Math.round(cx + Math.sqrt(r * r - dy * dy));
            if (px1 > 0) {
                this.ctx.fillRect(0, y, px1, 1);
            }
            if (px2 < this.width) {
                this.ctx.fillRect(px2, y, this.width - px1, 1);
            }
        }
    }
    fillRing(cx, cy, innerRadius, outerRadius) {
        innerRadius |= 0;
        outerRadius |= 0;
        if (innerRadius >= outerRadius) {
            return;
        }
        cx = (cx + this.translation.x) | 0;
        cy = (cy + this.translation.y) | 0;
        for (let y = -outerRadius; y <= outerRadius; ++y) {
            const ny1 = y / outerRadius;
            const r1 = Math.round(Math.sqrt(1 - ny1 * ny1) * outerRadius);
            if (r1 <= 0)
                continue;
            let r2 = 0;
            if (Math.abs(y) < innerRadius) {
                const ny2 = y / innerRadius;
                r2 = Math.round(Math.sqrt(1 - ny2 * ny2) * innerRadius);
            }
            if (r2 <= 0) {
                this.ctx.fillRect(cx - r1, cy + y, r1 * 2, 1);
                continue;
            }
            this.ctx.fillRect(cx - r1, cy + y, r1 - r2, 1);
            this.ctx.fillRect(cx + r2, cy + y, r1 - r2, 1);
        }
    }
    fillCross(dx, dy, diameter, lineWidth) {
        // Does not work with even widths yet
        if (lineWidth % 2 == 0) {
            ++lineWidth;
        }
        dx = (dx + this.translation.x) | 0;
        dy = (dy + this.translation.y) | 0;
        diameter |= 0;
        lineWidth |= 0;
        const ctx = this.ctx;
        const offset = (lineWidth / 2) | 0;
        // Smaller lines
        for (let y = 0; y < offset; ++y) {
            for (let x = 0; x < 2; ++x) {
                ctx.fillRect(dx + offset - y + (diameter - 1 - offset * 2) * x, dy + y, 1 + y * 2, 1);
                ctx.fillRect(dx + 1 + y + (diameter - 1 - offset * 2) * x, dy + diameter - offset + y, 1 + (offset - 1 - y) * 2, 1);
            }
        }
        // Main lines
        for (let y = offset; y < diameter - offset; ++y) {
            ctx.fillRect(dx + y - offset, dy + y, lineWidth, 1);
            ctx.fillRect(dx + y - offset, dy + diameter - 1 - y, lineWidth, 1);
        }
    }
    move(dx, dy) {
        this.translation.x += dx;
        this.translation.y += dy;
    }
    moveTo(x = 0.0, y = 0.0) {
        this.translation.x = x;
        this.translation.y = y;
    }
    setAlpha(a = 1.0) {
        this.ctx.globalAlpha = clamp(a, 0.0, 1.0);
    }
    toBitmap() {
        return this.canvas;
    }
}
