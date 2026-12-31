# VANOVICH667 SMP — Панель модератора

Отдельная панель для просмотра и обработки заявок из Firestore проекта `vanovich667smp`.

## Структура

- `index.html` — вход модератора.
- `pages/support.html` — обращения из `supportRequests`.
- `pages/contacts.html` — сообщения из `contactMessages`.
- `css/styles.css` — общий адаптивный дизайн и анимации.
- `js/firebase.js` — подключение Firebase.
- `js/login.js` — вход и проверка роли.
- `js/inbox.js` — загрузка обращений в реальном времени и изменение статусов.

## Настройка Firebase

1. В Firebase Console проекта `vanovich667smp` открой Authentication → Sign-in method и включи Email/Password.
2. В Authentication создай отдельную учётную запись для каждого модератора. Самостоятельной регистрации в панели нет.
3. Скопируй UID каждого модератора.
4. В Firestore создай документ в коллекции `moderators`, где ID документа точно равен UID пользователя. Добавь поле:
   - `active` — boolean `true`.
5. Опубликуй обновлённые правила Firestore из основного репозитория `Vanovich667SMP`:
   ```bash
   firebase deploy --only firestore:rules
   ```

Пользователь с custom claim `admin: true` также имеет доступ. Модератор с документом `moderators/{uid}` и полем `active: true` может читать обращения, переводить их в обработку, закрывать и снова открывать. Удаление обращений оставлено только администраторам.

## Статусы

- `new` — Новое.
- `in_progress` — В обработке.
- `closed` — Закрыто.

Панель не удаляет заявки. Изменение статуса сохраняет документ и добавляет `updatedAt`.

## Публикация

Репозиторий можно опубликовать через GitHub Pages (Settings → Pages → Deploy from a branch → main → /root).

## Безопасность

Не добавляй пароли, приватные ключи или service account JSON в этот репозиторий. Доступ к Firestore контролируется правилами базы, а не секретностью адреса панели.
