import { onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { collection, doc, getDoc, onSnapshot, orderBy, query, serverTimestamp, updateDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { auth, db } from "./firebase.js";

const collectionName = document.body.dataset.collection;
const kind = document.body.dataset.kind;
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
function statusInfo(status) {
  if (status === "closed") return ["Закрыто","status-closed"];
  if (status === "in_progress") return ["В обработке","status-process"];
  return ["Новое","status-new"];
}
function field(label, value) {
  if (value === undefined || value === null || value === "") return "";
  return `<div class="detail-item"><span class="detail-label">${escapeHtml(label)}</span><div class="detail-value">${escapeHtml(value)}</div></div>`;
}
function render() {
  const visible = records.filter(item => activeFilter === "all" || (activeFilter === "closed" ? item.status === "closed" : item.status !== "closed"));
  count.textContent = `Всего: ${records.length}`;
  if (!visible.length) {
    list.innerHTML = '<div class="state-box"><strong>Обращений пока нет</strong>В этом разделе пока нет записей с выбранным фильтром.</div>';
    return;
  }
  list.innerHTML = visible.map((item,index) => {
    const [statusText,statusClass] = statusInfo(item.status);
    const title = kind === "support" ? (item.category || "Обращение в поддержку") : (item.topic || "Сообщение");
    const identity = [item.name, item.nickname ? `Ник: ${item.nickname}` : item.email].filter(Boolean).join(" · ");
    const extra = kind === "support"
      ? field("Платформа",item.platform)+field("Игрок, на которого жалуются",item.reportedPlayer)
      : field("Тема",item.topic);
    const actions = item.status === "closed"
      ? '<button class="secondary-button reopen-button" data-action="reopen" type="button">Открыть снова</button>'
      : `<button class="secondary-button process-button" data-action="process" type="button">В обработку</button><button class="secondary-button close-button" data-action="close" type="button">${kind==="support"?"Закрыть обращение":"Закрыть сообщение"}</button>`;
    return `<article class="ticket ${item.status==="closed"?"closed":""}" data-id="${escapeHtml(item.id)}" style="animation-delay:${Math.min(index*35,210)}ms">
      <div class="ticket-summary"><div><h2 class="ticket-title">${escapeHtml(title)}</h2><div class="ticket-meta"><span>${escapeHtml(identity || "Отправитель не указан")}</span><span>${escapeHtml(formatDate(item.createdAt))}</span></div></div><span class="status ${statusClass}">${statusText}</span><button class="secondary-button" type="button" data-action="toggle">Открыть</button></div>
      <div class="ticket-details" hidden><div class="detail-grid">${field("Имя",item.name)}${field("Email",item.email)}${field("Ник Minecraft",item.nickname)}${extra}</div><div class="message-box">${escapeHtml(item.message || "Текст сообщения отсутствует.")}</div><div class="ticket-actions">${actions}</div></div>
    </article>`;
  }).join("");
}
function showError() {
  list.innerHTML = '<div class="state-box error"><strong>Не удалось загрузить обращения</strong>Проверьте подключение и правила доступа Firestore.</div>';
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
    if (!(await verifyAccess(user))) {
      await signOut(auth);
      window.location.replace("../index.html");
      return;
    }
    const q = query(collection(db,collectionName),orderBy("createdAt","desc"));
    unsubscribe = onSnapshot(q,snapshot => {
      records = snapshot.docs.map(entry => ({id:entry.id,...entry.data()}));
      render();
    },error => { console.error("Inbox listener error:",error); showError(); });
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
  const details = card.querySelector(".ticket-details");
  if (button.dataset.action === "toggle") {
    details.hidden = !details.hidden;
    button.textContent = details.hidden ? "Открыть" : "Свернуть";
    return;
  }
  const action = button.dataset.action;
  const nextStatus = action === "close" ? "closed" : action === "reopen" ? "new" : "in_progress";
  button.disabled = true;
  try {
    await updateDoc(doc(db,collectionName,card.dataset.id),{
      status:nextStatus,
      updatedAt:serverTimestamp()
    });
  } catch (error) {
    console.error("Status update failed:",error);
    alert("Не удалось изменить статус. Проверьте права доступа Firestore.");
    button.disabled = false;
  }
});

logoutButton.addEventListener("click",async () => {
  if (unsubscribe) unsubscribe();
  await signOut(auth);
  window.location.replace("../index.html");
});
