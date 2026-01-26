# Line Bot Project

A @LINE bot for tracking friend meetups, now with a web dashboard.

## Project Structure

- `bot/`: The NodeJS backend for the LINE Bot.
- `web/`: The React frontend dashboard.

## Getting Started

### Prerequisites

- Node.js installed.
- Firebase project credentials.

### 1. Line Bot (Backend)

The bot handles LINE webhook events.

1.  Navigate to the `bot` directory:
    ```bash
    cd bot
    ```
2.  Install dependencies (if first time):
    ```bash
    npm install
    ```
3.  Start the development server:
    ```bash
    npm run dev
    ```
    *Using `nodemon` for hot reloading.*

### 2. Web Interface (Frontend)

The dashboard allows viewing Firestore data.

1.  Navigate to the `web` directory:
    ```bash
    cd web
    ```
2.  Install dependencies (if first time):
    ```bash
    npm install
    ```
3.  Configuration:
    - Ensure you have a `.env` file in `web/` with your Firebase keys.
4.  Start the development server:
    ```bash
    npm run dev
    ```
    - The app will be available at `http://localhost:5173` (or the port shown in terminal).
