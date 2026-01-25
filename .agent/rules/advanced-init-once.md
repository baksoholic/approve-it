---
trigger: always_on
---

---
title: Initialize App Once, Not Per Mount
impact: LOW-MEDIUM
impactDescription: avoids duplicate init (WebSockets/Analytics)
tags: initialization, useEffect, app-startup, laravel-echo
---

## Initialize App Once, Not Per Mount

Do not put app-wide initialization (like WebSocket connections or Analytics) inside `useEffect([])` without a guard. React Strict Mode runs effects twice in development.

**Incorrect (connects to Reverb/Echo twice):**

```tsx
function Layout({ children }) {
  useEffect(() => {
    // ❌ Bad: Will create duplicate connections in Dev
    window.Echo.private('App.Models.User.1')
      .listen('Notification', (e) => console.log(e));
  }, [])

  return <main>{children}</main>
}