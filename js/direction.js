import { Vector } from "./vector.js";
const DIR_X = [0, 1, 0, -1, 0];
const DIR_Y = [0, 0, -1, 0, 1];
;
const OPPOSITE = [0 /* Direction.None */, 3 /* Direction.Left */, 4 /* Direction.Down */, 1 /* Direction.Right */, 2 /* Direction.Up */];
export const directionToVector = (dir) => {
    return new Vector(DIR_X[dir], DIR_Y[dir]);
};
export const oppositeDirection = (dir) => {
    return OPPOSITE[dir];
};
