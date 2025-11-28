export class Vector {
    constructor(x = 0.0, y = 0.0) {
        this.x = x;
        this.y = y;
    }
    zero() {
        this.x = 0.0;
        this.y = 0.0;
    }
    length() {
        return Math.hypot(this.x, this.y);
    }
    normalize(forceUnit = false) {
        const THRESHOLD = 0.001;
        const len = this.length();
        if (len < THRESHOLD) {
            this.zero();
            if (forceUnit) {
                this.x = 1.0;
            }
            return;
        }
        this.x /= len;
        this.y /= len;
    }
    rotate(angle) {
        const s = Math.sin(angle);
        const c = Math.cos(angle);
        const x = this.x;
        const y = this.y;
        this.x = c * x - s * y;
        this.y = s * x + c * y;
        return this;
    }
    clone() {
        return new Vector(this.x, this.y);
    }
    makeEqual(v) {
        this.x = v.x;
        this.y = v.y;
    }
    setValues(x, y) {
        this.x = x;
        this.y = y;
        return this;
    }
    static zero() {
        return new Vector();
    }
}
