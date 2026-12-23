// Browsers slow down the timers of a page in the background, but not those of a worker. So this one watches the end time.
// It looks at the clock every second, because one long wait can end a little early, or late after the computer slept.
let timer: ReturnType<typeof setTimeout> | undefined;
function watch(ends: number) {
  const left = ends - Date.now();
  if (left <= 0) postMessage(0);
  else timer = setTimeout(watch, Math.min(left + 1, 1000), ends);
}
onmessage = (e: MessageEvent<number | null>) => {
  clearTimeout(timer);
  if (e.data !== null) watch(e.data);
};
