---
trigger: always_on
---

---
title: Defer Expensive Logic (Early Returns)
impact: HIGH
impactDescription: avoids wasted database queries and processing
tags: php, optimization, controller, logic-flow
---

## Defer Expensive Logic (Early Returns)

Move expensive operations (DB queries, API calls, heavy calculations) into the branches where they're actually used. Always perform cheap checks (validation, existence checks) first.

**Incorrect (Wasted resources if validation fails):**

```php
public function update(Request $request, $id)
{
    // ❌ BAD: Fetches permissions (Expensive DB Query) immediately
    $permissions = Permission::forUser($request->user())->get();

    $post = Post::find($id);

    // If this check fails, the permissions query was wasted!
    if (!$post) {
        return redirect()->back()->with('error', 'Post not found');
    }

    if (!$permissions->contains('edit_posts')) {
        return redirect()->back()->with('error', 'Forbidden');
    }

    $post->update($request->all());
    return redirect()->back();
}

**Correct (Fetches only when needed):**

public function update(Request $request, $id)
{
    // ✅ GOOD: Check the cheap/critical condition first
    $post = Post::find($id);

    if (!$post) {
        return redirect()->back()->with('error', 'Post not found');
    }

    // Now it's safe to run the expensive query
    $permissions = Permission::forUser($request->user())->get();

    if (!$permissions->contains('edit_posts')) {
        return redirect()->back()->with('error', 'Forbidden');
    }

    $post->update($request->all());
    return redirect()->back();
}

This optimization is especially valuable in Laravel Controllers where database connections are the primary bottleneck.