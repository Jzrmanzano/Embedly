/* The Raspberry Pi in the lesson: what is plugged in, and how far it has got with starting. */
import { CARD_STAGE, PI_START, type Plug } from '../data/pi';

export interface Pi {
  card: boolean; screen: boolean; keys: boolean; power: boolean;
  /** `stuck` is waiting for a card to start from, and `standby` is shut down with the power still connected. */
  phase: 'off' | 'starting' | 'stuck' | 'running' | 'standby';
  /** The step of PI_START it is on, while it is starting or stuck. */
  stage: number;
  /** Something the student should know about what they just did. */
  notice: string | null;
}
export const NEW_PI: Pi = { card: false, screen: false, keys: false, power: false, phase: 'off', stage: 0, notice: null };

/** Plugs a thing in, or pulls it out. */
export function togglePlug(pi: Pi, what: Plug): Pi {
  const next: Pi = { ...pi, notice: null, [what]: !pi[what] };
  if (what === 'power') {
    if (next.power) return { ...next, phase: 'starting', stage: 0 };
    const cut = pi.phase === 'running' || (pi.phase === 'starting' && pi.stage >= CARD_STAGE);
    return { ...next, phase: 'off', notice: cut ? 'You pulled the power while the Pi was using its card. On a real one that can damage the files on it. Press the power button to shut down first, and wait for the red light.' : null };
  }
  if (what === 'card') {
    if (pi.card && (pi.phase === 'running' || pi.phase === 'starting')) return { ...pi, notice: 'Leave the card in while the Pi is on: the operating system is running from it. Shut down first.' };
    if (next.card && pi.phase === 'stuck') return { ...next, phase: 'starting' };   // the bootloader keeps looking until it finds one
  }
  return next;
}

/** The next step of starting up. It stops at the card's step until there is a card. */
export function advance(pi: Pi): Pi {
  if (pi.phase !== 'starting') return pi;
  if (pi.stage === CARD_STAGE && !pi.card) return { ...pi, phase: 'stuck' };
  return pi.stage === PI_START.length - 1 ? { ...pi, phase: 'running' } : { ...pi, stage: pi.stage + 1 };
}

/** The power button: shuts a running Pi down, and starts one that is shut down. */
export function pressButton(pi: Pi): Pi {
  if (pi.phase === 'running') return { ...pi, phase: 'standby', notice: null };
  if (pi.phase === 'standby') return { ...pi, phase: 'starting', stage: 0, notice: null };
  return pi;
}

/** Up and running, with everything needed to use it. */
export const ready = (pi: Pi) => pi.phase === 'running' && pi.screen && pi.keys;
