import { getContext, setContext } from 'svelte';

const key = Symbol('campaign pause');

export function provideCampaignPause(read: () => boolean) {
  setContext(key, read);
}

// A review outside the campaign has its own active keyboard and timers.
export function campaignPause() {
  return getContext<() => boolean>(key) ?? (() => false);
}
