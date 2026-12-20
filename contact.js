// Keep the email link available even if the browser can't open a modal.
(() => {
  const dialog = document.getElementById("message-dialog");
  if (!dialog.showModal) return;
  const open = document.getElementById("write-message");
  const form = document.getElementById("message-form");
  const send = form.querySelector('[type="submit"]');
  const status = document.getElementById("message-status");
  const fallback = document.getElementById("message-fallback");
  const email = document.querySelector(".contact-email").href;
  const fields = [...form.querySelectorAll("[required]")];

  open.hidden = false;
  open.addEventListener("click", () => {
    JOURNEY.pausePage();
    dialog.showModal();
    dialog.scrollTop = 0;
  });
  document.getElementById("message-close").onclick = () => dialog.close();
  dialog.addEventListener("close", () => {
    JOURNEY.resumePage();
    open.focus({ preventScroll: true });
    if (form.hidden) {
      form.hidden = false;
      status.textContent = "";
    }
  });

  function updateDraft() {
    const data = new FormData(form);
    const subject = encodeURIComponent(
      "Portfolio message from " + data.get("name"),
    );
    const body = encodeURIComponent(
      data.get("message") +
        "\n\n" +
        data.get("name") +
        "\n" +
        data.get("email"),
    );
    fallback.href = email + "?subject=" + subject + "&body=" + body;
  }

  form.addEventListener("input", (event) => {
    event.target.setCustomValidity("");
    if (!fallback.hidden) updateDraft();
  });
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (send.disabled || form.elements._honey.value) return;
    for (const field of fields) {
      field.value = field.value.trim();
      if (!field.value) field.setCustomValidity("Please fill in this field.");
    }
    if (!form.reportValidity()) return;
    const body = new FormData(form);
    send.disabled = true;
    fields.forEach((field) => (field.readOnly = true));
    status.textContent = "Sending…";
    fallback.hidden = true;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 15000);
    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: { Accept: "application/json" },
        body,
        signal: controller.signal,
      });
      const result = await response.json();
      if (
        !response.ok ||
        ![true, "true"].includes(result.success) ||
        /activat(?:e|ion)/i.test(result.message ?? "")
      )
        throw new Error("Submission not accepted");
      form.reset();
      fallback.removeAttribute("href");
      form.hidden = true;
      status.textContent = "Message sent. Thanks for getting in touch!";
      if (dialog.open) document.getElementById("message-close").focus();
    } catch {
      status.textContent =
        "We couldn’t confirm delivery. Your message is still here.";
      updateDraft();
      fallback.hidden = false;
      if (dialog.open) fallback.scrollIntoView({ block: "nearest" });
    } finally {
      clearTimeout(timer);
      fields.forEach((field) => (field.readOnly = false));
      send.disabled = false;
    }
  });
})();
