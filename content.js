console.log("✨ Prompt Enhancer Content Loaded");

let enabled = true;
chrome.storage.local.get("enabled", d => enabled = d.enabled !== false);

const selectors = [
  "textarea",
  "[contenteditable='true']",
  "div[role='textbox']"
];

// Watch the page for new elements
const observer = new MutationObserver(() => enabled && attach());
observer.observe(document.body, { childList: true, subtree: true });
setTimeout(attach, 1000);

function attach() {
  selectors.forEach(sel => {
    document.querySelectorAll(sel).forEach(el => {
      if (!el.dataset.pe && isVisible(el)) injectButton(el);
    });
  });
}

function isVisible(el) {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.height > 0;
}

function injectButton(el) {
  el.dataset.pe = "true";

  const wrap = el.parentElement;
  if (getComputedStyle(wrap).position === "static") {
    wrap.style.position = "relative";
  }

  const btn = document.createElement("button");
  btn.className = "pe-float-btn";
  btn.textContent = "✨ Enhance";

  btn.onclick = evt => {
    evt.stopPropagation();
    enhancePrompt(el);
  };

  wrap.appendChild(btn);
}

function enhancePrompt(el) {
  const text = el.value ?? el.innerText;
  if (!text.trim()) return toast("Type something first ✏️");

  chrome.runtime.sendMessage({ action: "enhance", prompt: text.trim() }, res => {
    if (!res?.ok) return toast("Error 😢");

    openModal(text.trim(), res.enhanced, el);

    if (res.fallback) toast("Offline rewrite ⚙️");
  });
}

function openModal(original, enhanced, el) {
  const bg = document.createElement("div");
  bg.className = "pe-modal-bg visible";

  const box = document.createElement("div");
  box.className = "pe-modal";

  box.innerHTML = `
    <h2>Enhanced Prompt</h2>

    <div class="block">
      <p class="label">Original</p>
      <pre>${escape(original)}</pre>
    </div>

    <div class="block">
      <p class="label">Improved</p>
      <pre>${escape(enhanced)}</pre>
    </div>

    <div class="actions">
      <button data-a="use">Use</button>
      <button data-a="regen">Regenerate</button>
      <button data-a="close">Cancel</button>
    </div>
  `;

  bg.appendChild(box);
  document.body.appendChild(bg);

  const close = () => bg.remove();
  bg.onclick = e => { if (e.target === bg) close(); };
  document.addEventListener("keydown", escClose);

  function escClose(e) {
    if (e.key === "Escape") close();
    document.removeEventListener("keydown", escClose);
  }

  box.onclick = e => {
    const a = e.target.dataset.a;
    if (!a) return;

    if (a === "close") return close();

    if (a === "regen") {
      close();
      enhancePrompt(el);
    }

    if (a === "use") {
      if (el.value !== undefined) {
        el.value = enhanced;
      } else {
        el.innerText = enhanced;
      }
      el.dispatchEvent(new Event("input", { bubbles: true }));
      toast("Applied 🚀");
      close();
    }
  };
}

function toast(msg) {
  const t = document.createElement("div");
  t.className = "pe-toast";
  t.textContent = msg;
  document.body.appendChild(t);
  setTimeout(() => t.classList.add("show"), 10);
  setTimeout(() => t.remove(), 2200);
}

// Clean escape for HTML display
function escape(str) {
  return str.replace(/[&<>]/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;'
  }[c]));
}
