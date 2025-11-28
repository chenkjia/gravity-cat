import { TerrainMap } from "./terrainmap.js";
import { TILE_WIDTH, TILE_HEIGHT } from "./tilesize.js";
import { PuzzleObject } from "./puzzleobject.js";
import { oppositeDirection } from "./direction.js";
import { ParticleGenerator } from "./particle.js";
const FAILURE_SHAKE_TIME = 45.0;
class PuzzleState {
    constructor(initialObjects) {
        this.objects = new Array();
        for (const o of initialObjects) {
            if (!o.doesExist() || o.isDying()) {
                continue;
            }
            this.objects.push(o.toState());
        }
    }
    recover(objects, particles) {
        objects.length = 0;
        for (const o of this.objects) {
            objects.push(new PuzzleObject(o.x, o.y, o.type, o.orientation, particles));
        }
    }
}
export class Puzzle {
    constructor(levelData) {
        this.moveTimer = 0.0;
        this.moveTimerSpeed = 0.0;
        this.somethingMoving = false;
        this.moveDirection = 0 /* Direction.None */;
        this.failed = false;
        this.failureTimer = 0.0;
        this.cleared = false;
        this.width = parseInt(levelData[0], 32);
        this.height = parseInt(levelData[1], 32);
        this.tiles = levelData.substring(2).split("").map((c) => parseInt(c, 32));
        this.terrainMap = new TerrainMap(this.tiles, this.width, this.height);
        this.particles = new ParticleGenerator();
        this.objects = new Array();
        this.parseObjects();
        this.initialState = new PuzzleState(this.objects);
        this.states = new Array();
    }
    checkIfCleared() {
        if (this.failed) {
            return false;
        }
        for (const o of this.objects) {
            if (o.getType() == 3 /* ObjectType.Gem */ && o.doesExist() && !o.isDying()) {
                return false;
            }
        }
        return true;
    }
    parseObjects() {
        for (let y = 0; y < this.height; ++y) {
            for (let x = 0; x < this.width; ++x) {
                const objectID = this.tiles[y * this.width + x];
                if (objectID <= 8) {
                    continue;
                }
                const objectType = (objectID - 9);
                this.objects.push(new PuzzleObject(x, y, objectType, 4 /* Direction.Down */, this.particles));
            }
        }
    }
    control(controller, audio, assets) {
        if (this.cleared || this.somethingMoving || this.failed) {
            return;
        }
        let dir = 0 /* Direction.None */;
        let maxTimestamp = 0;
        let directionPressed = false;
        for (let i = 0; i < 4; ++i) {
            const state = controller.getAction(i);
            if ((state.state & 1 /* InputState.DownOrPressed */) != 0 &&
                state.timestamp >= maxTimestamp) {
                maxTimestamp = state.timestamp;
                dir = (i + 1);
                directionPressed = true;
            }
        }
        if (directionPressed) {
            if (this.initiateMovement(dir)) {
                this.states.push(new PuzzleState(this.objects));
                audio.playSample(assets.getSample(3 /* SampleIndex.Move */), 0.40);
            }
        }
    }
    initiateMovement(dir) {
        this.somethingMoving = false;
        let somethingNewMoved = false;
        do {
            somethingNewMoved = false;
            for (const o of this.objects) {
                if (o.move(this, dir)) {
                    this.somethingMoving = true;
                    somethingNewMoved = true;
                }
            }
        } while (somethingNewMoved);
        if (this.somethingMoving) {
            this.moveTimer = 0.0;
            this.moveDirection = dir;
        }
        return this.somethingMoving;
    }
    updateMovement(audio, assets, tick) {
        const GRAVITY = 1.0 / 120.0;
        const MAX_GRAVITY = 1.0 / 2.0;
        if (!this.somethingMoving) {
            return;
        }
        this.moveTimerSpeed += GRAVITY * tick;
        if (this.moveTimerSpeed > MAX_GRAVITY) {
            this.moveTimerSpeed = MAX_GRAVITY;
        }
        this.moveTimer += this.moveTimerSpeed * tick;
        if (this.moveTimer >= 1.0) {
            this.somethingMoving = false;
            this.moveTimer -= 1.0;
            // Check for overlays
            for (let i = 0; i < this.objects.length; ++i) {
                for (let j = i + 1; j < this.objects.length; ++j) {
                    // Note: failure = case 1 || case 2 does not work here
                    // since both functions cause side effects
                    let failure = this.objects[i].checkOverlay(this.objects[j], audio, assets);
                    failure = this.objects[j].checkOverlay(this.objects[i], audio, assets) || failure;
                    if (failure) {
                        this.failed = true;
                        this.failureTimer = FAILURE_SHAKE_TIME;
                    }
                }
            }
            // Removed dead objects (gets rid of some bugs)
            for (let i = 0; i < this.objects.length; ++i) {
                if (!this.objects[i].doesExist()) {
                    this.objects.splice(i, 1);
                }
            }
            // Halt movement
            for (const o of this.objects) {
                o.haltMovement();
            }
            // Check if movement still continues
            if (!this.initiateMovement(this.moveDirection)) {
                this.moveDirection = 0 /* Direction.None */;
                this.moveTimerSpeed = 0.0;
                this.moveTimer = 0.0;
                this.cleared = this.checkIfCleared();
            }
        }
    }
    updateFailure(tick) {
        if (!this.failed) {
            return;
        }
        this.failureTimer -= tick;
        if (this.failureTimer <= 0.0 && !this.somethingMoving) {
            if (!this.undo()) {
                this.restart(true);
            }
            this.failed = false;
            this.failureTimer = 0.0;
        }
    }
    resetProperties() {
        this.somethingMoving = false;
        this.moveTimerSpeed = 0.0;
        this.moveDirection = 0 /* Direction.None */;
        this.failed = false;
        this.failureTimer = 0.0;
    }
    drawGrid(canvas) {
        canvas.setColor("#248fdb");
        canvas.fillRect(0, 0, this.width * TILE_WIDTH, this.height * TILE_HEIGHT);
        canvas.setColor("#49b6ff");
        for (let y = 0; y < this.height; ++y) {
            for (let x = 0; x < this.width; ++x) {
                if (x % 2 == y % 2) {
                    continue;
                }
                canvas.fillRect(x * TILE_WIDTH, y * TILE_HEIGHT, TILE_WIDTH, TILE_HEIGHT);
            }
        }
    }
    setCamera(canvas) {
        const FAILURE_SHAKE = 4.0;
        let shakeX = 0.0;
        let shakeY = 0.0;
        if (this.failureTimer > 0.0) {
            shakeX = Math.floor((-1.0 + Math.random() * 2.0) * FAILURE_SHAKE);
            shakeY = Math.floor((-1.0 + Math.random() * 2.0) * FAILURE_SHAKE);
        }
        canvas.moveTo(canvas.width / 2 - this.width * TILE_WIDTH / 2 + shakeX, canvas.height / 2 - this.height * TILE_HEIGHT / 2 + shakeY);
    }
    update(controller, audio, assets, tick) {
        if (this.failed) {
            this.failureTimer -= tick;
            if (this.failureTimer <= 0.0) {
                if (!this.undo()) {
                    this.restart(true);
                }
                this.failed = false;
                this.failureTimer = 0.0;
            }
        }
        this.control(controller, audio, assets);
        this.updateMovement(audio, assets, tick);
        this.updateFailure(tick);
        for (const o of this.objects) {
            o.update(this.moveTimer, tick);
        }
        this.objects.sort((a, b) => a.getZIndex() - b.getZIndex());
        this.particles.update(tick);
    }
    draw(canvas, assets) {
        this.drawGrid(canvas);
        const bmpTerrain = assets.getBitmap(6 /* BitmapIndex.Terrain */);
        const bmpGameObjects = assets.getBitmap(7 /* BitmapIndex.GameObjects */);
        this.terrainMap.draw(canvas, bmpTerrain);
        this.particles.drawBackground(canvas, bmpGameObjects);
        for (const o of this.objects) {
            o.draw(canvas, bmpGameObjects);
        }
        this.particles.drawForeground(canvas, bmpGameObjects);
    }
    isTileFree(x, y, direction, self) {
        if (x < 0 || y < 0 || x >= this.width || y >= this.height) {
            return false;
        }
        const terrainTile = this.tiles[y * this.width + x];
        if (terrainTile == 1 || terrainTile - 1 == oppositeDirection(direction)) {
            return false;
        }
        for (const o of this.objects) {
            if (o.isLocatedIn(x, y)) {
                const otype = o.getType();
                if ((otype == 1 /* ObjectType.Crate */ || otype == 5 /* ObjectType.Rubble */) &&
                    self.getType() == 4 /* ObjectType.Boulder */ &&
                    self.didMoveBefore()) {
                    return true;
                }
                return false;
            }
        }
        return true;
    }
    restart(noPush = false) {
        if (!noPush && this.states.length > 0) {
            this.states.push(new PuzzleState(this.objects));
        }
        this.resetProperties();
        this.initialState.recover(this.objects, this.particles);
    }
    undo() {
        if (this.states.length == 0) {
            return false;
        }
        const newState = this.states.pop();
        newState.recover(this.objects, this.particles);
        this.resetProperties();
        return true;
    }
    hasCleared() {
        return this.cleared;
    }
}
