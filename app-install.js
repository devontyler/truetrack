(() => {
  'use strict';

  // Resolve against this file, whether launched from the landing page or the nested builder.
  const scope = new URL('./', document.currentScript.src);
  const offlineButton = document.querySelector('[data-offline-enable]');
  const installButton = document.querySelector('[data-install-app]');
  const status = document.querySelector('[data-app-status]');
  const standalone = window.matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const canSave = ['https:', 'http:'].includes(scope.protocol) && window.isSecureContext && 'serviceWorker' in navigator;
  let installPrompt;
  let currentSave;

  function say(message) {
    if (status) status.textContent = message;
  }

  function showReady() {
    if (offlineButton) offlineButton.hidden = true;
    say('Ready offline. The builder and help pages are saved on this device.');
  }

  function waitForActivation(registration) {
    if (registration.active?.state === 'activated') return Promise.resolve();
    const worker = registration.installing || registration.waiting || registration.active;
    if (!worker) return Promise.reject(new Error('Offline installation did not start.'));
    return new Promise((resolve, reject) => {
      function check() {
        if (worker.state !== 'activated' && worker.state !== 'redundant') return;
        worker.removeEventListener('statechange', check);
        if (worker.state === 'activated') resolve();
        else reject(new Error('Offline installation did not finish.'));
      }
      worker.addEventListener('statechange', check);
      check();
    });
  }

  async function saveOffline() {
    if (!canSave) return;
    if (currentSave) return currentSave;
    if (offlineButton) offlineButton.disabled = true;
    say('Saving the app files for offline use…');
    currentSave = (async () => {
      try {
        const registration = await navigator.serviceWorker.register(new URL('sw.js', scope), {
          scope: scope.href, updateViaCache: 'none'
        });
        await waitForActivation(registration);
        showReady();
      } catch {
        if (offlineButton) offlineButton.hidden = false;
        say('Offline setup could not finish. Reconnect and try again, or open the downloaded source folder.');
      } finally {
        if (offlineButton) offlineButton.disabled = false;
        currentSave = null;
      }
    })();
    return currentSave;
  }

  if (canSave) {
    if (offlineButton) {
      offlineButton.hidden = false;
      offlineButton.addEventListener('click', saveOffline);
    }
    if (standalone) {
      saveOffline();
    } else if (offlineButton) {
      navigator.serviceWorker.getRegistration(scope.href).then(registration => {
        if (registration?.scope === scope.href && registration.active?.state === 'activated') showReady();
      }).catch(() => {}); // A normal online visit also works with storage disabled.
    }
  } else if (offlineButton) {
    say(scope.protocol === 'file:' ? 'This downloaded copy already works offline.' :
      'Open the downloaded source folder to use the builder offline in this browser.');
  }

  if (installButton) {
    window.addEventListener('beforeinstallprompt', event => {
      if (standalone) return;
      event.preventDefault();
      installPrompt = event;
      installButton.hidden = false;
    });
    installButton.addEventListener('click', async () => {
      if (!installPrompt) return;
      const prompt = installPrompt;
      installPrompt = null;
      installButton.hidden = true;
      try {
        await prompt.prompt();
        const choice = await prompt.userChoice;
        if (choice.outcome === 'accepted') await saveOffline();
      } catch {
        say('Use the install or home screen option in your browser menu.');
      }
    });
  }

  window.addEventListener('appinstalled', () => {
    if (installButton) installButton.hidden = true;
    installPrompt = null;
    saveOffline();
  });
})();
