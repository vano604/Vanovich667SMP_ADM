import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { collection, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { auth, db } from "./firebase.js";

const list = document.querySelector("#ticket-list");
const count = document.querySelector("#total-count");
const logoutButton = document.querySelector("#logout-button");
let records = [];
let activeFilter = "all";
let unsubscribe = null;

function escapeHtml(value) {
  return String(value ?? "").replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
}
function formatDate(value) {
  if (!value || typeof value.toDate !== "function") return "Дата не указана";
  return new Intl.DateTimeFormat("ru-RU", {dateStyle:"medium",timeStyle:"short"}).format(value.toDate());
}
function field(label, value) {
  if (value === undefined || value === null || value === "") return "";
  return `<div class="detail-item"><span class="detail-label">${escapeHtml(label)}</span><div class="detail-value">${escapeHtml(value)}</div></div>`;
}
function render() {
  const visible = records.filter(item => activeFilter === "all" || (activeFilter === "closed" ? item.status === "reviewed" : item.status !== "reviewed"));
  count.textContent = `Всего: ${records.length}`;
  if (!visible.length) {
    list.innerHTML = '<div class="state-box"><strong>Анкет пока нет</strong>Новые заявки появятся здесь автоматически.</div>';
    return;
  }
  list.innerHTML = visible.map((item,index) => {
    const reviewed = item.status === "reviewed";
    const statusText = reviewed ? "Рассмотрена" : "Новая";
    const statusClass = reviewed ? "status-closed" : "status-new";
    const details = field("Имя",item.name)+field("Ник Minecraft",item.nickname)+field("Платформа",item.platform)+field("Контакт",item.contact)+field("Опыт",item.experience)+field("Почему хочет в команду",item.reason)+field("Доступность",item.availability)+field("Согласие с правилами",item.rulesAccepted ? "Да" : "Нет");
    const action = reviewed
      ? '<button class="secondary-button reopen-button" data-action="reopen" type="button">Вернуть в новые</button>'
      : '<button class="secondary-button close-button" data-action="review" type="button">Отметить рассмотренной</button>';
    return `<article class="ticket ${reviewed ? "closed" : ""}" data-id="${escapeHtml(item.id)}" style="animation-delay:${Math.min(index*35,210)}ms">
      <div class="ticket-summary"><div><h2 class="ticket-title">${escapeHtml(item.nickname || "Анкета кандидата")}</h2><div class="ticket-meta"><span>${escapeHtml(item.name || "Имя не указано")}</span><span>${escapeHtml(formatDate(item.createdAt))}</span></div></div><span class="status ${statusClass}">${statusText}</span><button class="secondary-button" type="button" data-action="toggle">Открыть</button></div>
      <div class="ticket-details" hidden><div class="detail-grid">${details}</div><div class="ticket-actions">${action}</div></div>
    </article>`;
  }).join("");
}
function showError() {
  list.innerHTML = '<div class="state-box error"><strong>Не удалось загрузить анкеты</strong>Проверьте подключение и правила доступа Firestore.</div>';
}
async function verifyAccess(user) {
  const token = await user.getIdTokenResult();
  if (token.claims.admin === true || token.claims.moderator === true) return true;
  const moderatorDoc = await getDoc(doc(db,"moderators",user.uid));
  return moderatorDoc.exists() && moderatorDoc.data().active === true;
}
onAuthStateChanged(auth, async user => {
  if (!user) { window.location.replace("../index.html"); return; }
  try {
    if (!(await verifyAccess(user))) { await signOut(auth); window.location.replace("../index.html"); return; }
    const q = query(collection(db,"moderationApplications"),orderBy("createdAt","desc"));
    unsubscribe = onSnapshot(q,snapshot => {
      records = snapshot.docs.map(entry => ({id:entry.id,...entry.data()}));
      render();
    },error => { console.error("Applications listener error:",error); showError(); });
  } catch (error) {
    console.error("Moderator access check failed:",error);
    showError();
  }
});
document.querySelectorAll("[data-filter]").forEach(button => button.addEventListener("click",() => {
  activeFilter = button.dataset.filter;
  document.querySelectorAll("[data-filter]").forEach(tab => tab.classList.toggle("active",tab===button));
  render();
}));
list.addEventListener("click",async event => {
  const button = event.target.closest("button[data-action]");
  if (!button) return;
  const card = button.closest(".ticket");
  if (button.dataset.action === "toggle") {
    const details = card.querySelector(".ticket-details");
    details.hidden = !details.hidden;
    button.textContent = details.hidden ? "Открыть" : "Свернуть";
    return;
  }
  button.disabled = true;
  try {
    await updateDoc(doc(db,"moderationApplications",card.dataset.id),{
      status:button.dataset.action === "review" ? "reviewed" : "new",
      updatedAt:serverTimestamp()
    });
  } catch (error) {
    console.error("Application status update failed:",error);
    alert("Не удалось изменить статус. Проверьте права доступа Firestore.");
    button.disabled = false;
  }
});
logoutButton.addEventListener("click",async () => {
  if (unsubscribe) unsubscribe();
  await signOut(auth);
  window.location.replace("../index.html");
});