let context: AudioContext | undefined;

/** Browsers only allow audio after a click, so call this from the Start button. */
export function unlockAudio() {
	context ??= new AudioContext();
	void context.resume();
}

function beep(frequency: number, at: number, length: number) {
	if (!context) return;
	const osc = context.createOscillator();
	const gain = context.createGain();
	const start = context.currentTime + at;
	osc.type = 'triangle';
	osc.frequency.value = frequency;
	gain.gain.setValueAtTime(0.0001, start);
	gain.gain.exponentialRampToValueAtTime(0.4, start + 0.02);
	gain.gain.exponentialRampToValueAtTime(0.0001, start + length);
	osc.connect(gain).connect(context.destination);
	osc.start(start);
	osc.stop(start + length);
}

export function warningChime() {
	beep(660, 0, 0.25);
	beep(660, 0.35, 0.25);
}

export function levelChime() {
	[523, 659, 784, 1047].forEach((f, i) => beep(f, i * 0.18, 0.5));
}
