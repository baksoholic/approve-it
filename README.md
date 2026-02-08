# Pengajuan Dokumen (Document Submission System)

A robust, full-stack application for managing implementation of document submission workflows. It features a dynamic form builder, multi-step approval processes, and seamless integration with Google Drive for secure file storage. Designed for organizations to streamline their administrative procedures.

## Key Features

- **Dynamic Form Builder**: Create custom forms with various field types (Text, File, Date, etc.) and validation rules.
- **Approval Workflow**: Configurable multi-step approval chains with "Approve", "Reject", and "Return for Revision" actions.
- **Google Drive Storage**: Securely upload and store submitted documents directly to Google Drive.
- **Role-Based Access**: Granular permissions for Superadmins, Approvers, Archivers, and Users.
- **Audit Trail**: Detailed activity logs for every action taken on a submission.
- **Modern UI**: Built with React, Tailwind CSS, and Shadcn UI for a polished user experience.

## Tech Stack

- **Framework**: Laravel 12 (PHP 8.2+)
- **Frontend**: Inertia.js with React 18
- **Styling**: Tailwind CSS v3 & Shadcn UI
- **Database**: MySQL
- **File Storage**: Google Drive (via `masbug/flysystem-google-drive-ext`)
- **Email**: Resend
- **Type Safety**: TypeScript

## Prerequisites

- **PHP**: 8.2 or higher (with extensions: `fileinfo`, `pdo`, `mbstring`, `openssl`)
- **Node.js**: 20 or higher
- **Composer**: 2.0+
- **pnpm**: 8.0+ (recommended) or npm
- **MySQL**: 8.0+
- **Google Cloud Console Project**: For Google Drive API credentials

## Getting Started

### 1. Clone the Repository

```bash
git clone https://github.com/ramadhafidz/pengajuan-dokumen.git
cd pengajuan-dokumen
```

### 2. Install Backend Dependencies

```bash
composer install
```

### 3. Install Frontend Dependencies

```bash
pnpm install
```

### 4. Environment Setup

Copy the example environment file:

```bash
cp .env.example .env
```

Configure the following variables in your `.env` file:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `APP_URL` | Application URL | `http://localhost:8000` |
| `DB_DATABASE` | Database Name | `pengajuan_dokumen` |
| `DB_USERNAME` | Database User | `root` |
| `DB_PASSWORD` | Database Password | `secret` |
| `FILESYSTEM_DISK` | Default Storage | `google` or `local` |
| `GOOGLE_DRIVE_CLIENT_ID` | Google Client ID | `xxx.apps.googleusercontent.com` |
| `GOOGLE_DRIVE_CLIENT_SECRET` | Google Client Secret | `GOCSPX-xxx` |
| `GOOGLE_DRIVE_REFRESH_TOKEN` | Refresh Token | `1//xxx` |
| `GOOGLE_DRIVE_FOLDER_ID` | Target Drive Folder ID | `1xxx` |

### 5. Database Setup

Create the database (if not exists) and run migrations:

```bash
php artisan key:generate
php artisan migrate --seed
```
*Note: The seeder will create default roles and a Superadmin account.*

### 6. Start Development Server

You can use the helper script to run everything (Server, Vite, Queue) in parallel:

```bash
pnpm run dev:all
```

Or manually:

```bash
# Terminal 1: Laravel Server
php artisan serve

# Terminal 2: Vite Dev Server
pnpm run dev

# Terminal 3: Queue Worker (for file uploads)
php artisan queue:work
```

Open [http://127.0.0.1:8000](http://127.0.0.1:8000) in your browser.

## Architecture Overview

### Directory Structure

```
├── app/
│   ├── Http/Controllers/  # Backend Logic
│   ├── Models/            # Eloquent Models
│   ├── Services/          # Business Logic (FormService, SubmissionService)
│   ├── Jobs/              # Queue Jobs (UploadFileToDrive)
│   └── Policies/          # Authorization Logic
├── resources/
│   ├── js/
│   │   ├── Components/    # Shared React Components
│   │   ├── Pages/         # Inertia Page Views
│   │   └── types/         # TypeScript Definitions
│   └── css/               # Tailwind Styles
├── routes/
│   └── web.php            # Application Routes
└── config/                # Framework Configuration
```

### Key Components

**Inertia.js Integration**
The app treats Laravel as a monolithic API that serves React components. Controllers return `Inertia::render()` responses, passing props directly to the client-side page components.

**Google Drive Integration**
File uploads are handled asynchronously to prevent timeout issues with large files.
1. User uploads file -> Stored temporarily in `storage/app/temp_uploads`.
2. `SubmissionService` dispatches `UploadFileToDrive` job.
3. Queue worker uploads the file to Google Drive and updates the database record with the new path.

### Database Schema (Key Tables)

- `users`: Authenticated users with roles.
- `forms`: Form definitions created by admins.
- `form_fields`: Dynamic fields structure for each form.
- `submissions`: User entries for a specific form.
- `submission_values`: The actual data/answers for each field.
- `submission_approvals`: The approval chain status for a submission.
- `activity_logs`: Audit trail for all actions.

## Available Scripts

| Command | Description |
| :--- | :--- |
| `pnpm run dev` | Start Vite dev server |
| `pnpm run build` | Build frontend assets for production |
| `pnpm run dev:all` | Start all services (Laravel, Vite, Queue) |
| `php artisan test` | Run PHPUnit tests |
| `php artisan migrate:fresh` | Reset database |

## Deployment

### Docker (Recommended)

1. **Build Image**:
   ```bash
   docker build -t pengajuan-dokumen .
   ```

2. **Run Container**:
   Ensure you pass all required environment variables.
   ```bash
   docker run -p 8000:8000 --env-file .env pengajuan-dokumen
   ```

### Manual / VPS

1. Pull latest code.
2. Run `composer install --no-dev --optimize-autoloader`.
3. Run `pnpm install && pnpm run build`.
4. Cache config and routes:
   ```bash
   php artisan config:cache
   php artisan route:cache
   php artisan view:cache
   ```
5. Ensure `storage` and `bootstrap/cache` directories are writable.
6. Set up a Supervisor process to keep `php artisan queue:work` running.

## Troubleshooting

### "File not found" after submission
The file upload to Google Drive happens in the background. If the queue worker is not running (`php artisan queue:work`), the file will remain in temporary storage and won't be accessible via the Google Drive link.

### "Google Drive Token Expired"
If you encounter authentication errors with Google Drive, you may need to regenerate your `GOOGLE_DRIVE_REFRESH_TOKEN` via the Google OAuth Playground.

### Inertia "Page Expired" (419)
This usually means your CSRF token is mismatched. Clear your browser cookies or check that your session configuration is correct in `.env`.
