import { $, api, esc, roleLabel, state, t, toast } from "./core.js";

export async function adminView() {
  if (state.user.role !== "admin") { $("v").innerHTML = `<p class="err">${t("deny")}</p>`; return; }
  const tabs = [["users", "users"], ["exs", "exs"], ["send", "sendNotif"], ["log", "log"]].map(([k, label]) =>
    `<button class="${state.adminTab === k ? "on" : ""}" data-act="adminTab" data-tab="${k}">${t(label)}</button>`).join("");
  const body = state.adminTab === "exs" ? await adminExercises()
    : state.adminTab === "send" ? await adminSend()
    : state.adminTab === "log" ? await adminLog() : await adminUsers();
  $("v").innerHTML = `<div class="ad-tabs">${tabs}</div>${body}`;
}


async function adminUsers() {
  const users = await api("/admin/users");
  const e = state.editId ? users.find(x => x.id === state.editId) || {} : {};
  return `<section class="card tw"><table>
    <tr><th>ID</th><th>${t("name")}</th><th>${t("email")}</th><th>${t("role")}</th><th></th></tr>
    ${users.map(u => `<tr><td>${u.id}</td><td>${esc(u.name)}</td><td>${esc(u.email)}</td>
      <td>${roleLabel(u.role)}</td>
      <td class="nowrap"><button class="btn ghost sm" data-act="editUser" data-id="${u.id}">${t("edit")}</button>
        <button class="btn danger sm" data-act="delUser" data-id="${u.id}">${t("del")}</button></td></tr>`).join("")}
    </table></section>
    <section class="card"><h3>${state.editId ? t("edit") : t("add")}</h3>
      <div class="grid-form">
        <div><label>${t("name")}</label><input id="un" value="${esc(e.name || "")}"></div>
        <div><label>${t("email")}</label><input id="ue" type="email" value="${esc(e.email || "")}"></div>
        <div><label>${t("pw")}</label><input id="up" type="password" autocomplete="new-password"
          placeholder="${state.editId ? t("pwKeep") : t("pwMin")}"></div>
        <div><label>${t("role")}</label><select id="ur">${["athlete", "trainer", "admin"].map(r =>
          `<option value="${r}" ${e.role === r ? "selected" : ""}>${roleLabel(r)}</option>`).join("")}</select></div>
        <div class="row"><button class="btn" data-act="saveUser">${t("save")}</button>
          ${state.editId ? `<button class="btn ghost" data-act="cancelEdit">${t("cancel")}</button>` : ""}</div>
      </div></section>`;
}


export async function saveUser() {
  const body = { name: $("un").value.trim(), email: $("ue").value.trim(),
    role: $("ur").value, password: $("up").value || null };
  if (state.editId) await api("/admin/users/" + state.editId, { method: "PUT", body });
  else await api("/admin/users", { method: "POST", body });
  state.editId = null;
  toast(t("saved"));
  adminView();
}


export async function delUser(id) {
  if (!confirm(t("confirmDel"))) return;
  await api("/admin/users/" + id, { method: "DELETE" });
  adminView();
}


async function adminExercises() {
  const ex = await api("/exercises");
  const e = state.exEditId ? ex.find(x => x.id === state.exEditId) || {} : {};
  const n = e.name || {};
  return `<section class="card tw"><table>
    <tr><th>ID</th><th>EN</th><th>RU</th><th>KK</th><th>${t("category")}</th><th>${t("muscle")}</th><th>CV</th><th></th></tr>
    ${ex.map(x => `<tr><td>${x.id}</td><td>${esc(x.name.en)}</td><td>${esc(x.name.ru)}</td><td>${esc(x.name.kk)}</td>
      <td>${esc(x.category)}</td><td>${esc(x.muscle_group)}</td>
      <td>${x.code ? `<span class="tag p">${esc(x.code)}</span>` : "—"}</td>
      <td class="nowrap"><button class="btn ghost sm" data-act="editEx" data-id="${x.id}">${t("edit")}</button>
        <button class="btn danger sm" data-act="delEx" data-id="${x.id}">${t("del")}</button></td></tr>`).join("")}
    </table></section>
    <section class="card"><h3>${state.exEditId ? t("editEx") : t("addEx")}</h3>
      <div class="grid-form three">
        <div><label>${t("nameEn")}</label><input id="xen" value="${esc(n.en || "")}"></div>
        <div><label>${t("nameRu")}</label><input id="xru" value="${esc(n.ru || "")}"></div>
        <div><label>${t("nameKk")}</label><input id="xkk" value="${esc(n.kk || "")}"></div>
        <div><label>${t("category")}</label><input id="xcat" value="${esc(e.category || "")}"></div>
        <div><label>${t("muscle")}</label><input id="xmus" value="${esc(e.muscle_group || "")}"></div>
        <div><label>${t("cvCode")}</label><select id="xcode">
          <option value="">${t("none")}</option>
          ${["squat", "pushup", "plank", "lunge"].map(c => `<option value="${c}" ${e.code === c ? "selected" : ""}>${c}</option>`).join("")}
        </select></div>
      </div>
      <div class="row mt"><button class="btn" data-act="saveEx">${t("save")}</button>
        ${state.exEditId ? `<button class="btn ghost" data-act="cancelExEdit">${t("cancel")}</button>` : ""}</div></section>`;
}


export async function saveEx() {
  const body = {
    name_en: $("xen").value.trim(), name_ru: $("xru").value.trim(), name_kk: $("xkk").value.trim(),
    category: $("xcat").value.trim(), muscle_group: $("xmus").value.trim(), code: $("xcode").value || null,
  };
  if (state.exEditId) await api("/admin/exercises/" + state.exEditId, { method: "PUT", body });
  else await api("/admin/exercises", { method: "POST", body });
  state.exEditId = null;
  state.exercises = null;
  toast(t("saved"));
  adminView();
}


export async function delEx(id) {
  if (!confirm(t("confirmDel"))) return;
  await api("/admin/exercises/" + id, { method: "DELETE" });
  state.exercises = null;
  adminView();
}


async function adminLog() {
  const rows = await api("/admin/audit");
  return `<section class="card tw"><table>
    <tr><th>${t("date")}</th><th>${t("name")}</th><th>${t("action")}</th><th>${t("target")}</th></tr>
    ${rows.map(r => `<tr><td class="nowrap">${r.date}</td><td>${esc(r.actor)}</td>
      <td>${esc(r.action)}</td><td>${esc(r.target)}</td></tr>`).join("")}
    </table></section>`;
}


async function adminSend() {
  const users = await api("/admin/users");
  return `<section class="card"><div class="grid-form send">
    <div><label>${t("to")}</label><select id="nuid"><option value="">${t("all")}</option>${users.map(u =>
      `<option value="${u.id}">${esc(u.name)} (${roleLabel(u.role)})</option>`).join("")}</select></div>
    <div><label>${t("msg")}</label><input id="nmsg" maxlength="500"></div>
    <button class="btn" data-act="sendNotif">${t("send")}</button>
  </div></section>`;
}


export async function sendNotif() {
  const message = $("nmsg").value.trim();
  if (!message) return;
  const uid = $("nuid").value;
  const r = await api("/admin/notify", { method: "POST", body: { user_id: uid ? +uid : null, message } });
  toast(`${t("sent")}: ${r.sent}`);
  $("nmsg").value = "";
}


