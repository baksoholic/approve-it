---
trigger: always_on
---

---
title: Optimize Controller Data Loading
impact: CRITICAL
impactDescription: Prevents N+1 queries and heavy initial loads
tags: laravel, eloquent, inertia, performance, eager-loading
---

## Optimize Controller Data Loading

In Laravel Controllers, prevent "Waterfall" issues by using Eager Loading for database relationships and Lazy Evaluation for heavy Inertia props. Do NOT try to use JS `await/Promise` syntax in PHP files.

**Incorrect (N+1 Query & Blocking Heavy Data):**

```php
public function index()
{
    // ❌ BAD: N+1 Query Problem (Waterfall)
    $posts = Post::all(); 
    foreach ($posts as $post) {
        $post->author; // Triggers a new query for every loop!
    }

    // ❌ BAD: Slows down initial page load significantly
    $analytics = Analytics::getHeavyReport(); // Waits 3 seconds...

    return Inertia::render('Dashboard', [
        'posts' => $posts,
        'analytics' => $analytics,
    ]);
}

**Correct (Eager Loading & Lazy Props):**
public function index()
{
    // ✅ GOOD: Eager Loading (1 Query instead of 100)
    $posts = Post::with('author')->get();

    return Inertia::render('Dashboard', [
        'posts' => $posts,
        // ✅ GOOD: Lazy Evaluation (Closure)
        // This data is NOT fetched on initial load. 
        // Frontend must request it specifically or via partial reload.
        'analytics' => fn () => Analytics::getHeavyReport(),
    ]);
}