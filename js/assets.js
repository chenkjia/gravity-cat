export class Assets {
    get loaded() {
        return this.totalCount == 0 || this.loadedCount >= this.totalCount;
    }
    constructor() {
        this.loadedCount = 0;
        this.totalCount = 0;
        this.bitmaps = new Map();
        this.samples = new Map();
    }
    loadBitmaps(bitmaps) {
        for (const b of bitmaps) {
            ++this.totalCount;
            const img = new Image();
            img.onload = (_) => {
                ++this.loadedCount;
                this.bitmaps.set(b.id, img);
            };
            img.onerror = (e) => {
                console.error(`Failed to load image: ${b.path}`);
                // Still increment loadedCount to avoid hanging the game
                ++this.loadedCount;
            };
            img.src = b.path;
        }
    }
    addBitmap(id, img) {
        this.bitmaps.set(id, img);
    }
    addSample(id, sample) {
        this.samples.set(id, sample);
    }
    getBitmap(id) {
        const bmp = this.bitmaps.get(id);
        if (bmp === undefined) {
            // DEBUG
            throw new Error(`Could not find a bitmap with id ${id}!`);
        }
        return bmp;
    }
    getSample(id) {
        const sample = this.samples.get(id);
        if (sample === undefined) {
            // DEBUG
            throw new Error(`Could not find a sample with id ${id}!`);
        }
        return sample;
    }
    getLoadRatio() {
        return this.totalCount == 0 ? 1.0 : this.loadedCount / this.totalCount;
    }
}
