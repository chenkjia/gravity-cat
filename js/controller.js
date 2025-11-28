;
class Action {
    constructor(keys = [], specialKeys = []) {
        this.state = 0 /* InputState.Up */;
        this.timestamp = 0.0;
        this.keys = keys;
        this.specialKeys = specialKeys;
    }
    toActionState() {
        return { state: this.state, timestamp: this.timestamp };
    }
}
export class Controller {
    constructor(actions) {
        this.anyPressed = false;
        this.keyStates = new Map();
        this.specialKeyStates = new Map();
        this.actions = new Map();
        const preventableRaw = [];
        const preventableSpecialRaw = [];
        for (const a of actions) {
            if (a.prevent) {
                preventableRaw.push(...a.keys);
                preventableSpecialRaw.push(...a.specialKeys);
            }
            this.actions.set(a.id, new Action(a.keys, a.specialKeys));
        }
        // This way we *prevent* duplicates
        this.preventableKeys = Array.from(new Set(preventableRaw));
        this.preventableSpecialKeys = Array.from(new Set(preventableSpecialRaw));
        // Set listeners
        window.addEventListener("keydown", (ev) => {
            if (this.preventableKeys.includes(ev.code) ||
                this.preventableSpecialKeys.includes(ev.key)) {
                ev.preventDefault();
            }
            this.inputEvent(this.keyStates, ev.code, ev.timeStamp, true);
            this.inputEvent(this.specialKeyStates, ev.key, ev.timeStamp, true);
        });
        window.addEventListener("keyup", (ev) => {
            if (this.preventableKeys.includes(ev.code) ||
                this.preventableSpecialKeys.includes(ev.key)) {
                ev.preventDefault();
            }
            this.inputEvent(this.keyStates, ev.code, ev.timeStamp, false);
            this.inputEvent(this.specialKeyStates, ev.key, ev.timeStamp, false);
        });
        window.addEventListener("mousemove", (ev) => window.focus());
        window.addEventListener("mousedown", (ev) => window.focus());
    }
    inputEvent(states, key, timestamp, pressed) {
        let state = states.get(key);
        if (state === undefined) {
            state = [0 /* InputState.Up */, 0.0];
            states.set(key, state);
        }
        if (pressed) {
            if (state[0] == 1 /* InputState.Down */) {
                return;
            }
            state[0] = 3 /* InputState.Pressed */;
            state[1] = timestamp;
            this.anyPressed = true;
            return;
        }
        if (state[0] == 0 /* InputState.Up */) {
            return;
        }
        state[0] = 2 /* InputState.Released */;
        state[1] = 0; // timestamp;
    }
    updateStateArray(states) {
        for (const state of states.values()) {
            if (state[0] == 3 /* InputState.Pressed */) {
                state[0] = 1 /* InputState.Down */;
            }
            else if (state[0] == 2 /* InputState.Released */) {
                state[0] = 0 /* InputState.Up */;
            }
            // Set timestamp to zero if not pressed (since we do not care
            // about the timestamp when something is released)
            if ((state[0] & 1 /* InputState.DownOrPressed */) == 0) {
                state[1] = 0.0;
            }
        }
    }
    updateActionState(action) {
        action.state = 0 /* InputState.Up */;
        action.timestamp = 0.0;
        // Check keys
        for (const k of action.keys) {
            const state = this.keyStates.get(k) ?? [0 /* InputState.Up */, 0.0];
            if (state[0] != 0 /* InputState.Up */) {
                action.state = state[0];
                if (state[1] > action.timestamp) {
                    action.timestamp = state[1];
                }
            }
        }
        if (action.state != 0 /* InputState.Up */) {
            return;
        }
        // Check "special" keys
        for (const k of action.specialKeys) {
            const state = this.specialKeyStates.get(k) ?? [0 /* InputState.Up */, 0.0];
            if (state[0] != 0 /* InputState.Up */) {
                action.state = state[0];
                if (state[1] > action.timestamp) {
                    action.timestamp = state[1];
                }
            }
        }
    }
    preUpdate() {
        // Update actions
        for (const action of this.actions.values()) {
            this.updateActionState(action);
        }
    }
    postUpdate() {
        this.updateStateArray(this.keyStates);
        this.updateStateArray(this.specialKeyStates);
        this.anyPressed = false;
    }
    getAction(id) {
        return this.actions.get(id)?.toActionState() ?? { state: 0 /* InputState.Up */, timestamp: 0.0 };
    }
    anythingPressed() {
        return this.anyPressed;
    }
}
