<script lang="ts">
	import { THEMES, type Game, type ThemeId } from './game.svelte';

	let { game, cohostLink }: { game: Game; cohostLink: string } = $props();

	let dialog: HTMLDialogElement;
	let copied = $state(false);
	let confirmingReset = $state(false);
	// Clipboard access needs https, so the button is left out on a plain home-network address.
	const canCopy = 'clipboard' in navigator;

	const themes = Object.keys(THEMES) as ThemeId[];
	const groups = [
		{ name: 'Electric family', ids: themes.filter((id) => id.startsWith('electric')) },
		{ name: 'Others', ids: themes.filter((id) => !id.startsWith('electric')) }
	];
	let swatch = $derived(THEMES[game.s.theme].swatch);

	async function copyCohostLink() {
		await navigator.clipboard.writeText(cohostLink);
		copied = true;
		setTimeout(() => (copied = false), 2500);
	}

	function reset() {
		if (confirmingReset) {
			game.newNight();
			dialog.close();
		}
		confirmingReset = !confirmingReset;
	}
</script>

<button class="gear" onclick={() => dialog.showModal()} aria-label="Settings">⚙︎</button>

<!-- A tap on the dimmed background closes it; Esc and the Done button do the same. -->
<dialog
	bind:this={dialog}
	class="panel"
	aria-labelledby="settings-title"
	onclick={(e) => e.target === dialog && dialog.close()}
	onclose={() => (confirmingReset = false)}
>
	<div class="body">
		<header>
			<h2 id="settings-title">Settings</h2>
			<button class="small" onclick={() => dialog.close()}>Done</button>
		</header>

		<label for="design">Design</label>
		<div class="design">
			<span
				class="swatch"
				style:background={`linear-gradient(135deg, ${swatch[0]} 0 60%, ${swatch[1]} 60%)`}
			></span>
			<select id="design" bind:value={game.s.theme}>
				{#each groups as group (group.name)}
					<optgroup label={group.name}>
						{#each group.ids as id (id)}
							<option value={id}>{THEMES[id].label}</option>
						{/each}
					</optgroup>
				{/each}
			</select>
		</div>

		<button onclick={() => (game.s.sound = !game.s.sound)} aria-pressed={game.s.sound}>
			{game.s.sound ? '🔔 Sound on' : '🔕 Sound off'}
		</button>
		{#if canCopy}
			<button onclick={copyCohostLink}>{copied ? 'Link copied' : 'Copy co-host link'}</button>
		{/if}
		<button
			class={{ danger: confirmingReset }}
			onclick={reset}
			onblur={() => (confirmingReset = false)}
		>
			{confirmingReset ? 'Tap again to reset' : 'New night'}
		</button>
	</div>
</dialog>

<style>
	.gear {
		font-size: 1.4rem;
		line-height: 1;
		padding: 0.45rem 0.65rem;
	}
	dialog {
		width: min(22rem, calc(100vw - 2rem));
		padding: 0;
		color: var(--text);
		background: var(--bg);
	}
	dialog::backdrop {
		background: rgb(0 0 0 / 0.6);
	}
	.body {
		display: grid;
		gap: 0.7rem;
		padding: 1rem;
	}
	header {
		margin: 0;
	}
	label {
		font-size: 0.85rem;
		color: var(--muted);
		margin-bottom: -0.4rem;
	}
	.design {
		display: flex;
		align-items: center;
		gap: 0.6rem;
	}
	select {
		flex: 1;
		font-size: 1.1rem;
	}
	.swatch {
		width: 2rem;
		height: 2rem;
		border-radius: 50%;
		border: 1px solid var(--line);
		flex: none;
	}
</style>
