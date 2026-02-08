---
name: coding-standards
description: Universal coding standards, best practices, and patterns for fullstack Laravel and React (Inertia) development.
author: affaan-m (modified for Laravel/Inertia)
version: "2.0"
---

# Coding Standards & Best Practices

Universal coding standards tailored for **Laravel 12 (PHP 8.2+)** and **React (TypeScript/Inertia)** stack.

## Code Quality Principles

### 1. Readability First
- Code is read more than written.
- Clear variable and function names.
- Self-documenting code preferred over comments.
- Consistent formatting (Prettier for JS, Pint for PHP).

### 2. KISS (Keep It Simple, Stupid)
- Simplest solution that works.
- Avoid over-engineering.
- No premature optimization.

### 3. DRY (Don't Repeat Yourself)
- Extract common logic into functions/Services.
- Create reusable React components.
- Use Laravel Traits or Base Classes for shared backend logic.

## Frontend Standards (React + Inertia)

### TypeScript Best Practices

```typescript
// ✅ GOOD: Descriptive & Strict Types
interface UserProps {
  user: User; // Defined in types/index.d.ts
  processing: boolean;
}

// ❌ BAD: Any or Vague naming
const x = (d: any) => { ... }
```

### Component Structure

```typescript
// ✅ GOOD: Functional Component with Interface
import { clsx } from 'clsx';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'danger';
}

export default function Button({ className, variant = 'primary', ...props }: ButtonProps) {
  return (
    <button
      className={clsx(
        'px-4 py-2 rounded',
        variant === 'primary' ? 'bg-blue-500' : 'bg-red-500',
        className
      )}
      {...props}
    />
  );
}
```

### State Management (Inertia)

Use Inertia's `useForm` for form handling instead of manual `useState`.

```typescript
// ✅ GOOD: Inertia useForm
import { useForm } from '@inertiajs/react';

const { data, setData, post, processing } = useForm({
  name: '',
  email: '',
});

const submit = (e) => {
  e.preventDefault();
  post(route('users.store'));
};
```

### Naming Conventions
- **Files:** `kebab-case` (e.g., `user-profile.tsx`) or `PascalCase` for Components (`UserProfile.tsx`).
- **Variables/Functions:** `camelCase` (e.g., `handleSubmit`, `isLoading`).
- **Props:** `camelCase`.
- **Database/API Response:** `snake_case` (Laravel default) -> Handle carefully in frontend or use Resources to convert.

## Backend Standards (Laravel 12 / PHP 8.2+)

### PHP Best Practices

```php
// ✅ GOOD: Typed Properties & Return Types
public function calculateTotal(int $quantity, float $price): float 
{
    return $quantity * $price;
}

// ❌ BAD: No Types
public function calculateTotal($quantity, $price) 
{
    return $quantity * $price;
}
```

### Controller Responsibilities
Controllers should handle HTTP format and response. Business logic goes to Services.

```php
// ✅ GOOD: Defers logic to Service
public function store(StoreUserRequest $request, UserService $userService)
{
    $userService->createUser($request->validated());
    return to_route('users.index');
}

// ❌ BAD: Fat Controller
public function store(Request $request)
{
    $request->validate([...]);
    $user = new User;
    $user->name = $request->name;
    // Simple logic is okay, but complex logic belongs in Services
    $user->save();
    
    // Sending emails, etc. in controller...
}
```

### Eloquent & Database

**N+1 Prevention:** Always use eager loading.

```php
// ✅ GOOD: Eager Loading
$posts = Post::with('author')->get();

// ❌ BAD: N+1
$posts = Post::all();
foreach($posts as $post) {
    echo $post->author->name; // Triggers query loop
}
```

**Optimization:**
- Use `select()` to fetch only necessary columns.
- Use `chunk()` or `cursor()` for large datasets.
- Use `DB::transaction()` for multiple related writes.

### Early Returns

```php
// ✅ GOOD: Reducing Nesting
public function update(Request $request, Post $post) 
{
    if ($post->isLocked()) {
        return back()->with('error', 'Locked');
    }

    $post->update($request->validated());
    return back();
}
```

## File Organization

### Laravel Structure
```
app/
├── Http/
│   ├── Controllers/    # Inertia responses
│   ├── Requests/       # Form Verification
│   └── Resources/      # API Transformers (if needed)
├── Models/             # Eloquent Models
├── Services/           # Business Logic
├── Policies/           # Authorization
resources/
├── js/
│   ├── Components/     # Reusable UI
│   ├── Layouts/        # Page Wrappers
│   ├── Pages/          # Inertia Views
│   ├── hooks/          # Custom Hooks
│   ├── types/          # TS Interfaces
│   └── utils/          # Helpers
```

## Performance Patterns

### Backend
- **Queues:** Move email sending, file processing, and heavy calculations to Jobs.
- **Caching:** Use `Cache::remember` for expensive read-heavy queries.

### Frontend
- **Lazy Loading:** Use `React.lazy` or Inertia's `Partial Reloads` for heavy data.
- **Debounce:** Debounce search inputs to save server requests.

---

**Remember**: Code quality is not negotiable. Clear, maintainable code enables rapid development and confident refactoring.