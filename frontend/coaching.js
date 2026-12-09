import { $, api, esc, exName, initials, nav, state, statusLabel, t, toast } from "./core.js";

function chatShell(partner) {
  return `<section class="chat">
    <div class="chat-head"><div class="avatar sm">${esc(initials(partner.name))}</div>
      <div><b>${esc(partner.name)}</b><div class="muted small">${t("chat")}</div><button class="btn ghost sm end-btn" data-act="endCoaching" data-id="${partner.id}">${t("endCoaching")}</button></div></div>
    <div class="chat-list" id="chatList"><p class="muted">…</p></div>
    <div class="chat-input">
      <input id="chatIn" placeholder="${esc(t("typeMsg"))}" maxlength="1000" autocomplete="off" data-enter="sendMsg">
      <button class="btn" data-act="sendMsg">${t("send")}</button>
    </div></section>`;
}


async function loadChat(partnerId) {
  if (!$("chatList")) return;
  const list = await api(`/messages?with=${partnerId}`);
  const el = $("chatList");
  if (!el) return;
  const atBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 60;
  el.innerHTML = list.length
    ? list.map(m => `<div class="bubble ${m.mine ? "me" : ""}"><p>${esc(m.body)}</p><span>${m.time}</span></div>`).join("")
    : `<p class="muted center">${t("noMsgs")}</p>`;
  if (atBottom || list.length <= 1) el.scrollTop = el.scrollHeight;
  if (list.some(m => !m.mine)) {
    api("/messages/read", { method: "POST", body: { with_id: partnerId } }).then(nav.refreshBadge).catch(() => {});
  }
}


function startChatPoll() {
  stopChatPoll();
  state.chatTimer = setInterval(() => {
    if (document.hidden) return;
    if (state.chatWith && $("chatList")) loadChat(state.chatWith).catch(() => {});
  }, 5000);
}


export function stopChatPoll() {
  if (state.chatTimer) clearInterval(state.chatTimer);
  state.chatTimer = null;
}


export async function sendMsg() {
  const input = $("chatIn");
  const body = input?.value.trim();
  if (!body || !state.chatWith) return;
  input.value = "";
  try {
    await api("/messages", { method: "POST", body: { to_id: state.chatWith, body } });
    await loadChat(state.chatWith);
  } catch (e) { toast(e.message, "err"); input.value = body; }
}


function reqRow(r, who, actionable) {
  const what = r.kind === "join" ? t("joinReq") : `${t("planReq")} · ${esc(exName(r.exercise))}`;
  const name = who === "trainer" ? r.athlete.name : r.trainer.name;
  return `<div class="req">
    <div class="req-body"><b>${esc(name)}</b><span class="muted small"> · ${what} · ${r.date}</span>
      ${r.message ? `<p class="muted small">“${esc(r.message)}”</p>` : ""}</div>
    ${actionable
      ? `<div class="row"><button class="btn sm" data-act="respond" data-id="${r.id}" data-accept="1">${t("accept")}</button>
         <button class="btn ghost sm" data-act="respond" data-id="${r.id}" data-accept="0">${t("decline")}</button></div>`
      : `<span class="status ${r.status}">${statusLabel(r.status)}</span>
        ${r.status === "pending" && who === "athlete"
          ? `<button class="btn ghost sm" data-act="cancelRequest" data-id="${r.id}">${t("cancelReq")}</button>` : ""}`}
  </div>`;
}


