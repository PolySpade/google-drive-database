# Luxium DB

Multi-brand e-commerce database powered by Google Drive.

Manages products, social media posts, suppliers, and tasks across multiple brands, using Google Drive as the sole backend — no external database required.

## Prerequisites

- Node.js 18+
- A Google account
- A Google Cloud project (free tier is fine)

## Google Cloud Setup

Follow these steps to configure Google Cloud for Luxium DB. The app uses Google OAuth to sign users in and access their Google Drive.

### 1. Create a Google Cloud Project

1. Go to [Google Cloud Console](https://console.cloud.google.com/)
2. Click the project dropdown at the top left, then **New Project**
3. Name it something like `luxium-db`, click **Create**
4. Make sure the new project is selected in the dropdown

### 2. Enable Required APIs

Go to **APIs & Services > Library** (or use the search bar) and enable these two APIs:

| API | Why it's needed |
|-----|-----------------|
| **Google Drive API** | Read/write JSON data files and media to the user's Drive |
| **Google People API** | _(auto-enabled by OAuth)_ — provides user profile info at sign-in |

To enable each one:
1. Search for the API name
2. Click on it
3. Click **Enable**

You do NOT need to enable: Sheets API, Docs API, Admin SDK, or any other API.

### 3. Configure the OAuth Consent Screen

Before creating credentials, you must set up the consent screen — this is what users see when they sign in.

1. Go to **APIs & Services > OAuth consent screen**
2. Choose **External** (unless you're in a Google Workspace org and want internal-only)
3. Click **Create**
4. Fill in the required fields:
   - **App name**: `Luxium DB`
   - **User support email**: your email
   - **Developer contact email**: your email
5. Click **Save and Continue**

#### Add Scopes

1. Click **Add or Remove Scopes**
2. Add these scopes:
   - `openid` — basic authentication
   - `email` — user's email address
   - `profile` — user's name and picture
   - `https://www.googleapis.com/auth/drive` — full Drive access
3. Click **Update**, then **Save and Continue**

> **Note on the Drive scope**: The `drive` scope appears as a "sensitive" or "restricted" scope. For personal/testing use this is fine. For production with many users, you'd need to go through Google's verification process. During development, you can add test users (next step) to bypass this.

#### Add Test Users (Development)

While the app is in "Testing" publishing status:

1. On the **Test users** section, click **Add Users**
2. Add the Google email addresses that should be able to sign in
3. Click **Save and Continue**

Only these emails will be able to use the app until you publish it.

### 4. Create OAuth Credentials

1. Go to **APIs & Services > Credentials**
2. Click **+ Create Credentials > OAuth client ID**
3. Choose **Web application**
4. Name it `Luxium DB Web`
5. Under **Authorized JavaScript origins**, add:
   ```
   http://localhost:3000
   ```
6. Under **Authorized redirect URIs**, add:
   ```
   http://localhost:3000/api/auth/callback/google
   ```
7. Click **Create**
8. Copy the **Client ID** and **Client Secret** — you'll need these next

> For production (e.g., on Vercel), also add your deployed URL to both origins and redirect URIs:
> - Origin: `https://your-app.vercel.app`
> - Redirect: `https://your-app.vercel.app/api/auth/callback/google`

### 5. Configure Environment Variables

Copy the credentials into your `.env.local` file:

```env
# NextAuth
NEXTAUTH_URL=http://localhost:3000
NEXTAUTH_SECRET=your-random-secret-here

# Google OAuth
GOOGLE_CLIENT_ID=your-client-id.apps.googleusercontent.com
GOOGLE_CLIENT_SECRET=GOCSPX-your-client-secret
```

Generate the `NEXTAUTH_SECRET` by running:
```bash
openssl rand -base64 32
```

Or use any random 32+ character string.

## Installation

```bash
npm install
```

## Running

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## First-Time Setup Flow

1. You'll be redirected to the **Sign in with Google** page
2. Sign in with a Google account (must be in your test users list)
3. Google will ask you to grant Drive access — click **Allow**
4. The **Setup screen** appears — choose to:
   - **Create a new folder** (defaults to "LuxiumDB") in your Google Drive
   - **Select an existing folder** from your Drive root
5. The app creates the data structure inside your chosen folder
6. You're in! The app is ready to use.

### What gets created in your Drive

```
Your chosen folder/
├── _data/
│   ├── brands.json
│   ├── products.json
│   ├── posts.json
│   ├── suppliers.json
│   ├── tasks.json
│   └── custom_categories.json
├── _shared/
└── _manifest.json
```

## Seeding Sample Data

After setup, you can seed the database with sample data by making a POST request:

```bash
curl -X POST http://localhost:3000/api/seed \
  -H "Cookie: $(cat your-cookie)"
```

Or from the browser console while signed in:
```js
fetch('/api/seed', { method: 'POST' }).then(r => r.json()).then(console.log)
```

This adds 4 brands, 5 products, 4 posts, 3 suppliers, and 5 tasks.

## Tech Stack

- **Next.js 14** (App Router) + TypeScript
- **Tailwind CSS** with custom design tokens
- **Google Drive API** via `googleapis` — data storage and file management
- **NextAuth.js** — Google OAuth with JWT sessions
- **IndexedDB** (via `idb`) — client-side cache with stale-while-revalidate sync
- **p-retry** — resilient Drive writes with automatic retry

## Deploying to Vercel

1. Push to GitHub
2. Import the repo on [Vercel](https://vercel.com)
3. Add all 3 environment variables in Vercel's project settings
4. Update your Google Cloud OAuth credentials:
   - Add your Vercel URL to **Authorized JavaScript origins**
   - Add `https://your-app.vercel.app/api/auth/callback/google` to **Authorized redirect URIs**
5. Update `NEXTAUTH_URL` in Vercel env vars to your deployed URL
6. Deploy

## Troubleshooting

| Issue | Fix |
|-------|-----|
| "Access blocked: This app's request is invalid" | Check that your redirect URI in Google Cloud exactly matches `http://localhost:3000/api/auth/callback/google` |
| "Error 403: access_denied" | Your email is not in the test users list. Add it in the OAuth consent screen settings. |
| "Drive API has not been used in project" | Go to APIs & Services > Library and enable the **Google Drive API**. |
| "Root folder not configured" | The setup cookie was lost. Clear cookies and sign in again — the setup screen will reappear. |
| Token refresh errors | Delete your browser cookies for the app, sign out, and sign back in to get fresh tokens. |
