export const approachValue = (x, target, step) => {
    if (x < target) {
        return Math.min(target, x + step);
    }
    return Math.max(target, x - step);
};
