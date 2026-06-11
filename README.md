# Decentralised Academic Assistant

**Decentralised Academic Assistant** is a blockchain-backed academic communication platform designed to make academic announcements, documents, acknowledgments, and student information access more reliable, traceable, and accessible.

The project combines **Solidity smart contracts**, a **Node.js/Express backend**, a **web dashboard**, a **simple RAG-based AI assistant**, and a **Telegram bot extension**.

---

## Project Overview

In many academic environments, important information is spread across multiple channels such as emails, learning platforms, WhatsApp groups, shared documents, and informal messages. This can create confusion, lack of traceability, and difficulty verifying whether information or documents are authentic.

This project provides a decentralised academic assistant where:

* Professors can publish academic announcements.
* Students can access announcements based on their on-chain group.
* Documents can be registered and verified using SHA-256 hashes.
* Students can acknowledge that they have read an announcement.
* An AI/RAG assistant helps students ask questions in natural language.
* A Telegram bot provides an additional interface for students.

The blockchain is used as a trust layer, while the backend and frontend make the system usable for students and professors.

---

## Main Features

### Blockchain-Based Role Management

The platform uses smart contracts to manage academic roles:

* Admin
* Professor
* Student

Students are also assigned to academic groups such as:

* MF1
* MF2

This makes it possible to filter announcements and documents according to each student’s group.

---

### Academic Announcements

Professors can publish academic announcements from the web dashboard.

Each announcement includes:

* Content
* Category
* Target group
* Publisher address
* Timestamp
* SHA-256 hash
* On-chain identifier
* Transaction hash

The complete announcement content is stored off-chain, while its hash is stored on-chain for integrity verification.

---

### Document Registry and Verification

Professors can upload academic documents.

For each uploaded document:

1. The backend calculates the SHA-256 hash.
2. The document metadata is stored off-chain.
3. The hash is registered on-chain through the `DocumentRegistry` smart contract.

Students can then use the **Verify Document** feature to upload a file and compare its SHA-256 hash against the blockchain registry.

If the hash exists on-chain, the document is marked as:

```text
Valid
```

If the hash does not exist on-chain, the document is marked as:

```text
Invalid
```

This ensures that students can verify whether a document is authentic, unchanged, and officially registered.

---

### Acknowledgment System

Students can acknowledge that they have read an announcement.

The acknowledgment is stored on-chain and includes:

* Announcement ID
* Student wallet address
* Timestamp

The system prevents duplicate acknowledgments for the same announcement.

---

### Simple RAG-Based AI Assistant

The project includes a simple AI assistant based on a RAG-style logic.

RAG means:

```text
Retrieval-Augmented Generation
```

In this project, the AI assistant does not replace the blockchain. It helps students find information more easily.

Example question:

```text
When is the exam?
```

The assistant searches through announcements and documents accessible to the student’s group, then generates a simple answer.

The AI/RAG assistant is available through:

* The Student Dashboard
* The Telegram Bot

---

### Telegram Bot Extension

The Telegram bot is an optional bonus interface for students.

It does not replace the web frontend and does not duplicate blockchain or AI/RAG logic. Instead, it calls the existing backend APIs.

The backend remains responsible for:

* Wallet validation
* Student role checks
* Group permissions
* Accessible announcements
* Accessible documents
* AI/RAG answers

---

## Tech Stack

### Blockchain

* Solidity
* Hardhat
* Viem
* OpenZeppelin
* Hardhat Local Network

### Backend

* Node.js
* Express.js
* Viem
* Multer
* SHA-256 hashing
* Local JSON storage
* Telegram Bot API

### Frontend

* HTML
* CSS
* JavaScript
* MetaMask integration

### Testing

* Hardhat tests
* Node.js test runner
* Manual functional tests

---

## Smart Contracts

The project includes four Solidity smart contracts.

### RoleManager.sol

Manages roles and groups.

Responsibilities:

* Assign admin role
* Assign professor role
* Assign student role
* Assign student groups
* Check whether an address is admin, professor, or student

---

### AnnouncementLog.sol

Stores immutable proofs of academic announcements.

Responsibilities:

* Publish announcement hash
* Store metadata
* Verify announcement hash
* Emit publication event

---

### DocumentRegistry.sol

Stores document hashes on-chain.

Responsibilities:

* Register document hash
* Prevent duplicate document registration
* Verify whether a document hash exists on-chain
* Emit document registration event

---

### AcknowledgmentLog.sol

Stores student acknowledgments.

Responsibilities:

* Allow students to acknowledge announcements
* Prevent duplicate acknowledgments
* Store acknowledgment timestamp
* Verify acknowledgment status

---

## Project Architecture

The project follows a layered architecture:

```text
Frontend Web Interfaces
        |
        v
Backend Node.js / Express
        |
        v
Smart Contracts Layer
        |
        v
Hardhat Local Blockchain
```

