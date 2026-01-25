---
trigger: always_on
---

---
title: Client-Side Parallel Requests
impact: HIGH
impactDescription: faster widget loading
tags: react, axios, async, parallelization
---

## Client-Side Parallel Requests (JavaScript Only)

When fetching auxiliary data on the client-side (e.g., for independent widgets or external APIs not handled by Inertia props), execute them concurrently. 

**Note:** Do NOT apply this to Laravel Controllers (PHP is synchronous).

**Incorrect (sequential execution, slow UI):**

```tsx
// ❌ Bad: User waits 3 seconds total
useEffect(() => {
  const loadData = async () => {
    const weather = await axios.get('/api/weather'); // 1s
    const currency = await axios.get('/api/currency'); // 1s
    const notifs = await axios.get('/api/notifications'); // 1s
    setData({ weather, currency, notifs });
  };
  loadData();
}, []);
```

**Correct (parallel execution, fast UI):**

```tsx
// ✅ Good: User waits only ~1 second (max duration of slowest request)
useEffect(() => {
  const loadData = async () => {
    const [weather, currency, notifs] = await Promise.all([
      axios.get('/api/weather'),
      axios.get('/api/currency'),
      axios.get('/api/notifications')
    ]);
    
    setData({ 
      weather: weather.data, 
      currency: currency.data, 
      notifs: notifs.data 
    });
  };
  loadData();
}, []);
```