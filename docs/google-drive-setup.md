# Google Drive Storage Setup Guide

This project is configured to use Google Drive as a storage disk. This allows uploaded files to be stored directly in a specific Google Drive folder.

## Prerequisites
- A Google Account
- Access to [Google Cloud Console](https://console.cloud.google.com/)

---

## Step 1: Create a Project in Google Cloud Console
1. Go to [Google Cloud Console](https://console.cloud.google.com/).
2. Click on the project dropdown at the top left and select **New Project**.
3. Name your project (e.g., "Document App Storage") and click **Create**.
4. Select the newly created project.

## Step 2: Enable Google Drive API
1. In the sidebar, go to **APIs & Services > Library**.
2. Search for **"Google Drive API"**.
3. Click on the result and then click **Enable**.

## Step 3: Configure OAuth Consent Screen
1. Go to **APIs & Services > OAuth consent screen**.
2. Select **External** (unless you are in a Google Workspace organization and want to limit to internal users only, but External is safer for testing).
3. Click **Create**.
4. Fill in the required fields:
   - **App name**: (e.g., "Doc Storage")
   - **User support email**: Your email
   - **Developer contact information**: Your email
5. Click **Save and Continue** through Scopes.
6. In the **Test users** section, click **+ ADD USERS**.
7. Add the **Google account email** you will use to authorize this app in OAuth Playground.
8. Click **Save** and continue to dashboard.

> **⚠️ Critical:** Without adding your email as a test user, you'll get "Access blocked: This app has not completed the Google verification process" error when trying to authorize in OAuth Playground.

## Step 4: Create Credentials
1. Go to **APIs & Services > Credentials**.
2. Click **Create Credentials** -> **OAuth client ID**.
3. Application type: **Web application**.
4. Name: "Laravel App".
5. **Authorized redirect URIs**:
   - Add: `https://developers.google.com/oauthplayground` (We will use this to generate the refresh token easily).
6. Click **Create**.
7. Copy the **Client ID** and **Client Secret**. Save them specifically.

## Step 5: Get Refresh Token (One-time Setup)
1. Go to [Google Developers OAuth 2.0 Playground](https://developers.google.com/oauthplayground/).
2. Click the **Gear icon** (Settings) in the top right.
   - Check **Use your own OAuth credentials**.
   - Paste your **Client ID** and **Client Secret**.
   - Click **Close**.
3. In "Select & authorize APIs", search for **Drive API v3**.
   - Check `https://www.googleapis.com/auth/drive` (See, edit, create, and delete...).
4. Click **Authorize APIs**.
   - Login with the Google Account you added as a Test User.
   - Click **Continue** / **Allow**.
5. You will see "Step 2: Exchange authorization code for tokens".
   - Click **Exchange authorization code for tokens**.
6. Copy the **Refresh Token** (it usually starts with `1//...`).

## Step 6: Create a Folder
1. Go to your [Google Drive](https://drive.google.com/).
2. Create a new folder where you want files to be stored.
3. Open the folder.
4. Look at the URL bar. It will look like: `drive.google.com/drive/u/0/folders/1aBcDeFgHiJkLmNoPqRsTuVwXyZ`.
5. Copy the ID string (`1aBcDeFgHiJkLmNoPqRsTuVwXyZ`) - this is your **Folder ID**.

## Step 7: Configure Application
Open your `.env` file (on Production or Local) and add these keys with the values you obtained:

```ini
FILESYSTEM_DISK=google

GOOGLE_DRIVE_CLIENT_ID=your_client_id_here
GOOGLE_DRIVE_CLIENT_SECRET=your_client_secret_here
GOOGLE_DRIVE_REFRESH_TOKEN=your_refresh_token_here
GOOGLE_DRIVE_FOLDER_ID=your_folder_id_here
```

## Step 8: Verify Config
Ensure your `config/filesystems.php` has the google disk configured (This is already done in the code):

```php
'google' => [
    'driver' => 'google',
    'clientId' => env('GOOGLE_DRIVE_CLIENT_ID'),
    'clientSecret' => env('GOOGLE_DRIVE_CLIENT_SECRET'),
    'refreshToken' => env('GOOGLE_DRIVE_REFRESH_TOKEN'),
    'folderId' => env('GOOGLE_DRIVE_FOLDER_ID'),
],
```

## Troubleshooting
- **Token Expired**: If you see "invalid_grant" errors appearing after 7 days, it's likely your Google App is still in "Testing" mode. Go to OAuth consent screen and click **Publish App** to make the refresh token permanent.
- **Quota Exceeded**: Google Drive API has limits. Ensure you have verifying limits in Google Cloud Console if high usage is expected.
