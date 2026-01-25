---
trigger: always_on
---

---
title: Strategic Deferred Loading (Inertia v2)
impact: HIGH
impactDescription: faster initial paint by streaming data
tags: inertia, deferred-props, suspense, performance
---

## Strategic Deferred Loading (Inertia v2)

Instead of making the user wait for heavy database queries in the Controller, use `Inertia::defer()` to send the page "shell" immediately, and load the data in the background.

**Incorrect (User stares at white screen/progress bar while DB thinks):**

```php
// Laravel Controller
public function dashboard() {
    return Inertia::render('Dashboard', [
        // ❌ Bad: Blocks the entire page load for 3 seconds
        'analytics' => Analytics::getHeavyReport(), 
    ]);
}
```

**Correct (Page loads instantly, data streams in):**

1. Backend (Controller):

```php
// Laravel Controller
public function dashboard() {
    return Inertia::render('Dashboard', [
        // ✅ Good: Sends page immediately, executes query in background
        'analytics' => Inertia::defer(fn() => Analytics::getHeavyReport()),
    ]);
}
```

2. Frontend (React Component): Use the <Deferred> component to handle the loading state (similar to Suspense).

```tsx
import { Deferred } from '@inertiajs/react';
import { Skeleton } from '@/Components/Skeleton';

export default function Dashboard({ analytics }) {
  return (
    <div>
      <h1>Dashboard</h1>
      
      {/* Wrapper UI shows immediately */}
      <div className="card">
        <Deferred data="analytics" fallback={<Skeleton className="h-40" />}>
           <AnalyticsChart data={analytics} />
        </Deferred>
      </div>
    </div>
  );
}
```

Trade-off: Faster initial paint vs layout shift. Use fallback (Skeleton) to minimize visual jump.