// The strokes of a drawing are kept in the browser: loading the page again must not lose the drawing.
export function forgetStrokes(start: string, keep = '') {
  Object.keys(localStorage)
    .filter((key) => key.startsWith(start) && key !== keep)
    .forEach((key) => localStorage.removeItem(key));
}

export function saveStrokes(key: string, strokes: string) {
  try {
    localStorage.setItem(key, strokes);
  } catch {
    // storage full: the drawing is still on the board
  }
}

export const savedStrokes = (key: string) => localStorage.getItem(key) || '[]';
