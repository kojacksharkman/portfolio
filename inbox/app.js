import { createClient } from "@supabase/supabase-js";
const find = (s) => document.querySelector(s);
const mail = find("#mail"),
  list = find("#list"),
  search = find("input"),
  status = find("#status"),
  login = find("#login"),
  logout = find("#logout");
let client,
  rows = [],
  filter = "inbox",
  active = false,
  timer;
const table = () => client.from("portfolio_messages");
function element(type, text) {
  const node = document.createElement(type);
  node.textContent = text;
  return node;
}
function clear() {
  active = false;
  clearTimeout(timer);
  rows = [];
  list.replaceChildren();
  search.value = "";
  mail.hidden = logout.hidden = true;
  login.hidden = false;
  status.textContent = "Sign in with the owner’s Google account.";
}
async function signOut() {
  clear();
  login.disabled = true;
  try {
    await client.auth.signOut({ scope: "local" });
  } finally {
    sessionStorage.removeItem("signal-session");
    location.replace("/inbox/");
  }
}
logout.onclick = signOut;
window.addEventListener("pagehide", clear);
window.addEventListener("pageshow", (e) => {
  if (e.persisted) location.reload();
});

function render() {
  if (!active) return;
  const q = search.value.trim().toLowerCase();
  const visible = rows.filter(
    (r) =>
      (filter === "archive" ? r.archived : !r.archived) &&
      (filter !== "unread" || !r.is_read) &&
      (filter !== "starred" || r.starred) &&
      [r.name, r.email, r.message].some((value) =>
        value.toLowerCase().includes(q),
      ),
  );
  status.textContent = visible.length
    ? visible.length + " message" + (visible.length === 1 ? "" : "s")
    : "No messages here.";
  list.replaceChildren(
    ...visible.map((row) => {
      const item = element("details", "");
      item.classList.toggle("unread", !row.is_read);
      const title = element("summary", "");
      const date = element(
        "time",
        new Date(row.created_at).toLocaleString(undefined, {
          dateStyle: "medium",
          timeStyle: "short",
        }),
      );
      title.append(
        element("strong", (row.starred ? "★ " : "") + row.name),
        date,
      );
      const sender = element("span", row.email);
      sender.className = "sender";
      const actions = element("div", "");
      actions.className = "actions";
      const reply = element("a", "Reply ↗");
      reply.href =
        "mailto:" + encodeURIComponent(row.email).replace("%40", "@");
      actions.append(reply);
      for (const [key, label] of [
        ["is_read", row.is_read ? "Mark unread" : "Mark read"],
        ["starred", row.starred ? "Unstar" : "Star"],
        ["archived", row.archived ? "Restore" : "Archive"],
        ["delete", "Delete"],
      ]) {
        const button = element("button", label);
        button.onclick = async () => {
          if (key === "delete" && !confirm("Permanently delete this message?"))
            return;
          actions.inert = true;
          const changes = { [key]: !row[key] };
          const request =
            key === "delete" ? table().delete() : table().update(changes);
          const { error } = await request
            .eq("id", row.id)
            .select("id")
            .single();
          if (!active) return;
          actions.inert = false;
          if (error) {
            status.textContent = "Change failed. Refresh and try again.";
            return;
          }
          if (key === "delete") rows = rows.filter((r) => r.id !== row.id);
          else Object.assign(row, changes);
          const index = [...list.children].indexOf(item);
          render();
          const next = list.children[index];
          if (
            next &&
            visible[index] === row &&
            key === "starred" &&
            filter !== "starred"
          )
            next.open = true;
          (next?.querySelector("summary") ?? search).focus({
            preventScroll: true,
          });
        };
        actions.append(button);
      }
      item.append(title, sender, element("p", row.message), actions);
      return item;
    }),
  );
}
async function refresh() {
  const button = find("#refresh");
  button.disabled = true;
  status.textContent = "Loading messages…";
  const messages = [];
  while (active) {
    const { data, error } = await table()
      .select("*")
      .order("created_at", { ascending: false })
      .order("id")
      .range(messages.length, messages.length + 99);
    if (!active) return;
    if (error) {
      clear();
      status.textContent = "Inbox unavailable. Please sign in again.";
      break;
    }
    messages.push(...data);
    if (data.length < 100) {
      rows = messages;
      render();
      break;
    }
  }
  button.disabled = false;
}
find("#refresh").onclick = refresh;
search.oninput = render;
for (const button of document.querySelectorAll("nav button")) {
  button.onclick = () => {
    find('[aria-pressed="true"]').setAttribute("aria-pressed", "false");
    button.setAttribute("aria-pressed", "true");
    filter = button.dataset.filter;
    render();
  };
}
async function start() {
  const response = await fetch("/api/messages", { cache: "no-store" });
  const { url, key } = await response.json();
  if (!response.ok || !key) throw new Error();
  client = createClient(url, key, {
    auth: {
      flowType: "pkce",
      storage: sessionStorage,
      storageKey: "signal-session",
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
  login.onclick = async () => {
    const { error } = await client.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: location.origin + "/inbox/",
        queryParams: { prompt: "select_account" },
      },
    });
    if (error) status.textContent = "Could not start Google sign-in.";
  };
  const params = new URLSearchParams(location.search);
  history.replaceState(null, "", location.pathname);
  const {
    data: { session },
    error,
  } = params.has("code")
    ? await client.auth.exchangeCodeForSession(params.get("code"))
    : await client.auth.getSession();
  if (!session || error) {
    clear();
    return;
  }
  const { data: allowed, error: denied } = await client.rpc("is_inbox_owner");
  if (denied || allowed !== true) {
    await client.auth.signOut({ scope: "local" });
    clear();
    status.textContent = "This account does not have inbox access.";
    return;
  }
  active = true;
  timer = setTimeout(
    signOut,
    Math.max(0, session.expires_at * 1000 - Date.now()),
  );
  mail.hidden = logout.hidden = false;
  await refresh();
}
start().catch(() => {
  clear();
  login.hidden = true;
  status.textContent =
    "Private inbox unavailable. Check the service configuration.";
});