### Frontend Layer

Provides user interfaces for:

* Home page
* Student dashboard
* Professor dashboard
* Admin dashboard

### Backend Layer

Coordinates the system by:

* Exposing REST APIs
* Calculating hashes
* Reading and writing local metadata
* Calling smart contracts
* Filtering data by student group
* Serving AI/RAG answers
* Connecting the Telegram bot

### Smart Contract Layer

Provides trust, integrity, access control, and traceability.

### Blockchain Layer

The project uses a local Ethereum-compatible blockchain through Hardhat.

---

## Folder Structure

```text
blockchaineproject/
|
|-- contracts/
|   |-- RoleManager.sol
|   |-- AnnouncementLog.sol
|   |-- DocumentRegistry.sol
|   |-- AcknowledgmentLog.sol
|
|-- backend/
|   |-- src/
|   |   |-- server.js
|   |   |-- routes/
|   |   |-- controllers/
|   |   |-- services/
|   |   |-- data/
|   |   |-- uploads/
|   |   |-- bot/
|   |-- .env.example
|   |-- package.json
|
|-- frontend/
|   |-- index.html
|   |-- student.html
|   |-- professor.html
|   |-- admin.html
|   |-- css/
|   |-- js/
|   |-- .env.example
|
|-- scripts/
|   |-- deploy.js
|   |-- seedRoles.js
|
|-- test/
|
|-- docs/
|
|-- shared/
|
|-- package.json
|-- hardhat.config.js
|-- .gitignore
|-- README.md
```

---

## Prerequisites

Before running the project, install:

* Node.js
* npm
* MetaMask browser extension
* Git
* Python 3, only for serving the frontend locally
* Telegram account, only if testing the Telegram bot

---

## Installation

Clone the repository:

```bash
git clone https://github.com/saaduemf-prog/decentralised-academic-assistant.git
```

Enter the project folder:

```bash
cd decentralised-academic-assistant
```

Install root dependencies:

```bash
npm install
```

Install backend dependencies:

```bash
cd backend
npm install
cd ..
```

---

## Environment Variables

Create a backend `.env` file from the example:

```bash
cp backend/.env.example backend/.env
```

Example backend environment:

```env
PORT=3000
BACKEND_API_URL=http://localhost:3000/api
TELEGRAM_BOT_TOKEN=your_bot_token_here
```

Do not commit real `.env` files.

The following files must remain private and ignored by Git:

```text
.env
backend/.env
frontend/.env
```

---

## Running the Project

Open several terminals.

### Terminal 1 — Start Local Blockchain

```bash
npm run node
```

---

### Terminal 2 — Deploy and Seed Contracts

```bash
npm run deploy
npm run seed
```

---

### Terminal 3 — Start Backend

```bash
cd backend
npm start
```

Backend runs on:

```text
http://localhost:3000
```

---

### Terminal 4 — Start Frontend

```bash
cd frontend
python3 -m http.server 5500
```

Frontend runs on:

```text
http://localhost:5500
```

Open:

```text
http://localhost:5500/index.html
```

---

### Terminal 5 — Start Telegram Bot

```bash
cd backend
npm run bot
```

---

## MetaMask Local Network

Add the Hardhat local network to MetaMask.

```text
Network name: Hardhat Local
RPC URL: http://127.0.0.1:8545
Chain ID: 31337
Currency symbol: ETH
```

Use the seeded local Hardhat accounts for the demo.

---

## Demo Accounts

The following addresses are used for local demonstration only.

```text
Admin:
0xf39fd6e51aad88f6f4ce6ab8827279cfffb92266

Professor:
0x70997970c51812dc3a010c7d01b50e0d17dc79c8

Student MF1:
0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc

Student MF2:
0x90f79bf6eb2c4f870365e785982e1f101e93b906

Outsider:
0x15d34aaf54267db7d7c367839aaf71a00a2c6a65
```

Never use local Hardhat demo accounts on a real network.

---

## Web Interfaces

### Home Page

The home page introduces the project, explains the main features, and provides access to the different dashboards.

```text
http://localhost:5500/index.html
```

---

### Student Dashboard

The student dashboard allows a student to:

* Connect MetaMask
* View their group
* Consult accessible announcements
* Ask questions to the AI/RAG assistant
* Acknowledge announcements
* Verify document integrity

```text
http://localhost:5500/student.html
```

---

### Professor Dashboard

The professor dashboard allows a professor to:

* Publish announcements
* Target groups
* Upload documents
* Register document hashes on-chain
* View published records
* Check acknowledgment status

```text
http://localhost:5500/professor.html
```

---

### Admin Dashboard

The admin dashboard provides a view of the demo accounts, roles, groups, and backend status.

```text
http://localhost:5500/admin.html
```

