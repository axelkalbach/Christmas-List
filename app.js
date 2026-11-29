import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.2/firebase-app.js";
import {
  getAuth,
  connectAuthEmulator,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  updatePassword,
  signOut,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-auth.js";
import {
  getFirestore,
  connectFirestoreEmulator,
  collection,
  doc,
  query,
  where,
  getDoc,
  getDocs,
  onSnapshot,
  addDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  writeBatch,
  serverTimestamp,
} from "https://www.gstatic.com/firebasejs/10.12.2/firebase-firestore.js";
import { firebaseConfig } from "./firebase-config.js";
import { FAMILY, EMAIL_DOMAIN, SEED } from "./family.js";

const $app = document.getElementById("app");
const byId = Object.fromEntries(FAMILY.map((p) => [p.id, p]));
const STATUS = { planning: "Planning to get", bought: "Bought", wrapped: "Wrapped" };

// ---------- State ----------
const state = {
  me: null, // family id of signed-in person
  items: {}, // id -> item
  claims: {}, // id -> claim (never includes claims for me; the server refuses)
  claimsByRecipient: {}, // recipient -> {id -> claim}
  tab: null,
  editing: null, // item id being edited
  login: { who: null, mode: "signin", error: "", busy: false },
  unsubs: [],
  error: "",
};

// ---------- Firebase ----------
if (firebaseConfig.apiKey.startsWith("PASTE")) {
  $app.innerHTML = `<div class="notice"><h2>Almost there 🎄</h2>
    <p>Paste your Firebase config into <code>firebase-config.js</code> (see README).</p></div>`;
  throw new Error("Firebase not configured");
}

const fb = initializeApp(firebaseConfig);
const auth = getAuth(fb);
const db = getFirestore(fb);
if (new URLSearchParams(location.search).has("emulator")) {
  connectAuthEmulator(auth, "http://127.0.0.1:9099", { disableWarnings: true });
  connectFirestoreEmulator(db, "127.0.0.1", 8080);
}

const emailFor = (id) => `${id}@${EMAIL_DOMAIN}`;
const idFromUser = (u) => (u?.email || "").split("@")[0];

onAuthStateChanged(auth, (user) => {
  state.unsubs.forEach((u) => u());
  state.unsubs = [];
  state.items = {};
  state.claims = {};
  state.claimsByRecipient = {};
  const id = idFromUser(user);
  if (!user || !byId[id]) {
    state.me = null;
    render();
    return;
  }
  state.me = id;
  state.tab = state.tab && byId[state.tab] ? state.tab : id;
  subscribe();
  render();
  seedMissingLists();
});

function subscribe() {
  const onErr = (e) => {
    console.error(e);
    state.error = "Couldn't load data: " + e.message;
    render();
  };
  state.unsubs.push(
    onSnapshot(
      collection(db, "items"),
      (snap) => {
        state.items = {};
        snap.forEach((d) => (state.items[d.id] = { id: d.id, ...d.data() }));
        render();
      },
      onErr,
    ),
  );
  // One query per *other* person. Querying our own would be refused by the rules.
  for (const p of FAMILY) {
    if (p.id === state.me) continue;
    state.unsubs.push(
      onSnapshot(
        query(collection(db, "claims"), where("recipient", "==", p.id)),
        (snap) => {
          const m = {};
          snap.forEach((d) => (m[d.id] = { id: d.id, ...d.data() }));
          state.claimsByRecipient[p.id] = m;
          state.claims = Object.assign({}, ...Object.values(state.claimsByRecipient));
          render();
        },
        onErr,
      ),
    );
  }
}

// ---------- Helpers ----------
const esc = (s) =>
  String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]);

const safeUrl = (u) => (/^https?:\/\//i.test(u || "") ? u : null);

function linksHtml(links) {
  const ok = (links || []).filter((l) => safeUrl(l.url));
  if (!ok.length) return "";
  return `<div class="links">${ok
    .map((l) => {
      let label = l.label;
      if (!label) {
        try {
          label = new URL(l.url).hostname.replace(/^www\./, "");
        } catch {
          label = "link";
        }
      }
      return `<a href="${esc(l.url)}" target="_blank" rel="noopener noreferrer">${esc(label)} ↗</a>`;
    })
    .join("")}</div>`;
}

// Links textarea: one per line, either "url" or "label | url".
function parseLinks(text) {
  return text
    .split("\n")
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const i = line.lastIndexOf("|");
      return i > -1 ? { label: line.slice(0, i).trim(), url: line.slice(i + 1).trim() } : { label: "", url: line };
    })
    .filter((l) => safeUrl(l.url));
}
const linksToText = (links) => (links || []).map((l) => (l.label ? `${l.label} | ${l.url}` : l.url)).join("\n");

