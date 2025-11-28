import { signedMod } from "./math.js";
export class TerrainMap {
    constructor(tilemap, width, height) {
        this.width = width;
        this.height = height;
        const solidLayer = tilemap.map((v) => v <= 8 ? v : 0);
        this.tileData = (new Array(this.width * this.height * 4)).fill(0);
        this.computeTileData(solidLayer);
    }
    computeNeighborhood(solidLayer, dx, dy) {
        const out = (new Array(9)).fill(false);
        for (let j = -1; j <= 1; ++j) {
            const y = signedMod(dy + j, this.height);
            for (let i = -1; i <= 1; ++i) {
                const x = signedMod(dx + i, this.width);
                out[(j + 1) * 3 + (i + 1)] = solidLayer[y * this.width + x] == 1;
            }
        }
        return out;
    }
    determineTile(solidLayer, x, y) {
        const neighborhood = this.computeNeighborhood(solidLayer, x, y);
        // Top-left corner
        let p = y * this.width * 4 + x * 2;
        this.tileData[p] = 1;
        if (!neighborhood[1]) {
            this.tileData[p] = neighborhood[3] ? 7 : 3;
        }
        else {
            if (neighborhood[3] && !neighborhood[0]) {
                this.tileData[p] = 5;
            }
            else if (!neighborhood[3]) {
                this.tileData[p] = 9;
            }
        }
        // Top-right corner
        ++p;
        this.tileData[p] = 2;
        if (!neighborhood[1]) {
            this.tileData[p] = neighborhood[5] ? 8 : 4;
        }
        else {
            if (neighborhood[5] && !neighborhood[2]) {
                this.tileData[p] = 6;
            }
            else if (!neighborhood[5]) {
                this.tileData[p] = 10;
            }
        }
        // Bottom-left corner
        p += this.width * 2 - 1;
        this.tileData[p] = 11;
        if (!neighborhood[7]) {
            this.tileData[p] = neighborhood[3] ? 17 : 13;
        }
        else {
            if (neighborhood[3] && !neighborhood[6]) {
                this.tileData[p] = 15;
            }
            else if (!neighborhood[3]) {
                this.tileData[p] = 19;
            }
        }
        // Bottom-right corner
        ++p;
        this.tileData[p] = 12;
        if (!neighborhood[7]) {
            this.tileData[p] = neighborhood[5] ? 18 : 14;
        }
        else {
            if (neighborhood[5] && !neighborhood[8]) {
                this.tileData[p] = 16;
            }
            else if (!neighborhood[5]) {
                this.tileData[p] = 20;
            }
        }
    }
    setBridge(x, y, value) {
        let p = y * this.width * 4 + x * 2;
        switch (value) {
            case 2 /* Direction.Up */:
                this.tileData[p] = 21;
                this.tileData[p + 1] = 22;
                break;
            case 4 /* Direction.Down */:
                p += this.width * 2;
                this.tileData[p] = 31;
                this.tileData[p + 1] = 32;
                break;
            case 3 /* Direction.Left */:
                this.tileData[p] = 23;
                this.tileData[p + this.width * 2] = 33;
                break;
            case 1 /* Direction.Right */:
                this.tileData[p + 1] = 24;
                this.tileData[p + this.width * 2 + 1] = 34;
                break;
            default:
                break;
        }
    }
    computeTileData(solidLayer) {
        for (let y = 0; y < this.height; ++y) {
            for (let x = 0; x < this.width; ++x) {
                const v = solidLayer[y * this.width + x];
                if (v == 0) {
                    continue;
                }
                if (v == 1) {
                    this.determineTile(solidLayer, x, y);
                }
                else {
                    this.setBridge(x, y, v - 1);
                }
            }
        }
    }
    draw(canvas, bmp) {
        for (let y = 0; y < this.height * 2; ++y) {
            for (let x = 0; x < this.width * 2; ++x) {
                const tile = this.tileData[y * this.width * 2 + x] - 1;
                if (tile == -1) {
                    continue;
                }
                const sx = tile % 10;
                const sy = Math.floor(tile / 10);
                canvas.drawBitmap(bmp, 0 /* Flip.None */, x * 8, y * 8, sx * 8, sy * 8, 8, 8);
            }
        }
    }
}
