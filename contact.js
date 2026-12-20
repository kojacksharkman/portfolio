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
  let widget,
    token,
    pending = false,
    loading = false;

  function unavailable(message) {
    status.textContent = message;
    fallback.href = email;
    fallback.hidden = false;
  }
  async function verify() {
    if (loading || pending || widget != null || form.hidden) return;
    loading = true;
    status.textContent = "Preparing verification…";
    try {
      const response = await fetch(form.action, {
        signal: AbortSignal.timeout(8000),
      });
      const { sitekey } = await response.json();
      if (!response.ok || !sitekey) throw new Error();
      if (!window.turnstile)
        await new Promise((resolve, reject) => {
          const script = document.createElement("script");
          script.src =
            "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
          script.onload = resolve;
          script.onerror = reject;
          document.head.append(script);
        });
      status.textContent = "";
      if (!dialog.open) return;
      widget = window.turnstile.render("#verification", {
        sitekey,
        action: "portfolio_contact",
        theme: "dark",
        size: form.clientWidth < 300 ? "compact" : "flexible",
        callback(value) {
          token = value;
          send.disabled = false;
        },
        "expired-callback"() {
          token = null;
          send.disabled = true;
        },
        "error-callback"() {
          token = null;
          send.disabled = true;
          unavailable("Verification failed. Try again or email me directly.");
        },
      });
    } catch {
      unavailable("The inbox is offline. You can email me directly.");
    } finally {
      loading = false;
    }
  }
  fallback.onclick = () => {
    const data = new FormData(form);
    const body = [
      data.get("message"),
      data.get("name"),
      data.get("email"),
    ].join("\n");
    fallback.href =
      email + "?subject=Portfolio%20message&body=" + encodeURIComponent(body);
  };
  open.hidden = false;
  open.onclick = () => {
    JOURNEY.pausePage();
    dialog.showModal();
    dialog.scrollTop = 0;
    verify();
  };
  document.getElementById("message-close").onclick = () => dialog.close();
  dialog.onclose = () => {
    JOURNEY.resumePage();
    open.focus({ preventScroll: true });
    if (widget != null) window.turnstile.remove(widget);
    widget = token = null;
    send.disabled = true;
    if (!pending) {
      form.hidden = false;
      status.textContent = "";
      fallback.hidden = true;
    }
  };
  form.oninput = (event) => event.target.setCustomValidity("");
  form.onsubmit = async (event) => {
    event.preventDefault();
    if (pending || !token || form.elements.website.value) return;
    const body = { token };
    for (const field of fields) {
      body[field.name] = field.value.trim();
      if (!body[field.name])
        field.setCustomValidity("Please fill in this field.");
    }
    if (!form.reportValidity()) return;
    pending = send.disabled = true;
    fields.forEach((field) => (field.readOnly = true));
    status.textContent = "Sending…";
    fallback.hidden = true;
    try {
      const response = await fetch(form.action, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
        signal: AbortSignal.timeout(15000),
      });
      if (response.status === 429) {
        unavailable("Too many messages. Please wait 15 minutes.");
        return;
      }
      if (response.status !== 201 || (await response.json()).saved !== true)
        throw new Error();
      form.reset();
      form.hidden = true;
      status.textContent = "Message received. Thanks for getting in touch!";
      if (dialog.open) document.getElementById("message-close").focus();
    } catch {
      unavailable("Delivery couldn’t be confirmed. Your draft is still here.");
    } finally {
      pending = false;
      fields.forEach((field) => (field.readOnly = false));
      token = null;
      if (widget != null && !form.hidden) window.turnstile.reset(widget);
      else if (dialog.open) verify();
      if (dialog.open && !fallback.hidden)
        fallback.scrollIntoView({ block: "nearest" });
    }
  };
})();
