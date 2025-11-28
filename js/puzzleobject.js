import { TILE_HEIGHT, TILE_WIDTH } from "./tilesize.js";
import { Vector } from "./vector.js";
import { directionToVector } from "./direction.js";
;
const IMMOVABLE_LOOKUP = [false, false, false, true, false, true, true];
const PASSTHROUGH_LOOKUP = [true, false, true, true, false, false, true];
const SMASHABLE_LOOKUP = [true, false, true, false, false, false, false];
const DEATH_TIME = 20;
export class PuzzleObject {
    constructor(x, y, type, orientation, particles) {
        this.zindex = 0;
        this.animationTimer = 0.0;
        this.deathTimer = 0.0;
        this.smokeTimer = 0.0;
        this.moving = false;
        this.hasMoved = false;
        this.exist = true;
        this.dying = false;
        this.pos = new Vector(x, y);
        this.renderPos = this.pos.clone();
        this.moveDirection = Vector.zero();
        this.type = type;
        this.orientation = orientation;
        this.oldOrientation = orientation;
        this.smashable = SMASHABLE_LOOKUP[this.type] ?? false;
        this.passable = PASSTHROUGH_LOOKUP[this.type] ?? false;
        this.immovable = IMMOVABLE_LOOKUP[this.type] ?? false;
        this.animationTimer = (x % 2 == y % 2) ? 0.0 : 1.0;
        this.particles = particles;
    }
    getCenter() {
        return new Vector((this.renderPos.x + 0.5) * TILE_WIDTH, (this.renderPos.y + 0.5) * TILE_HEIGHT);
    }
    spawnBloodParticles(amount, type) {
        const H_SPEED_RANGE = 2.0;
        const V_SPEED_MIN = -4.0;
        const V_SPEED_MAX = 1.0;
        const PARTICLE_TIME = 30;
        const p = this.getCenter();
        for (let i = 0; i < amount; ++i) {
            const speedx = (Math.random() * 2 - 1.0) * H_SPEED_RANGE;
            const speedy = V_SPEED_MIN + Math.random() * (V_SPEED_MAX - V_SPEED_MIN);
            this.particles.next().spawn(p.x, p.y, speedx, speedy, this.orientation, PARTICLE_TIME, type, true);
        }
    }
    spawnSplinters(sx, sy, direction) {
        const BASE_SPEED = 1.5;
        const VERTICAL_JUMP = -1.0;
        const PARTICLE_TIME = 30;
        const cornerx = this.renderPos.x * TILE_WIDTH;
        const cornery = this.renderPos.y * TILE_HEIGHT;
        for (let i = 0; i < 4; ++i) {
            const angle = Math.PI / 4 + Math.PI / 2 * i;
            const speedx = Math.cos(angle) * BASE_SPEED;
            const speedy = Math.sin(angle) * BASE_SPEED + VERTICAL_JUMP;
            const texX = i < 2 ? i % 2 : 1 - (i % 2);
            const texY = (i / 2) | 0;
            this.particles.next().spawn(cornerx + texX * 8 + 4, cornery + texY * 8 + 4, speedx, speedy, direction, PARTICLE_TIME, 2 /* ParticleType.Textured */, true, (sx + texX) * 8, (sy + texY) * 8);
        }
    }
    overlayObject(o) {
        return (this.pos.x | 0) == (o.pos.x | 0) &&
            (this.pos.y | 0) == (o.pos.y | 0);
    }
    updateSmoke(moveTimer) {
        const SMOKE_TIME = 1.0;
        if (this.type != 0 /* ObjectType.Player */) {
            return;
        }
        this.smokeTimer += moveTimer;
        if (this.smokeTimer >= SMOKE_TIME) {
            this.smokeTimer -= SMOKE_TIME;
            const p = this.getCenter();
            this.particles.next().spawn(p.x, p.y, 0.0, 0.0, 0 /* Direction.None */, 30, 3 /* ParticleType.BlackSmoke */, false);
        }
    }
    updateDeath(tick) {
        this.zindex = 0;
        this.deathTimer += tick;
        if (this.deathTimer >= DEATH_TIME) {
            this.dying = false;
            this.exist = false;
        }
    }
    updateMovement(moveTimer) {
        if (!this.exist || this.dying) {
            return;
        }
        this.renderPos.x = this.pos.x - (1.0 - moveTimer) * this.moveDirection.x;
        this.renderPos.y = this.pos.y - (1.0 - moveTimer) * this.moveDirection.y;
        this.updateSmoke(moveTimer);
    }
    setZIndex() {
        if (this.type == 3 /* ObjectType.Gem */) {
            this.zindex = 2;
            return;
        }
        this.zindex = 0;
        if (this.moving) {
            this.zindex = this.type == 0 /* ObjectType.Player */ ? 3 : 1;
        }
    }
    killPlayerOrHuman(audio, assets) {
        this.exist = false;
        this.spawnBloodParticles(16, this.type == 0 /* ObjectType.Player */ ? 0 /* ParticleType.BlackBlood */ : 1 /* ParticleType.RedBlood */);
        audio.playSample(assets.getSample(1 /* SampleIndex.Kill */), 0.50);
    }
    drawDeath(canvas) {
        const t = this.deathTimer / DEATH_TIME;
        const dx = (this.renderPos.x + 0.5) * TILE_WIDTH;
        const dy = (this.renderPos.y + 0.5) * TILE_HEIGHT;
        if (this.type != 3 /* ObjectType.Gem */ && this.type != 6 /* ObjectType.Fire */) {
            return;
        }
        const innerRadius = t * t * 16;
        const outerRadius = 4 + t * 12;
        const foregroundCOlor = this.type == 3 /* ObjectType.Gem */ ? "#ffdbff" : "#ff9200";
        const backgroundColor = this.type == 3 /* ObjectType.Gem */ ? "#db6db6" : "#b62400";
        canvas.setColor(backgroundColor);
        canvas.fillRing(dx, dy, innerRadius, outerRadius);
        canvas.setColor(foregroundCOlor);
        canvas.fillRing(dx - 1, dy - 1, innerRadius, outerRadius - 2);
    }
    haltMovement() {
        if (!this.exist || this.dying || !this.moving) {
            return;
        }
        this.moving = false;
        this.hasMoved = true;
        this.moveDirection.zero();
        this.renderPos.makeEqual(this.pos);
    }
    checkOverlay(o, audio, assets) {
        if (!this.exist || this.dying ||
            !o.exist || o.dying || !o.moving ||
            !this.overlayObject(o)) {
            return false;
        }
        // Collect a gem
        if (this.type == 3 /* ObjectType.Gem */ && o.type == 0 /* ObjectType.Player */) {
            // this.exist = false;
            this.dying = true;
            this.deathTimer = 0.0;
            audio.playSample(assets.getSample(2 /* SampleIndex.Collect */), 0.60);
            return false;
        }
        // Destroy a crate or rubble
        if ((this.type == 1 /* ObjectType.Crate */ || this.type == 5 /* ObjectType.Rubble */)
            && o.type == 4 /* ObjectType.Boulder */) {
            this.exist = false;
            this.spawnSplinters(this.type == 5 /* ObjectType.Rubble */ ? 4 : 0, 6, o.orientation);
            audio.playSample(assets.getSample(4 /* SampleIndex.Break */), 0.80);
            return false;
        }
        // FIIIIIIREEEEE!
        if (this.type == 6 /* ObjectType.Fire */) {
            let returnValue = false;
            if (o.type == 1 /* ObjectType.Crate */) {
                o.exist = false;
                o.spawnSplinters(0, 6, o.orientation);
                audio.playSample(assets.getSample(4 /* SampleIndex.Break */), 0.80);
            }
            else if (o.type == 4 /* ObjectType.Boulder */) {
                audio.playSample(assets.getSample(4 /* SampleIndex.Break */), 0.80);
            }
            else if (o.type == 0 /* ObjectType.Player */ || o.type == 2 /* ObjectType.Human */) {
                audio.playSample(assets.getSample(1 /* SampleIndex.Kill */), 0.50);
                o.killPlayerOrHuman(audio, assets);
                returnValue = true;
            }
            this.deathTimer = 0.0;
            this.dying = true;
            return returnValue;
        }
        // Kill the cat or a human
        if (SMASHABLE_LOOKUP[this.type] ?? false) {
            this.killPlayerOrHuman(audio, assets);
            return true;
        }
        return false;
    }
    update(moveTimer, tick) {
        const ANIMATION_SPEED = 1.0 / 30.0;
        if (!this.exist) {
            return;
        }
        if (this.dying) {
            this.updateDeath(tick);
            return;
        }
        if (this.moving) {
            this.updateMovement(moveTimer);
        }
        this.animationTimer = (this.animationTimer + ANIMATION_SPEED * tick) % 2.0;
        this.setZIndex();
        this.hasMoved = false;
    }
    draw(canvas, bmp) {
        if (!this.exist) {
            return;
        }
        if (this.dying) {
            this.drawDeath(canvas);
            return;
        }
        const frame = ((this.animationTimer % 1) * 4) | 0;
        const dx = this.renderPos.x * TILE_WIDTH;
        const dy = this.renderPos.y * TILE_HEIGHT;
        const orientationShift = directionToVector(this.orientation);
        const rotation = this.orientation * Math.PI / 2;
        switch (this.type) {
            case 2 /* ObjectType.Human */:
            case 0 /* ObjectType.Player */:
                canvas.drawBitmap(bmp, 0 /* Flip.None */, dx + orientationShift.x, dy + orientationShift.y, frame * 16, (this.type == 2 /* ObjectType.Human */ ? 16 : 0), 16, 16, 16, 16, 8, 8, rotation);
                break;
            case 1 /* ObjectType.Crate */:
                canvas.drawBitmap(bmp, 0 /* Flip.None */, dx, dy, 0, 48, 16, 16);
                break;
            case 4 /* ObjectType.Boulder */:
            case 5 /* ObjectType.Rubble */:
                canvas.drawBitmap(bmp, 0 /* Flip.None */, dx, dy, (this.type - 3 /* ObjectType.Gem */) * 16, 48, 16, 16);
                break;
            case 3 /* ObjectType.Gem */:
                canvas.drawBitmap(bmp, 0 /* Flip.None */, dx, dy + Math.round(Math.sin(this.animationTimer * Math.PI)), frame * 16, 32, 16, 16);
                break;
            case 6 /* ObjectType.Fire */:
                canvas.drawHorizontallyWavingBitmap(bmp, 1.0, Math.PI * 4, this.animationTimer / 2.0 * Math.PI * 2, 0 /* Flip.None */, dx, dy + 1, 48, 48, 16, 16);
                break;
            default:
                break;
        }
    }
    isLocatedIn(x, y) {
        if (!this.exist || this.dying || this.passable) {
            return false;
        }
        return (this.pos.x | 0) == (x | 0) &&
            (this.pos.y | 0) == (y | 0);
    }
    move(puzzle, direction) {
        if (!this.exist || this.moving || this.immovable || direction == 0 /* Direction.None */) {
            return false;
        }
        this.oldOrientation = this.orientation;
        this.orientation = direction;
        const dir = directionToVector(direction);
        if (puzzle.isTileFree(this.pos.x + dir.x, this.pos.y + dir.y, direction, this)) {
            this.moveDirection.makeEqual(dir);
            this.moving = true;
            this.pos.x += this.moveDirection.x;
            this.pos.y += this.moveDirection.y;
            this.smokeTimer = 0.0;
            return true;
        }
        return false;
    }
    doesExist() {
        return this.exist;
    }
    isDying() {
        return this.dying;
    }
    getZIndex() {
        return this.zindex;
    }
    getType() {
        return this.type;
    }
    didMoveBefore() {
        return this.hasMoved;
    }
    toState() {
        return {
            x: this.pos.x - this.moveDirection.x,
            y: this.pos.y - this.moveDirection.y,
            orientation: this.oldOrientation,
            type: this.type
        };
    }
}
