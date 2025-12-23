async function ensureScripts(tabId) {
  // Inject content.js (and only content.js) into the page context.
  // Clipboard write happens in popup (reliable user gesture).
  try {
    await chrome.tabs.sendMessage(tabId, { type: "__ping__" });
  } catch {
    await chrome.scripting.executeScript({
      target: { tabId },
      files: ["content.js"]
    });
  }
}

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  (async () => {
    const [tab] = await chrome.tabs.query({ active: true, lastFocusedWindow: true });
    if (!tab?.id) return sendResponse({ ok: false, error: "No active tab." });

    await ensureScripts(tab.id);

    const res = await chrome.tabs.sendMessage(tab.id, msg);
    sendResponse(res);
  })().catch(err => sendResponse({ ok: false, error: String(err) }));

  return true;
});
