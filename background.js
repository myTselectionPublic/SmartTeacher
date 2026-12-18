import { smartschoolRpc } from './bridge.js';
import { refresh } from './toolbar.js';

chrome.action.onClicked.addListener(async (tab) => {
  const tabs = await chrome.tabs.query({ url: chrome.runtime.getManifest().host_permissions });
  const source = tabs.find(t => t.id === tab.id) ?? tabs.sort((a,b) => b.lastAccessed - a.lastAccessed)[0];
  await chrome.tabs.create({ url: chrome.runtime.getURL(source ? `app.html?source=${source.id}` : 'app.html') });
});

chrome.runtime.onMessage.addListener((message, sender, respond) => {
  if (sender.id !== chrome.runtime.id || sender.url?.split('?')[0] !== chrome.runtime.getURL('app.html')) return;
  (async () => {
    if (message.type !== 'rpc' || !Number.isInteger(message.tabId)) throw new Error('Ongeldige aanvraag.');
    const results = await chrome.scripting.executeScript({
      target: { tabId: message.tabId }, world: 'MAIN',
      // The first request discovers the teacher. Chrome rejects undefined script arguments.
      func: smartschoolRpc, args: [message.method, message.params, message.teacher ?? null, message.expectedOrigin ?? null]
    });
    return results[0]?.result ?? { ok: false, error: 'Geen antwoord van de Smartschool-tab.' };
  })().catch(error => {
    const detail = error.message || String(error);
    if (/No tab with id|Invalid tab ID|tab was closed/i.test(detail))
      return { ok: false, error: 'Open je Smartschool-tab en klik op Verbinden om opnieuw te zoeken.' };
    if (/Cannot access|permission/i.test(detail))
      return { ok: false, error: 'Chrome blokkeert toegang tot deze tab. Controleer de sitetoegang voor je school in de extensie-instellingen.' };
    return { ok: false, error: `Chrome kon ${message.method} niet uitvoeren. ${detail}` };
  })
    .then(result => {
      if (!result.ok || (message.method === 'getSessionUser' && !message.expectedOrigin)) refresh(message.tabId);
      else if (message.method === 'getNavigation' && result.result?.navigation?.length) refresh(message.tabId, result.origin);
      respond(result);
    });
  return true;
});