export async function coachView() {
  const [coaches, trainers, reqs] = await Promise.all([api("/coach"), api("/trainers"), api("/requests")]);
  if (!coaches.find(c => c.id === state.chatWith)) state.chatWith = coaches[0]?.id ?? null;
  const open = state.reqOpen;
  const trainerRows = trainers.map(tr => {
    const action = tr.status === "accepted" ? `<span class="status accepted">${t("accepted")}</span>`
      : tr.status === "pending" ? `<span class="status pending">${t("pending")}</span>`
      : `<button class="btn sm" data-act="openReq" data-id="${tr.id}">${tr.status === "declined" ? t("requestAgain") : t("send_req")}</button>`;
    const form = open === tr.id ? `<div class="req-form">
        <input id="reqMsg" maxlength="500" placeholder="${esc(t("reqMsgPh"))}">
        <div class="row"><button class="btn sm" data-act="sendReq" data-id="${tr.id}">${t("send")}</button>
        <button class="btn ghost sm" data-act="closeReq">${t("cancel")}</button></div></div>` : "";
    return `<div class="trainer-row"><div class="avatar">${esc(initials(tr.name))}</div>
      <div class="grow"><b>${esc(tr.name)}</b><div class="muted small">${t("trainer")}</div></div>${action}${form}</div>`;
  }).join("");

  const chatBlock = coaches.length
    ? `<div class="chips">${coaches.map(c => `<button class="chip ${c.id === state.chatWith ? "on" : ""}" data-act="chatWith" data-id="${c.id}">${esc(c.name)}</button>`).join("")}</div>
       ${chatShell(coaches.find(c => c.id === state.chatWith))}`
    : `<p class="muted">${t("noChats")}</p>`;

  $("v").innerHTML = `
    <h1>${t("myCoach")}</h1>
    <section class="card">${chatBlock}</section>
    <h2 class="mt">${t("trainers")}</h2>
    <section class="card">${trainerRows || `<p class="muted">${t("nores")}</p>`}</section>
    <h2 class="mt">${t("myRequests")}</h2>
    <section class="card">${reqs.map(r => reqRow(r, "athlete", false)).join("") || `<p class="muted">${t("noRequests")}</p>`}</section>`;

  if (state.chatWith) { loadChat(state.chatWith).catch(() => {}); startChatPoll(); }
}


export async function athletesView() {
  const [reqs, athletes] = await Promise.all([api("/requests"), api("/athletes")]);
  const pending = reqs.filter(r => r.status === "pending");
  $("v").innerHTML = `
    <h1>${t("athletes")}</h1>
    <h2>${t("incoming")} <span class="count">${pending.length}</span></h2>
    <section class="card">${pending.map(r => reqRow(r, "trainer", true)).join("") || `<p class="muted">${t("noRequests")}</p>`}</section>
    <h2 class="mt">${t("myAthletes")}</h2>
    <section class="card">${athletes.map(a => `<div class="trainer-row">
      <div class="avatar">${esc(initials(a.name))}</div>
      <div class="grow"><b>${esc(a.name)}</b></div>
      <button class="btn ghost sm" data-act="chatWith" data-id="${a.id}">${t("chat")}</button>
      <button class="btn sm" data-act="planFor" data-id="${a.id}">${t("toPlan")}</button>
      <button class="btn danger sm" data-act="endCoaching" data-id="${a.id}">${t("endCoaching")}</button></div>`).join("") || `<p class="muted">${t("noAthletes")}</p>`}
    </section>`;
}


export async function messagesView() {
  const athletes = await api("/athletes");
  if (!athletes.find(a => a.id === state.chatWith)) state.chatWith = athletes[0]?.id ?? null;
  const current = athletes.find(a => a.id === state.chatWith);
  $("v").innerHTML = `
    <h1>${t("messages")}</h1>
    <div class="msg-layout">
      <aside class="card contacts">${athletes.map(a => `<button class="contact ${a.id === state.chatWith ? "on" : ""}"
        data-act="chatWith" data-id="${a.id}"><span class="avatar sm">${esc(initials(a.name))}</span>${esc(a.name)}</button>`).join("")
        || `<p class="muted">${t("noAthletes")}</p>`}</aside>
      <div>${current ? chatShell(current) : `<p class="muted">${t("noChats")}</p>`}</div>
    </div>`;
  if (current) { loadChat(current.id).catch(() => {}); startChatPoll(); }
}

