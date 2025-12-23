(() => {
  function deepQuerySelector(selector, root = document) {
    // Light DOM first
    const direct = root.querySelector?.(selector);
    if (direct) return direct;

    // Walk elements and recurse into OPEN shadow roots
    const start = root instanceof Document ? root.documentElement : root;
    const walker = document.createTreeWalker(start, NodeFilter.SHOW_ELEMENT);

    let node = walker.currentNode;
    while (node) {
      if (node.shadowRoot) {
        const found = deepQuerySelector(selector, node.shadowRoot);
        if (found) return found;
      }
      node = walker.nextNode();
    }
    return null;
  }

  function inlineStylesDeep(el) {
    if (!(el instanceof Element)) return;
    const cs = getComputedStyle(el);
    let s = "";
    for (const prop of cs) s += `${prop}:${cs.getPropertyValue(prop)};`;
    el.setAttribute("style", s);
    for (const child of el.children) inlineStylesDeep(child);
  }

  function buildCombined(selector1, selector2, opts = {}) {
    const { inlineComputedStyles = true, addSeparator = true } = opts;

    const a = deepQuerySelector(".pl-question-container");
    // const b = deepQuerySelector(".pl-answer-container");
    const b = document.querySelector(".pl-flex.pl-flex-grow.pl-px-2.pl-text-secondaryBackgroundFont");

    if (!a) throw new Error(`Not found: ${selector1}`);
    if (!b) throw new Error(`Not found: ${selector2}`);

    const q = document.querySelector(".pl-breadcrumbs.pl-mx-2.pl-overflow-hidden.pl-p-0.pl-text-base.pl-font-semibold")
    const title = q.childNodes[0].childNodes[1]

    const tq = title.cloneNode(true);
    const c1 = a.cloneNode(true);
    const c2 = b.cloneNode(true);

    if (inlineComputedStyles) {
      inlineStylesDeep(c1);
      inlineStylesDeep(c2);
    }

    const wrapper = document.createElement("div");
    wrapper.appendChild(tq);
    wrapper.appendChild(c1);

    if (addSeparator) {
      const sep = document.createElement("div");
      sep.style.cssText = "height:12px;";
      wrapper.appendChild(sep);
    }

    wrapper.appendChild(c2);

    return { html: wrapper.outerHTML, plain: wrapper.innerText };
  }

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    try {
      if (msg.type === "__ping__") return sendResponse({ ok: true });

      if (msg.type === "BUILD") {
        const { html, plain } = buildCombined(
          msg.selector1,
          msg.selector2,
          {
            inlineComputedStyles: !!msg.inlineComputedStyles,
            addSeparator: msg.addSeparator !== false
          }
        );
        return sendResponse({ ok: true, html, plain });
      }

      sendResponse({ ok: false, error: "Unknown message." });
    } catch (e) {
      sendResponse({ ok: false, error: String(e) });
    }
  });
})();
