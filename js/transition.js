import { Vector } from "./vector.js";
export class Transition {
    constructor(screenWidth, screenHeight) {
        this.type = 0 /* TransitionType.None */;
        this.timer = 0.0;
        this.speed = 0.0;
        this.fadingIn = false;
        this.active = false;
        this.fadeEvent = () => { };
        this.center = Vector.zero();
        this.screenWidth = screenWidth;
        this.screenHeight = screenHeight;
    }
    activate(type, speed, fadeIn, event = () => { }, centerx = this.screenWidth / 2.0, centery = this.screenHeight / 2.0) {
        this.type = type;
        this.speed = speed;
        this.fadingIn = fadeIn;
        this.fadeEvent = event;
        this.timer = 0.0;
        this.center.setValues(centerx, centery);
        this.active = true;
    }
    update(tick) {
        if (!this.active) {
            return;
        }
        this.timer += this.speed * tick;
        if (this.timer >= 1.0) {
            this.timer -= 1.0;
            this.active = this.fadingIn;
            if (this.fadingIn) {
                this.fadeEvent();
            }
            this.fadingIn = false;
        }
    }
    draw(canvas) {
        if (!this.active || this.type == 0 /* TransitionType.None */) {
            return;
        }
        const t = this.fadingIn ? this.timer : 1.0 - this.timer;
        switch (this.type) {
            case 1 /* TransitionType.Fade */:
                canvas.setColor(`rgba(0,0,0,${t})`);
                canvas.fillRect();
                break;
            case 2 /* TransitionType.Circle */: {
                const maxRadius = Math.max(Math.hypot(this.center.x, this.center.y), Math.hypot(canvas.width - this.center.x, this.center.y), Math.hypot(canvas.width - this.center.x, canvas.height - this.center.y), Math.hypot(this.center.x, canvas.height - this.center.y));
                const radius = (1.0 - t) * (1.0 - t) * maxRadius;
                canvas.setColor("#000000");
                canvas.fillCircleOutside(radius, this.center.x, this.center.y);
                break;
            }
            default:
                break;
        }
    }
    isActive() {
        return this.active;
    }
    setCenter(x, y) {
        this.center.setValues(x, y);
    }
    deactivate() {
        this.active = false;
    }
}
