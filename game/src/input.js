// Wrenhollow Garden — input: mouse clicks and keyboard shortcuts, one job each.
// The game is pointer-first: every action is a click on a plot, a tool, a seed, or
// a button. Keys are shortcuts for the same actions, never the only way to do them.

export function createInput(canvas) {
  const input = {
    mouseX: -1, mouseY: -1, mouseDown: false,
    clicked: null, // {x, y} in logical field coordinates, consumed by main.js
    keys: new Set(),
    pressed: new Set(), // keys pressed since the last frame, consumed by main.js
  };
  const toLogical = (e) => {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (e.clientX - rect.left) * (1280 / rect.width),
      y: (e.clientY - rect.top) * (800 / rect.height),
    };
  };
  canvas.addEventListener('mousemove', (e) => {
    const p = toLogical(e);
    input.mouseX = p.x; input.mouseY = p.y;
  });
  canvas.addEventListener('mousedown', (e) => {
    const p = toLogical(e);
    input.mouseDown = true;
    input.clicked = p;
  });
  window.addEventListener('mouseup', () => { input.mouseDown = false; });
  canvas.addEventListener('mouseleave', () => { input.mouseX = -1; input.mouseY = -1; });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    input.keys.add(e.key.toLowerCase());
    input.pressed.add(e.key.toLowerCase());
    if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(e.key.toLowerCase())) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => { input.keys.delete(e.key.toLowerCase()); });
  return input;
}

/** Take and clear the click queued since the last frame. */
export function takeClick(input) {
  const c = input.clicked;
  input.clicked = null;
  return c;
}

/** Take and clear the keys pressed since the last frame. */
export function takePressed(input) {
  const keys = [...input.pressed];
  input.pressed.clear();
  return keys;
}
