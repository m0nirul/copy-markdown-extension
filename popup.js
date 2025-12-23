const statusEl = document.getElementById("status");
const sel1El = document.getElementById("sel1");
const sel2El = document.getElementById("sel2");

function setStatus(t) { statusEl.textContent = t || ""; }

async function sendToTab(msg) {
  const res = await chrome.runtime.sendMessage(msg);
  if (!res?.ok) throw new Error(res?.error || "Failed");
  return res;
}

async function getCombinedPayload() {
    const selector1 =  "#element_1";
    const selector2 = "#element_2";
  return await sendToTab({
    type: "BUILD",
    selector1,
    selector2,
    inlineComputedStyles: true,
    addSeparator: true
  });
}

function htmlToMarkdown(html) {
  // TurndownService comes from turndown.js (loaded in popup.html)
  const td = new TurndownService({
    headingStyle: "atx",
    codeBlockStyle: "fenced"
  });

  // Optional: keep tables as HTML if Turndown messes them up.
  // td.keep(["table", "thead", "tbody", "tfoot", "tr", "th", "td"]);

  return td.turndown(html);
}

async function copyRichHtml(html, plain) {
  if (navigator.clipboard?.write && window.ClipboardItem) {
    const item = new ClipboardItem({
      "text/html": new Blob([html], { type: "text/html" }),
      "text/plain": new Blob([plain], { type: "text/plain" })
    });
    await navigator.clipboard.write([item]);
    return "clipboard.write(text/html)";
  }
  await navigator.clipboard.writeText(plain);
  return "clipboard.writeText(plain)";
}

async function copyMarkdown(md) {
  await navigator.clipboard.writeText(md);
  return "clipboard.writeText(markdown)";
}

document.getElementById("copyHtml").onclick = async () => {
  try {
    setStatus("Building…");
    const { html, plain } = await getCombinedPayload();
    setStatus("Copying HTML…");
    const method = await copyRichHtml(html, plain);
    setStatus(`Copied ✅ (${method})`);
  } catch (e) {
    setStatus(String(e));
  }
};

document.getElementById("copyMd").onclick = async () => {
  try {
    setStatus("Building…");
    const { html } = await getCombinedPayload();
    setStatus("Converting to Markdown…");
    const md = htmlToMarkdown(html);
    setStatus("Copying Markdown…");
    const method = await copyMarkdown(md);
    setStatus(`Copied ✅ (${method})`);
  } catch (e) {
    setStatus(String(e));
  }
};

document.getElementById("copyBoth").onclick = async () => {
  try {
    setStatus("Building…");
    const { html, plain } = await getCombinedPayload();

    const md = htmlToMarkdown(html);

    // Try to write multiple formats in one shot (best effort)
    if (navigator.clipboard?.write && window.ClipboardItem) {
      const item = new ClipboardItem({
        "text/html": new Blob([html], { type: "text/html" }),
        "text/plain": new Blob([plain], { type: "text/plain" }),
        "text/markdown": new Blob([md], { type: "text/markdown" })
      });
      await navigator.clipboard.write([item]);
      setStatus("Copied ✅ (HTML + Markdown)");
      return;
    }

    // Fallback: at least copy HTML-ish text
    await navigator.clipboard.writeText(plain);
    setStatus("Copied ✅ (plain fallback only)");
  } catch (e) {
    setStatus(String(e));
  }
};
