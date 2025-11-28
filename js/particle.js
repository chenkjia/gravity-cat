import { Vector } from "./vector.js";
import { approachValue } from "./utility.js";
const COLORS = ["#000000", "#ff2400",];
export class Particle {
    constructor() {
        this.timer = 0.0;
        this.initialTime = 0.0;
        this.diameter = 0;
        this.type = 0 /* ParticleType.BlackBlood */;
        this.foreground = true;
        this.pos = Vector.zero();
        this.speed = Vector.zero();
        this.targetSpeed = Vector.zero();
        this.friction = new Vector(0.125, 0.125);
        this.textureSource = Vector.zero();
        this.exists = false;
    }
    drawSingleColorParticle(canvas) {
        const dx = this.pos.x - this.diameter / 2;
        const dy = this.pos.y - this.diameter / 2;
        canvas.setColor(COLORS[this.type]);
        canvas.fillRect(dx, dy, this.diameter, this.diameter);
    }
    drawBlackSmokeParticle(canvas) {
        const MAX_RADIUS = 6;
        const radius = this.timer / this.initialTime * MAX_RADIUS;
        canvas.setColor("#000000");
        canvas.fillEllipse(this.pos.x, this.pos.y, radius, radius);
    }
    drawTexturedParticle(canvas, bmp) {
        const dx = this.pos.x - 4;
        const dy = this.pos.y - 4;
        canvas.drawBitmap(bmp, 0 /* Flip.None */, dx, dy, this.textureSource.x, this.textureSource.y, 8, 8);
    }
    spawn(x, y, speedx, speedy, gravityDirection, existTime, type, foreground, texX = 0.0, texY = 0.0) {
        const MIN_DIAMETER = 2;
        const MAX_DIAMETER = 5;
        const BASE_GRAVITY = 6.0;
        const rotation = -gravityDirection * Math.PI / 2;
        this.pos.setValues(x, y);
        this.speed.setValues(speedx, speedy).rotate(rotation);
        this.targetSpeed.makeEqual(this.speed);
        this.timer = existTime;
        this.initialTime = existTime;
        this.type = type;
        if (type == 0 /* ParticleType.BlackBlood */ || type == 1 /* ParticleType.RedBlood */) {
            this.diameter = MIN_DIAMETER + ((Math.random() * (MAX_DIAMETER - MIN_DIAMETER)) | 0);
        }
        if (type != 3 /* ParticleType.BlackSmoke */) {
            this.targetSpeed.setValues(speedx, BASE_GRAVITY).rotate(rotation);
        }
        this.textureSource.setValues(texX, texY);
        this.foreground = foreground;
        this.exists = true;
    }
    update(tick) {
        if (!this.exists) {
            return;
        }
        this.timer -= tick;
        if (this.timer <= 0) {
            this.exists = false;
            return;
        }
        this.speed.x = approachValue(this.speed.x, this.targetSpeed.x, this.friction.x * tick);
        this.speed.y = approachValue(this.speed.y, this.targetSpeed.y, this.friction.y * tick);
        this.pos.x += this.speed.x * tick;
        this.pos.y += this.speed.y * tick;
    }
    draw(canvas, bmp) {
        if (!this.exists) {
            return;
        }
        let alpha = 1.0;
        if (this.timer < this.initialTime / 4.0) {
            alpha = this.timer / (this.initialTime / 4.0);
        }
        canvas.setAlpha(alpha);
        switch (this.type) {
            case 0 /* ParticleType.BlackBlood */:
            case 1 /* ParticleType.RedBlood */:
                this.drawSingleColorParticle(canvas);
                break;
            case 3 /* ParticleType.BlackSmoke */:
                this.drawBlackSmokeParticle(canvas);
                break;
            case 2 /* ParticleType.Textured */:
                this.drawTexturedParticle(canvas, bmp);
                break;
            default:
                break;
        }
        canvas.setAlpha();
    }
    doesExist() {
        return this.exists;
    }
    isForeground() {
        return this.foreground;
    }
}
export class ParticleGenerator {
    constructor() {
        this.particles = new Array();
    }
    next() {
        for (const o of this.particles) {
            if (!o.doesExist()) {
                return o;
            }
        }
        const p = new Particle();
        this.particles.push(p);
        return p;
    }
    update(tick) {
        for (const p of this.particles) {
            p.update(tick);
        }
    }
    drawBackground(canvas, bmp) {
        for (const p of this.particles) {
            if (!p.isForeground()) {
                p.draw(canvas, bmp);
            }
        }
    }
    drawForeground(canvas, bmp) {
        for (const p of this.particles) {
            if (p.isForeground()) {
                p.draw(canvas, bmp);
            }
        }
    }
}
