import { signInWithEmailAndPassword, onAuthStateChanged, signOut } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-auth.js";
import { doc, getDoc } from "https://www.gstatic.com/firebasejs/10.14.1/firebase-firestore.js";
import { auth, db } from "./firebase.js";

const form = document.querySelector("#login-form");
const message = document.querySelector("#login-message");
const button = form.querySelector("button");

async function hasModeratorAccess(user) {
  const token = await user.getIdTokenResult();
  if (token.claims.admin === true || token.claims.moderator === true) return true;
  const moderatorDoc = await getDoc(doc(db, "moderators", user.uid));
  return moderatorDoc.exists() && moderatorDoc.data().active === true;
}

function readableError(error) {
  const code = error?.code || "";
  const messages = {
    "auth/invalid-email": "Неверный формат email. Проверьте адрес.",
    "auth/user-not-found": "Пользователь с таким email не найден в этом проекте Firebase.",
    "auth/wrong-password": "Неправильный пароль. Проверьте пароль или задайте новый в Firebase Authentication.",
    "auth/invalid-credential": "Firebase не принял email или пароль. Проверьте их в Authentication → Users и убедитесь, что выбран проект vanovich667smp.",
    "auth/operation-not-allowed": "В Firebase не включён способ входа Email/Password. Включите его в Authentication → Sign-in method.",
    "auth/too-many-requests": "Слишком много попыток входа. Подождите немного и попробуйте позже.",
    "auth/network-request-failed": "Не удалось связаться с Firebase. Проверьте интернет и попробуйте снова.",
    "auth/user-disabled": "Этот аккаунт отключён в Firebase Authentication.",
    "permission-denied": "Вход выполнен, но Firestore запретил проверить права. Проверьте документ moderators и опубликованные Firestore Rules."
  };
  return messages[code] || `Ошибка Firebase: ${code || error?.message || "неизвестная ошибка"}. Откройте Console браузера для подробностей.`;
}

onAuthStateChanged(auth, async (user) => {
  if (!user) return;
  try {
    if (await hasModeratorAccess(user)) {
      window.location.replace("pages/support.html");
    } else {
      await signOut(auth);
      message.textContent = "Вход выполнен, но у этой учётной записи нет прав модератора. Проверьте документ moderators с UID пользователя и полем active: true.";
    }
  } catch (error) {
    console.error("Moderator access check failed:", error);
    message.textContent = readableError(error);
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.textContent = "";
  if (!form.reportValidity()) return;
  button.disabled = true;
  button.textContent = "Проверка…";
  try {
    const email = form.elements.namedItem("email").value.trim();
    const password = form.elements.namedItem("password").value;
    const credential = await signInWithEmailAndPassword(auth, email, password);
    if (!(await hasModeratorAccess(credential.user))) {
      await signOut(auth);
      message.textContent = "Вход выполнен, но у этой учётной записи нет прав модератора. Проверьте документ moderators с UID пользователя и полем active: true.";
      return;
    }
    window.location.href = "pages/support.html";
  } catch (error) {
    console.error("Moderator sign-in failed:", error);
    message.textContent = readableError(error);
  } finally {
    button.disabled = false;
    button.textContent = "Войти";
  }
});