---

## REST API

Base URL:

```text
http://localhost:3000/api
```

### Health

```text
GET /health
```

### Announcements

```text
POST /announcements
GET /announcements
GET /announcements/:id
POST /announcements/:id/verify
```

### Documents

```text
POST /documents/upload
GET /documents
GET /documents/:id
GET /documents/hash/:hash
POST /documents/verify
```

### Acknowledgments

```text
POST /acknowledgments/:announcementId
GET /acknowledgments/:announcementId
GET /acknowledgments/:announcementId/:studentAddress
```

### AI/RAG

```text
POST /ai/ask
```

---

## Example API Requests

### Publish Announcement

```bash
curl -X POST http://localhost:3000/api/announcements \
  -H "Content-Type: application/json" \
  -d '{
    "publisherAddress":"0x70997970c51812dc3a010c7d01b50e0d17dc79c8",
    "content":"Exam will be on June 12 at 10:00",
    "category":"exam",
    "targetGroup":"MF1"
  }'
```

---

### Ask AI Assistant

```bash
curl -X POST http://localhost:3000/api/ai/ask \
  -H "Content-Type: application/json" \
  -d '{
    "walletAddress":"0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc",
    "question":"When is the exam?"
  }'
```

---

### Acknowledge Announcement

```bash
curl -X POST http://localhost:3000/api/acknowledgments/1 \
  -H "Content-Type: application/json" \
  -d '{
    "studentAddress":"0x3c44cdddb6a900fa2b585dd299e03d12fa4293bc"
  }'
```

---

## Telegram Bot Extension

The Telegram bot is an optional bonus interface for students.

It calls the existing backend APIs:

```text
POST /api/ai/ask
GET /api/announcements?walletAddress=...
```

The bot does not store blockchain data and does not replace the frontend.

---

## Create the Telegram Bot

1. Open Telegram.
2. Search for `@BotFather`.
3. Run:

```text
/newbot
```

4. Choose a bot name.
5. Choose a bot username.
6. Copy the generated token.
7. Add the token to `backend/.env`.

Example:

```env
TELEGRAM_BOT_TOKEN=your_bot_token_here
BACKEND_API_URL=http://localhost:3000/api
```

Do not hardcode the real bot token in source code.

---

## Telegram Commands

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

Normal messages are also supported after wallet registration.

For example, sending:

```text
When is the exam?
```

is treated like:

```text
/ask When is the exam?
```

---

## Testing

Run smart contract tests:

```bash
npm test
```

Expected result:

```text
29 passing
```

Check frontend JavaScript files:

```bash
node --check frontend/js/*.js
```

Check Telegram bot JavaScript files:

```bash
node --check backend/src/bot/*.js
```

---

## Functional Validation

The MVP was tested with the following scenarios:

* Professor publishes an announcement.
* Student MF1 can access MF1 announcements.
* Student MF2 cannot access MF1-only information.
* AI/RAG answers are based on accessible records.
* Student acknowledges an announcement.
* Professor checks acknowledgment status.
* Professor uploads a document.
* Student verifies an original document as valid.
* Student verifies an unregistered or modified document as invalid.
* Telegram bot answers student questions.
* Wrong-role access is blocked by the interface.

---

## Security Notes

This project is a local academic MVP.

Important security rules:

* Do not commit `.env` files.
* Do not commit real Telegram bot tokens.
* Do not commit private keys.
* Do not use Hardhat demo accounts on real networks.
* Do not store sensitive data directly on-chain.
* Use `.env.example` files for configuration templates only.

---

## MVP Limitations

The project is functional, but it remains a minimum viable product.

Current limitations:

* The blockchain network is local through Hardhat.
* Some transactions are simplified for demonstration.
* Off-chain data is stored in local JSON files.
* Documents are stored locally instead of IPFS.
* The AI/RAG assistant uses simplified retrieval logic.
* Telegram document upload verification is not implemented in this MVP.
* Production deployment would require stronger authentication and database storage.

---

## Future Improvements

Possible improvements include:

* Deploying the smart contracts on a public testnet.
* Adding direct MetaMask signing for all user actions.
* Replacing JSON files with a database.
* Storing documents on IPFS.
* Integrating a real LLM.
* Adding a vector database for advanced RAG.
* Adding notification alerts.
* Adding analytics for professors.
* Adding document verification directly inside Telegram.
* Performing a security audit with tools such as Slither.

---

## Academic Value

This project demonstrates how blockchain can be used in an academic context to improve:

* Trust
* Traceability
* Integrity
* Access control
* Document verification
* Student communication

It also shows how AI can improve accessibility by allowing students to ask natural-language questions about verified academic information.

---

## Repository

```text
https://github.com/saaduemf-prog/decentralised-academic-assistant
```

---

## License

This project is developed for academic purposes.
