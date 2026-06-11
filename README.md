# Decentralised Academic Assistant

## Telegram Bot Extension

The Telegram bot is an optional bonus interface for students. It does not replace the existing frontend and does not duplicate blockchain or AI/RAG logic. The bot calls the existing backend APIs:

- `POST /api/ai/ask`
- `GET /api/announcements?walletAddress=...`

The backend remains responsible for wallet validation, student role checks, group permissions, accessible announcements/documents, and fallback AI answers.

### Create The Bot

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

Do not hardcode the real bot token in source code.

### Run The Bot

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

Terminal 4:

```bash
cd backend
npm run bot
```

### Telegram Demo Commands

```text
/start
/help
/register_wallet 0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc
/me
/ask When is the exam?
/announcements
/latest
/ask_exam
/verify_document
```

Normal messages are also supported after wallet registration. For example, sending `When is the exam?` is treated like `/ask When is the exam?`.

### Limitations

- Telegram is a bonus read-oriented interface.
- Document upload verification remains in the web interface for this MVP.
- The bot requires the backend to be running.
- The bot stores Telegram user to wallet mappings locally in `backend/src/data/telegram-users.json`.
- The bot never logs or prints the Telegram token.
