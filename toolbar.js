// White S from https://static4.smart-school.net/smsc/svg/favicon/favicon.svg
const mark = new Path2D('M12.86 39.2864C14.7993 40.4588 18.6777 41.4783 22.4514 41.4783C31.5187 41.4783 35.8165 36.6867 35.8165 31.1304C35.8165 26.1859 32.8814 23.1784 26.7492 20.9355C22.0321 19.1514 19.9881 17.928 19.9881 15.2774C19.9881 13.2384 21.7177 11.1484 25.8058 11.1484C29.1078 11.1484 31.5711 12.1169 32.8814 12.7796L34.4014 7.73313C32.567 6.81559 29.7891 6 25.963 6C18.2585 6 13.4365 10.2309 13.4365 15.8891C13.4365 20.8336 17.1578 23.8411 23.028 25.8801C27.483 27.4603 29.265 28.9895 29.265 31.5892C29.265 34.3928 26.9589 36.2789 22.8707 36.2789C19.5688 36.2789 16.3716 35.2594 14.3275 34.087L12.86 39.2864Z');
const titles = ['Geen Smartschool-tab', 'Smartschool geopend · niet verbonden', 'Smartschool verbonden'];
const patterns = chrome.runtime.getManifest().host_permissions;
const key = id => 'connected:' + id;
let queue = Promise.resolve();
let displayed;

function icon(state, size) {
  const ctx = new OffscreenCanvas(size, size).getContext('2d');
  ctx.scale(size / 48, size / 48);
  if (state === 2) {
    ctx.fillStyle = '#0068ee';
    ctx.beginPath();
    ctx.roundRect(0, 0, 48, 48, 7);
    ctx.fill();
    ctx.translate(5, 5);
    ctx.scale(38 / 48, 38 / 48);
  }
  ctx.fillStyle = state ? '#ff520e' : '#84888e';
  ctx.beginPath();
  ctx.roundRect(0, 0, 48, 48, 5);
  ctx.fill();
  ctx.fillStyle = 'white';
  ctx.fill(mark);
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
