import { untrack } from 'svelte';
import type { Game } from './game.svelte';
import { levelChime, warningChime } from './sound';

/** Chimes on a new level and with one minute to go. Call during component setup. */
export function useChimes(game: Game, audible: () => boolean) {
	let lastIndex: number | null = null;
	let warnedIndex = -1;

	$effect(() => {
		const { index, remaining, endsAt } = game.live;
		untrack(() => {
			const changed = lastIndex !== null && index !== lastIndex;
			lastIndex = index;
			if (endsAt === null || !audible()) return;
			if (changed) levelChime();
			else if (remaining <= 60_000 && warnedIndex !== index) {
				warnedIndex = index;
				warningChime();
			}
		});
	});
}

/** Keeps the screen on where the browser allows it (needs https or localhost). */
export function useWakeLock(active: () => boolean) {
	$effect(() => {
		if (!active() || !('wakeLock' in navigator)) return;
		let lock: WakeLockSentinel | undefined;
		let done = false;
		const request = async () => {
			if (document.visibilityState !== 'visible') return;
			try {
				lock = await navigator.wakeLock.request('screen');
				if (done) await lock.release();
			} catch {
				// Low battery or unsupported: the timer still works.
			}
		};
		const acquire = () => void request();
		acquire();
		document.addEventListener('visibilitychange', acquire);
		return () => {
			done = true;
			document.removeEventListener('visibilitychange', acquire);
			void lock?.release();
		};
	});
}
