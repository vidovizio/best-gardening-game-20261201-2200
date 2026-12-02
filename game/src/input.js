// Mouse, keyboard and pointer input for SUNSPROUT GARDEN.
// The renderer owns the logical->screen scale; it hands us a toField() so pointer
// coordinates map back into the fixed 1280x720 playfield.

const SEED_KEYS = { Digit1: 'lobak', Digit2: 'tomat', Digit3: 'labu' };

export function createInput(canvas, toField) {
  const pointer = { x: FIELD_W / 2, y: FIELD_H / 2, inside: false, down: false };
  const clicks = [];      // queued { x, y, button }
  const actions = [];     // queued action strings

  function fieldPoint(event) {
    const rect = canvas.getBoundingClientRect();
    return toField(event.clientX - rect.left, event.clientY - rect.top);
  }

  canvas.addEventListener('pointermove', (event) => {
    const p = fieldPoint(event);
    pointer.x = p.x; pointer.y = p.y; pointer.inside = true;
  });
  canvas.addEventListener('pointerleave', () => { pointer.inside = false; pointer.down = false; });
  canvas.addEventListener('pointerdown', (event) => {
    const p = fieldPoint(event);
    pointer.x = p.x; pointer.y = p.y; pointer.inside = true; pointer.down = true;
    clicks.push({ x: p.x, y: p.y, button: event.button });
    event.preventDefault();
  });
  canvas.addEventListener('pointerup', () => { pointer.down = false; });
  canvas.addEventListener('contextmenu', (event) => event.preventDefault());

  window.addEventListener('keydown', (event) => {
    if (event.repeat) return;
    const seed = SEED_KEYS[event.code];
    if (seed) { actions.push('seed:' + seed); event.preventDefault(); return; }
    switch (event.code) {
      case 'Space': actions.push('water'); event.preventDefault(); break;
      case 'Enter': actions.push('endday'); event.preventDefault(); break;
      case 'KeyP':
      case 'Escape': actions.push('pause'); event.preventDefault(); break;
      case 'KeyR': actions.push('restart'); event.preventDefault(); break;
      default: break;
    }
  });

  window.addEventListener('blur', () => { pointer.inside = false; pointer.down = false; });

  return {
    pointer,
    /** Take all queued clicks since last frame. */
    takeClicks() {
      const out = clicks.slice();
      clicks.length = 0;
      return out;
    },
    /** Take all queued key actions since last frame. */
    takeActions() {
      const out = actions.slice();
      actions.length = 0;
      return out;
    },
  };
}

const FIELD_W = 1280;
const FIELD_H = 720;