const ts = (x) => x?.createdAt?.toMillis?.() ?? x?.updatedAt?.toMillis?.() ?? Number.MAX_SAFE_INTEGER;
const itemsFor = (id) => Object.values(state.items).filter((i) => i.owner === id).sort((a, b) => ts(a) - ts(b));
const parsePrice = (p) => {
  const n = parseFloat(String(p || "").replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

function friendlyAuthError(e, who) {
  const name = byId[who]?.name || "That person";
  switch (e.code) {
    case "auth/invalid-credential":
    case "auth/wrong-password":
    case "auth/user-not-found":
      return `Wrong password. (If ${name} hasn't set a password yet, use "First time here?")`;
    case "auth/email-already-in-use":
      return `${name} already set a password. Use "Sign in" instead.`;
    case "auth/weak-password":
      return "Password must be at least 6 characters.";
    case "auth/too-many-requests":
      return "Too many tries. Wait a few minutes and try again.";
    case "auth/operation-not-allowed":
    case "auth/admin-restricted-operation":
      return "New sign-ups are turned off. Ask Axel to turn them back on in Firebase.";
    case "auth/requires-recent-login":
      return "For security, sign out and back in, then change your password.";
    default:
      return e.message || String(e);
  }
}

// ---------- Rendering ----------
// Re-rendering replaces the DOM, so keep whatever the user was typing.
function render() {
  const saved = {};
  const active = document.activeElement;
  $app.querySelectorAll("input[id], textarea[id], select[id]").forEach((el) => (saved[el.id] = el.value));
  const focusId = active?.id;
  const sel = focusId && "selectionStart" in active ? [active.selectionStart, active.selectionEnd] : null;

  $app.innerHTML = state.me ? mainHtml() : loginHtml();

  for (const [id, v] of Object.entries(saved)) {
    const el = document.getElementById(id);
    if (el && el.type !== "password" && !el.dataset.fresh) el.value = v;
  }
  if (focusId) {
    const el = document.getElementById(focusId);
    if (el) {
      el.focus();
      if (sel && el.setSelectionRange) {
        try {
          el.setSelectionRange(...sel);
        } catch {}
      }
    }
  }
}

function loginHtml() {
  const L = state.login;
  const first = L.mode === "create";
  return `<div class="login">
    <h1>🎄 Kalbach Wish List</h1>
    <p class="sub">Who are you?</p>
    <div class="who">
      ${FAMILY.map(
        (p) => `<button data-action="pick" data-who="${p.id}" class="${L.who === p.id ? "selected" : ""}">${p.emoji} ${esc(p.name)}</button>`,
      ).join("")}
    </div>
    ${
      L.who
        ? `<form data-form="login">
        <label for="pw">${first ? "Pick a password" : "Password"}</label>
        <input id="pw" type="password" autocomplete="${first ? "new-password" : "current-password"}" required minlength="6" autofocus>
        ${
          first
            ? `<label for="pw2">Type it again</label>
               <input id="pw2" type="password" autocomplete="new-password" required minlength="6">
               <p class="hint">At least 6 characters. You'll use this every time you sign in.</p>`
            : ""
        }
        <button type="submit" class="primary" ${L.busy ? "disabled" : ""}>${
          first ? `Set ${esc(byId[L.who].name)}'s password` : `Sign in as ${esc(byId[L.who].name)}`
        }</button>
        ${L.error ? `<div class="error">${esc(L.error)}</div>` : ""}
      </form>
      <div class="switch">${
        first
          ? `Already set a password? <button class="link" data-action="mode" data-mode="signin">Sign in</button>`
          : `First time here? <button class="link" data-action="mode" data-mode="create">Set your password</button>`
      }</div>`
        : ""
    }
  </div>`;
}

function mainHtml() {
  const me = byId[state.me];
  const tabs = [state.me, ...FAMILY.map((p) => p.id).filter((id) => id !== state.me), "shopping"];
  const mineCount = Object.values(state.claims).filter((c) => c.claimedBy === state.me).length;
  return `
  <header><div class="inner">
    <h1>🎄 Kalbach Wish List</h1>
    <div class="me">${me.emoji} ${esc(me.name)}
      <button class="link" data-action="chpw">Change password</button>
      <button class="link" data-action="signout">Sign out</button>
    </div>
  </div></header>
  <nav class="tabs">
    ${tabs
      .map((t) => {
        const label =
          t === "shopping" ? `🛍️ My shopping${mineCount ? ` (${mineCount})` : ""}` : t === state.me ? "📝 My list" : `${byId[t].emoji} ${esc(byId[t].name)}`;
        return `<button data-action="tab" data-tab="${t}" class="${state.tab === t ? "active" : ""}">${label}</button>`;
      })
      .join("")}
  </nav>
  <main>
    ${state.error ? `<div class="error">${esc(state.error)}</div>` : ""}
    ${state.tab === "shopping" ? shoppingHtml() : state.tab === state.me ? myListHtml() : personHtml(state.tab)}
  </main>`;
}

function itemFields(prefix, it = {}) {
  return `
    <label for="${prefix}-title">What is it?</label>
    <input id="${prefix}-title" value="${esc(it.title)}" ${it.id ? 'data-fresh="1"' : ""} maxlength="300">
    <label for="${prefix}-details">Details (size, color, where to buy…)</label>
    <textarea id="${prefix}-details" ${it.id ? 'data-fresh="1"' : ""}>${esc(it.details)}</textarea>
    <label for="${prefix}-links">Links (one per line, optionally "label | url")</label>
    <textarea id="${prefix}-links" ${it.id ? 'data-fresh="1"' : ""}>${esc(linksToText(it.links))}</textarea>`;
}

function myListHtml() {
  const items = itemsFor(state.me);
  return `
    <div class="banner">🤫 This is your list. Everyone else can see it, but you can't see what anyone is getting you.</div>
    <h2>My wish list <span class="count">${items.length} items</span></h2>
    ${items.length ? "" : `<p class="empty">Nothing yet. Add something below!</p>`}
    ${items
      .map((it) =>
        state.editing === it.id
          ? `<div class="add"><form data-form="edit" data-id="${it.id}">${itemFields("edit", it)}
              <div class="actions"><button type="submit" class="green">Save</button>
              <button type="button" data-action="cancel-edit">Cancel</button></div></form></div>`
          : `<div class="card">
              <div class="title">${esc(it.title)}</div>
              ${it.details ? `<div class="details">${esc(it.details)}</div>` : ""}
              ${linksHtml(it.links)}
              <div class="row">
                <button class="small" data-action="edit" data-id="${it.id}">Edit</button>
                <button class="small" data-action="delete-item" data-id="${it.id}">Remove</button>
              </div>
            </div>`,
      )
      .join("")}
    <div class="add"><form data-form="add-item">
      <strong>Add to my list</strong>
      ${itemFields("new")}
      <div class="actions"><button type="submit" class="primary">Add</button></div>
    </form></div>`;
}

function claimControls(c) {
  if (c.claimedBy !== state.me) {
    return `<span class="tag ${c.status}">${STATUS[c.status]} by ${esc(byId[c.claimedBy]?.name)}</span>${
      c.note ? ` <span class="details">“${esc(c.note)}”</span>` : ""
    }`;
  }
  return `<span class="tag ${c.status}">You: ${STATUS[c.status]}</span>
    <select data-action="status" data-id="${c.id}" aria-label="Status">
      ${Object.entries(STATUS)
        .map(([k, v]) => `<option value="${k}" ${c.status === k ? "selected" : ""}>${v}</option>`)
        .join("")}
    </select>
    <input id="price-${c.id}" data-action="price" data-id="${c.id}" placeholder="$ price" value="${esc(c.price)}" data-fresh="1">
    <input id="note-${c.id}" data-action="note" data-id="${c.id}" placeholder="note (only others see it)" value="${esc(c.note)}" data-fresh="1">
    <button class="small" data-action="unclaim" data-id="${c.id}">Release</button>`;
}

function personHtml(pid) {
  const p = byId[pid];
  const items = itemsFor(pid);
  const ideas = Object.values(state.claims)
    .filter((c) => c.kind === "idea" && c.recipient === pid)
    .sort((a, b) => ts(a) - ts(b));
  const orphans = Object.values(state.claims).filter((c) => c.kind === "item" && c.recipient === pid && !state.items[c.itemId]);
  return `
    <div class="banner">🔒 ${esc(p.name)} can't see anything on this page except their own list items.</div>
    <h2>${p.emoji} ${esc(p.name)}'s list <span class="count">${items.length} items</span></h2>
    ${items.length ? "" : `<p class="empty">${esc(p.name)} hasn't added anything yet.</p>`}
    ${items
      .map((it) => {
        const c = state.claims[it.id];
        const cls = c ? (c.claimedBy === state.me ? "claimed-mine" : "claimed-other") : "";
        return `<div class="card ${cls}">
          <div class="title">${esc(it.title)}</div>
          ${it.details ? `<div class="details">${esc(it.details)}</div>` : ""}
          ${linksHtml(it.links)}
          <div class="row">${
            c
              ? claimControls(c)
              : `<button class="small" data-action="claim" data-id="${it.id}" data-status="planning">🙋 I'll get this</button>
                 <button class="small green" data-action="claim" data-id="${it.id}" data-status="bought">✅ Already bought it</button>`
          }</div>
        </div>`;
      })
      .join("")}
    ${
      orphans.length
        ? `<h2>Claimed items ${esc(p.name)} has since removed</h2>${orphans
            .map(
              (c) => `<div class="card ${c.claimedBy === state.me ? "claimed-mine" : "claimed-other"}">
                <div class="title">${esc(c.title)}</div><div class="row">${claimControls(c)}</div></div>`,
            )
            .join("")}`
        : ""
    }
    <h2>🎁 Other gift ideas for ${esc(p.name)} <span class="count">not on their list</span></h2>
    ${ideas.length ? "" : `<p class="empty">None yet.</p>`}
    ${ideas
      .map(
        (c) => `<div class="card ${c.claimedBy === state.me ? "claimed-mine" : "claimed-other"}">
          <div class="title">${esc(c.title)}</div>
          <div class="row">${claimControls(c)}</div></div>`,
      )
      .join("")}
    <div class="add"><form data-form="add-idea" data-recipient="${pid}">
      <label for="idea-${pid}">Getting ${esc(p.name)} something else? Add it so nobody doubles up.</label>
      <input id="idea-${pid}" placeholder="e.g. Eagles beanie" maxlength="300">
      <div class="actions"><button type="submit" class="primary">Add gift</button></div>
    </form></div>`;
}

function shoppingHtml() {
  const mine = Object.values(state.claims).filter((c) => c.claimedBy === state.me);
  const others = FAMILY.filter((p) => p.id !== state.me);
  const total = mine.reduce((s, c) => s + parsePrice(c.price), 0);
  const left = mine.filter((c) => c.status === "planning").length;
  return `
    <div class="banner">Everything you've said you're getting. ${left ? `<strong>${left}</strong> still to buy.` : mine.length ? "All bought! 🎉" : ""}</div>
    ${others
      .map((p) => {
        const list = mine.filter((c) => c.recipient === p.id).sort((a, b) => ts(a) - ts(b));
        return `<h2>${p.emoji} For ${esc(p.name)} <span class="count">${list.length}</span></h2>
        ${list.length ? "" : `<p class="empty">Nothing yet. <button class="link" data-action="tab" data-tab="${p.id}">See ${esc(p.name)}'s list</button></p>`}
        ${list
          .map((c) => {
            const title = c.kind === "item" && state.items[c.itemId] ? state.items[c.itemId].title : c.title;
            return `<div class="card claimed-mine"><div class="title">${esc(title)}</div><div class="row">${claimControls(c)}</div></div>`;
          })
          .join("")}`;
      })
      .join("")}
    ${total ? `<p class="total">Total so far: $${total.toFixed(2)}</p>` : ""}`;
}

// ---------- Actions ----------
async function run(fn) {
  try {
    state.error = "";
    await fn();
  } catch (e) {
    console.error(e);
    state.error = e.code === "permission-denied" ? "Not allowed. Someone may have just claimed that." : e.message || String(e);
    render();
  }
}

// Fill in everyone's starting list (from family.js) the first time anyone signs
// in. A meta/seeded-<id> marker makes this happen only once per person, so
// lists aren't refilled if someone later removes everything.
async function seedMissingLists() {
  for (const p of FAMILY) {
    try {
      const marker = doc(db, "meta", `seeded-${p.id}`);
      if ((await getDoc(marker)).exists()) continue;
      const existing = await getDocs(query(collection(db, "items"), where("owner", "==", p.id)));
      const batch = writeBatch(db);
      // If the marker already exists (someone else got here first), the rules
      // reject this whole batch, so nothing is added twice.
      batch.set(marker, { seededAt: serverTimestamp() });
      if (existing.empty) {
        (SEED[p.id] || []).forEach((it, i) => {
          batch.set(doc(collection(db, "items")), {
            owner: p.id,
            title: it.title,
            details: it.details || "",
            links: it.links || [],
            // Keep the original order: serverTimestamp would give them all the same time.
            createdAt: new Date(Date.now() + i),
          });
        });
      }
      await batch.commit();
    } catch (e) {
      console.warn(`Skipped filling in ${p.id}'s list:`, e.message);
    }
  }
}

$app.addEventListener("click", (e) => {
  const b = e.target.closest("[data-action]");
  if (!b || b.tagName === "SELECT" || b.tagName === "INPUT") return;
  const { action, id } = b.dataset;
  switch (action) {
    case "pick":
      state.login = { ...state.login, who: b.dataset.who, error: "" };
      render();
      document.getElementById("pw")?.focus();
      break;
    case "mode":
      state.login = { ...state.login, mode: b.dataset.mode, error: "" };
      render();
      break;
    case "signout":
      signOut(auth);
      state.tab = null;
      state.login = { who: null, mode: "signin", error: "", busy: false };
      break;
    case "chpw": {
      const pw = prompt("New password (at least 6 characters):");
      if (!pw) return;
      if (pw.length < 6) return alert("Password must be at least 6 characters.");
      updatePassword(auth.currentUser, pw).then(
        () => alert("Password changed."),
        (err) => alert(friendlyAuthError(err, state.me)),
      );
      break;
    }
    case "tab":
      state.tab = b.dataset.tab;
      state.editing = null;
      render();
      window.scrollTo(0, 0);
      break;
    case "edit":
      state.editing = id;
      render();
      break;
    case "cancel-edit":
      state.editing = null;
      render();
      break;
    case "delete-item":
      if (confirm(`Remove "${state.items[id]?.title}" from your list?`)) run(() => deleteDoc(doc(db, "items", id)));
      break;
    case "claim": {
      const it = state.items[id];
      run(() =>
        setDoc(doc(db, "claims", id), {
          kind: "item",
          itemId: id,
          recipient: it.owner,
          claimedBy: state.me,
          status: b.dataset.status,
          title: it.title,
          note: "",
          price: "",
          updatedAt: serverTimestamp(),
        }),
      );
      break;
    }
    case "unclaim": {
      const c = state.claims[id];
      const msg = c.kind === "idea" ? `Remove "${c.title}"?` : `Release "${c.title}" so someone else can get it?`;
      if (confirm(msg)) run(() => deleteDoc(doc(db, "claims", id)));
      break;
    }
  }
});

$app.addEventListener("change", (e) => {
  const el = e.target;
  const { action, id } = el.dataset;
  if (!id || !["status", "price", "note"].includes(action)) return;
  run(() => updateDoc(doc(db, "claims", id), { [action]: el.value.trim(), updatedAt: serverTimestamp() }));
});

$app.addEventListener("submit", async (e) => {
  e.preventDefault();
  const f = e.target;
  const val = (id) => (document.getElementById(id)?.value || "").trim();

  if (f.dataset.form === "login") {
    const L = state.login;
    const pw = document.getElementById("pw").value;
    if (L.mode === "create" && pw !== document.getElementById("pw2").value) {
      state.login.error = "Passwords don't match.";
      return render();
    }
    state.login.busy = true;
    state.login.error = "";
    render();
    try {
      if (L.mode === "create") {
        await createUserWithEmailAndPassword(auth, emailFor(L.who), pw);
      } else {
        await signInWithEmailAndPassword(auth, emailFor(L.who), pw);
      }
      state.login = { who: null, mode: "signin", error: "", busy: false };
    } catch (err) {
      console.error(err);
      state.login.busy = false;
      state.login.error = friendlyAuthError(err, L.who);
      render();
    }
    return;
  }

  if (f.dataset.form === "add-item" || f.dataset.form === "edit") {
    const p = f.dataset.form === "edit" ? "edit" : "new";
    const title = val(`${p}-title`);
    if (!title) return;
    const data = { owner: state.me, title, details: val(`${p}-details`), links: parseLinks(val(`${p}-links`)) };
    if (p === "edit") {
      const old = state.items[f.dataset.id];
      state.editing = null;
      await run(() => setDoc(doc(db, "items", f.dataset.id), { ...data, createdAt: old.createdAt ?? serverTimestamp() }));
    } else {
      await run(() => addDoc(collection(db, "items"), { ...data, createdAt: serverTimestamp() }));
      ["new-title", "new-details", "new-links"].forEach((id) => (document.getElementById(id).value = ""));
    }
    render();
    return;
  }

  if (f.dataset.form === "add-idea") {
    const recipient = f.dataset.recipient;
    const input = document.getElementById(`idea-${recipient}`);
    const title = input.value.trim();
    if (!title) return;
    input.value = "";
    await run(() =>
      addDoc(collection(db, "claims"), {
        kind: "idea",
        recipient,
        claimedBy: state.me,
        status: "planning",
        title,
        note: "",
        price: "",
        updatedAt: serverTimestamp(),
      }),
    );
  }
});
