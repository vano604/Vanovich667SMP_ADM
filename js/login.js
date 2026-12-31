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

onAuthStateChanged(auth, async (user) => {
  if (!user) return;
  try {
    if (await hasModeratorAccess(user)) {
      window.location.replace("pages/support.html");
    } else {
      await signOut(auth);
      message.textContent = "У этой учётной записи нет доступа к панели.";
    }
  } catch (error) {
    console.error(error);
    message.textContent = "Не удалось проверить права доступа. Проверь настройки Firebase.";
  }
});

form.addEventListener("submit", async (event) => {
  event.preventDefault();
  message.textContent = "";
  if (!form.reportValidity()) return;
  button.disabled = true;
  button.textContent = "Проверка…";
  try {
    const email = form.email.value.trim();
    const password = form.password.value;
    const credential = await signInWithEmailAndPassword(auth, email, password);
    if (!(await hasModeratorAccess(credential.user))) {
      await signOut(auth);
      throw new Error("NO_MODERATOR_ACCESS");
    }
    window.location.href = "pages/support.html";
  } catch (error) {
    console.error("Moderator sign-in failed:", error);
    message.textContent = error.message === "NO_MODERATOR_ACCESS"
      ? "Вход выполнен, но этой учётной записи не выданы права модератора."
      : "Не удалось войти. Проверьте email и пароль.";
  } finally {
    button.disabled = false;
    button.textContent = "Войти";
  }
});
