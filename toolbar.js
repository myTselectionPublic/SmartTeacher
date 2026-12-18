import { drawIcon } from './icon.js';
const titles = ['Geen Smartschool-tab', 'Smartschool geopend · niet verbonden', 'Smartschool verbonden'];
const patterns = chrome.runtime.getManifest().host_permissions;
const key = id => 'connected:' + id;
let queue = Promise.resolve();
let displayed;

function icon(state, size) {
  const ctx = new OffscreenCanvas(size, size).getContext('2d');
  drawIcon(ctx, state, size);
  return ctx.getImageData(0, 0, size, size);
}

export function refresh(tabId, origin) {
  queue = queue.catch(console.error).then(async () => {
    if (tabId != null) {
      if (origin) await chrome.storage.session.set({ [key(tabId)]: origin });
      else await chrome.storage.session.remove(key(tabId));
    }
    const tabs = await chrome.tabs.query({ url: patterns });
    const saved = await chrome.storage.session.get(tabs.map(t => key(t.id)));
    const connected = tabs.some(t => t.url && saved[key(t.id)] === new URL(t.url).origin);
    const state = connected ? 2 : tabs.length ? 1 : 0;
    if (state === displayed) return;
    const imageData = Object.fromEntries([16, 20, 24, 32, 40, 48, 64].map(size => [size, icon(state, size)]));
    await chrome.action.setIcon({ imageData });
    // Share the actual 32px toolbar bitmap with current and future workspace tabs.
    const canvas = new OffscreenCanvas(32, 32);
    canvas.getContext('2d').putImageData(imageData[32], 0, 0);
    const bytes = new Uint8Array(await (await canvas.convertToBlob()).arrayBuffer());
    await chrome.storage.session.set({ favicon: 'data:image/png;base64,' + btoa(String.fromCharCode(...bytes)) });
    await chrome.action.setTitle({ title: 'SmartTeacher · ' + titles[state] });
    displayed = state;
  });
  return queue;
}

chrome.tabs.onUpdated.addListener((id, change) => {
  if (change.status === 'loading' || change.url) refresh(id);
  else if (change.status === 'complete') refresh();
});
chrome.tabs.onRemoved.addListener(id => refresh(id));
chrome.tabs.onReplaced.addListener((added, removed) => refresh(removed));
chrome.runtime.onStartup.addListener(() => refresh());
chrome.runtime.onInstalled.addListener(() => refresh());
refresh();
