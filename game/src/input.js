// Keyboard + mouse, mapped onto the 1280x720 logical field. The mouse steers
// the firefly (it follows the pointer); WASD / arrows steer too. Space or a
// click dashes, P or Escape pauses, M mutes, Enter / Space confirms.

import { FIELD } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const KEYMAP = {
  ArrowLeft: 'left', KeyA: 'left',
  ArrowRight: 'right', KeyD: 'right',
  ArrowUp: 'up', KeyW: 'up',
  ArrowDown: 'down', KeyS: 'down',
};

export function createInput(canvas) {
  const keys = new Set();
  let actions = 0;
  let dashQueued = false;
  let pointer = { x: FIELD.width / 2, y: FIELD.height / 2 + 60, active: false };

  function toLogical(event) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((event.clientX - rect.left) / rect.width) * FIELD.width,
      y: ((event.clientY - rect.top) / rect.height) * FIELD.height,
    };
  }

  function onKeyDown(event) {
    if (event.repeat) return;
    const mapped = KEYMAP[event.code];
    if (mapped) {
      keys.add(mapped);
      event.preventDefault();
      return;
    }
    if (event.code === 'Space') {
      dashQueued = true;
      actions |= ACTION_CONFIRM;
      event.preventDefault();
    } else if (event.code === 'Enter') {
      actions |= ACTION_CONFIRM;
    } else if (event.code === 'KeyP' || event.code === 'Escape') {
      actions |= ACTION_PAUSE;
    } else if (event.code === 'KeyM') {
      actions |= ACTION_MUTE;
    }
  }

  function onKeyUp(event) {
    const mapped = KEYMAP[event.code];
    if (mapped) keys.delete(mapped);
  }

  function onPointerMove(event) {
    pointer = { ...toLogical(event), active: true };
  }

  function onPointerDown(event) {
    pointer = { ...toLogical(event), active: true };
    dashQueued = true;
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointermove', onPointerMove);
  canvas.addEventListener('pointerdown', onPointerDown);

  return {
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    takeDash() {
      const d = dashQueued;
      dashQueued = false;
      return d;
    },
    input() {
      const kx = (keys.has('right') ? 1 : 0) - (keys.has('left') ? 1 : 0);
      const ky = (keys.has('down') ? 1 : 0) - (keys.has('up') ? 1 : 0);
      return { tx: pointer.x, ty: pointer.y, kx, ky, dash: this.takeDash() };
    },
  };
}
