# Demo Scenario

## Base Demo

Terminal 1:

```bash
npm run node
```

Terminal 2:

```bash
npm run deploy
npm run seed
```

Terminal 3:

```bash
cd backend
npm start
```

Open the frontend:

```text
http://127.0.0.1:5173/professor.html
http://127.0.0.1:5173/student.html
http://127.0.0.1:5173/admin.html
```

## Optional Telegram Bot Demo

The Telegram bot is optional. It calls the existing backend API and keeps all role/group checks in the backend.

### Setup

1. Open Telegram.
2. Search for `@BotFather`.
3. Run `/newbot`.
4. Choose a bot name and username.
5. Copy the generated token.
6. Add the token to `backend/.env`:

```env
TELEGRAM_BOT_TOKEN=your_bot_token_here
BACKEND_API_URL=http://localhost:3000/api
```

Do not commit or print the real token.

7. Start the backend.
8. Start the bot in another terminal:

```bash
cd backend
npm run bot
```

### Manual Test

In Telegram:

```text
/start
/help
/register_wallet 0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc
/me
/ask When is the exam?
When is the exam?
/announcements
/latest
/ask_exam
```

Expected:

- MF1 student can see MF1 announcements.
- MF2 student cannot see MF1-only announcements.
- Outsider wallet is rejected by the backend AI endpoint.
- If the backend is offline, the bot returns a clean backend error.
- Invalid wallet addresses are rejected before backend calls.
- `/latest` returns the same visible announcements as `/announcements`.
- `/ask_exam` automatically asks `When is the exam?`.

Document verification remains available in the web interface:

```text
/verify_document
```
