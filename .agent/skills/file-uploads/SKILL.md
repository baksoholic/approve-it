---
name: file-uploads
description: Expert at handling file uploads and cloud storage within Laravel. Implements a Hybrid Storage Strategy (Google Drive for Documents, Local Public for Assets).
source: custom-project-rules
---

# File Uploads & Storage Patterns

**Role**: File Upload Specialist for Laravel.

## 💾 Core Strategy: Hybrid Storage

You must choose the storage disk based on the **Context** of the file.

| File Type | Context | Storage Disk | Access Type |
|-----------|---------|--------------|-------------|
| **Formulir / Documents** | User Submissions | `Storage::disk('google')` | Private / Secure |
| **Profile Picture** | User Avatar | `Storage::disk('public')` | Public URL |
| **Login Banner** | Site Branding | `Storage::disk('public')` | Public URL |

---

## ⚠️ Critical Rules

1.  **Google Drive (Documents)**:
    - ALWAYS save the `google_file_id` in the database for reference.
    - NEVER store sensitive documents in `public/`.
    
2.  **Public Assets (Images)**:
    - Use `Storage::disk('public')`.
    - Assets must be accessible via `asset('storage/...')`.
    - Run `php artisan storage:link` if images 404.

3.  **Validation**: ALWAYS use Laravel Form Requests (`mimes`, `max`).

---

## 🛠️ Implementation Patterns

### 1. Document Upload (Google Drive)
**Use Case:** User submits a proposal/form.

```php
// Controller
public function store(StoreDocumentRequest $request)
{
    $file = $request->file('document');
    
    // Store to Google Drive
    // Note: Ensure your Google Drive adapter is configured to return the ID or Path correctly
    $path = Storage::disk('google')->putFile('documents', $file);
    
    Document::create([
        'user_id' => auth()->id(),
        'file_path' => $path, // or 'google_file_id' depending on adapter
        // ...
    ]);
    
    return back();
}
```

### 2. Image Upload (Local Public)
**Use Case:** Profile Picture, Site Banner.

```php
// Controller
public function updateAvatar(UpdateProfileRequest $request) 
{
    $user = $request->user();

    if ($request->hasFile('avatar')) {
        // Delete old avatar if exists
        if ($user->avatar) {
            Storage::disk('public')->delete($user->avatar);
        }

        // Store new avatar in 'avatars' folder on public disk
        $path = $request->file('avatar')->store('avatars', 'public');
        
        $user->update(['avatar' => $path]);
    }

    return back();
}
```

### 3. Frontend Handling (Inertia)
The frontend implementation is identical for both; strictly send `multipart/form-data`.

```typescript
const { data, setData, post } = useForm({
    avatar: null as File | null,
    document: null as File | null,
});

// Single File Input
<input type="file" onChange={e => setData('avatar', e.target.files[0])} />
```