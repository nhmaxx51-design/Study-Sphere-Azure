let selunaraInstallPrompt;
const installButton = document.querySelector('[data-pwa-install]');
const installStatus = document.querySelector('#install-status');
const installHelp = document.querySelector('#install-help');

function installNotice(message) {
  if (installStatus) installStatus.textContent = message;
}

function markInstalled() {
  if (installButton) {
    installButton.disabled = true;
    installButton.textContent = 'App open';
  }
  installNotice('Study Sphere is open in its installed app window.');
}

window.addEventListener('beforeinstallprompt', event => {
  event.preventDefault();
  selunaraInstallPrompt = event;
});
window.addEventListener('appinstalled', () => {
  selunaraInstallPrompt = null;
  if (installButton) {
    installButton.disabled = true;
    installButton.textContent = 'Installed';
  }
  installNotice('Study Sphere was installed. Look for it on your home screen or desktop.');
});

const standalone = window.matchMedia('(display-mode: standalone)');
if (standalone.matches || navigator.standalone === true) markInstalled();
standalone.addEventListener('change', event => {
  if (event.matches) markInstalled();
});

installButton?.addEventListener('click', async () => {
  if (!selunaraInstallPrompt) {
    if (installHelp) installHelp.open = true;
    installNotice('Use the instructions below if your browser does not show an install prompt.');
    return;
  }
  const prompt = selunaraInstallPrompt;
  selunaraInstallPrompt = null;
  try {
    await prompt.prompt();
    const choice = await prompt.userChoice;
    if (choice.outcome !== 'accepted') installNotice('You can install Study Sphere later from your browser menu.');
  } catch {
    if (installHelp) installHelp.open = true;
    installNotice('Use your browser menu to install Study Sphere.');
  }
});

if ('serviceWorker' in navigator && window.isSecureContext) {
  navigator.serviceWorker.register('/selunara-sw.js').catch(() => {
    installNotice('Offline setup is unavailable in this browser. You can use the website online.');
  });
}
