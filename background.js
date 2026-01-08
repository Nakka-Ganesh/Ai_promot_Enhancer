console.log("🧠 Prompt Enhancer Background Running");

// ⚡ PUT YOUR GEMINI API KEY HERE
const API_KEY = "AIzaSyDn-Pb2hrKsBvLPfC0jcJP0JHxo34G6Kkw";   // <--- Replace this only!
const MODEL = "gemini-2.0-flash";       // fast + accurate

chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
  if (req.action === "enhance") {
    enhancePrompt(req.prompt).then(sendResponse);
    return true; // keep message channel alive
  }
});

// Enhances text using Gemini or fallback
async function enhancePrompt(prompt) {
  const { count } = await chrome.storage.local.get("count");

  try {
    const enhanced = await generate(prompt);
    saveCount(count);
    return { ok: true, enhanced };
  } catch (err) {
    console.warn("⚠ Gemini failed, fallback used:", err);
    const enhanced = fallbackRewrite(prompt);
    saveCount(count);
    return { ok: true, enhanced, fallback: true };
  }
}

// Track how many enhancements done
function saveCount(count) {
  chrome.storage.local.set({ count: (count || 0) + 1 });
}

// Simple template fallback (only if API fails)
function fallbackRewrite(prompt) {
  return `${prompt.trim()}

Rewrite clearly with:
• A defined goal
• Step-by-step guidance
• Needed context
• Expected format`;
}

// Gemini rewrite logic
async function generate(prompt) {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent?key=${API_KEY}`;

  const body = {
    system_instruction: {
      parts: [{
        text: `Rewrite user prompts into clear, structured and context-rich directives.
Rules:
1. Keep original meaning
2. Add clarity and missing context
3. Break tasks into steps if needed
4. Add format hints if useful
5. Do NOT explain what you're doing
6. ONLY return the rewritten prompt`
      }]
    },
    contents: [
      {
        role: "user",
        parts: [{ text: prompt }]
      }
    ],
    generationConfig: {
      temperature: 0.2,
      topP: 0.9,
      maxOutputTokens: 800
    }
  };

  const res = await fetch(url, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body)
  });

  const data = await res.json();

  if (!data.candidates?.length) {
    throw new Error("Empty response from Gemini");
  }

  return data.candidates[0].content.parts[0].text.trim();
}
