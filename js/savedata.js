const LOCALSTORAGE_KEY = "lsjn25a";
export const saveProgress = (levelsBeaten) => {
    try {
        const data = levelsBeaten.map((v) => String(Number(v))).join("");
        window["localStorage"]["setItem"](LOCALSTORAGE_KEY, data);
    }
    catch (e) { }
};
export const loadProgress = () => {
    try {
        return (window["localStorage"]["getItem"](LOCALSTORAGE_KEY) ?? "")
            .split("").map((i) => Number(i) == 1);
    }
    catch (e) { }
    return (new Array(12)).fill(false);
};
export const savedataExists = () => {
    try {
        return window["localStorage"]["getItem"](LOCALSTORAGE_KEY) != null;
    }
    catch (e) { }
    return false;
};
