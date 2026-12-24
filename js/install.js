/* Install prompt plumbing, kept out of main.js so views can use it without a cycle. */
let deferred = null;

window.addEventListener('beforeinstallprompt', (event) => {
  event.preventDefault();
  deferred = event;
  document.dispatchEvent(new CustomEvent('sakinah:installable'));
});
window.addEventListener('appinstalled', () => {
  deferred = null;
});

export const installAvailable = () => Boolean(deferred);

export async function promptInstall() {
  if (!deferred) return false;
  deferred.prompt();
  const choice = await deferred.userChoice;
  deferred = null;
  return choice?.outcome === 'accepted';
}

export const isStandalone = () =>
  window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;

export const isIos = () =>
  /iPad|iPhone|iPod/.test(navigator.userAgent) && !window.MSStream;
