console.log("✨ Popup Loaded");

const enableSwitch = document.getElementById("toggleEnable");
const statCount = document.getElementById("statCount");

// Load current state
chrome.storage.local.get(["enabled", "count"], (data) => {
  enableSwitch.checked = data.enabled !== false;
  statCount.textContent = data.count || 0;
});

// Save toggle state
enableSwitch.addEventListener("change", () => {
  chrome.storage.local.set({ enabled: enableSwitch.checked });
});

// Update stats live from background
chrome.storage.onChanged.addListener((changes, namespace) => {
  if (namespace === "local" && changes.count) {
    statCount.textContent = changes.count.newValue || 0;
  }
});
