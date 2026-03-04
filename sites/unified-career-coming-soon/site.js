(() => {
  const yearEl = document.getElementById("year");
  if (yearEl) yearEl.textContent = String(new Date().getFullYear());

  const btn = document.getElementById("copy-email");
  const statusEl = document.getElementById("copy-status");

  async function copy(text) {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return;
    }

    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.select();
    document.execCommand("copy");
    document.body.removeChild(ta);
  }

  function setStatus(text) {
    if (!statusEl) return;
    statusEl.textContent = text;
    window.clearTimeout(setStatus._t);
    setStatus._t = window.setTimeout(() => {
      statusEl.textContent = "";
    }, 2200);
  }

  if (btn) {
    btn.addEventListener("click", async () => {
      const email = btn.getAttribute("data-email") || "";
      if (!email) return;
      try {
        await copy(email);
        setStatus(`Copied: ${email}`);
      } catch {
        setStatus("Copy failed. You can email early-access@unifiedcareer.local");
      }
    });
  }
})();
