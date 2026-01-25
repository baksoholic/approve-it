---
trigger: always_on
---

---
title: Parallel External Requests (HTTP Pool)
impact: HIGH
impactDescription: Reduces wait time for external APIs
tags: laravel, http-client, concurrency, pool
---

## Parallel External Requests (HTTP Pool)

When fetching data from multiple external APIs in a Controller, do not run them sequentially. Use Laravel's `Http::pool` to execute requests concurrently.

**Incorrect (Sequential - Waits for A, then B, then C):**

```php
public function checkShipping() 
{
    // Takes 3 seconds total (1s + 1s + 1s)
    $jne = Http::get('[https://api.jne.co.id/cost')-](https://api.jne.co.id/cost')-)>json();
    $pos = Http::get('[https://api.pos.co.id/cost')-](https://api.pos.co.id/cost')-)>json();
    $tiki = Http::get('[https://api.tiki.co.id/cost')-](https://api.tiki.co.id/cost')-)>json();

    return Inertia::render('Shipping', [
        'costs' => compact('jne', 'pos', 'tiki')
    ]);
}
```

**Correct (Parallel - Waits for the slowest one only):**

```php
use Illuminate\Support\Facades\Http;
use Illuminate\Http\Client\Pool;

public function checkShipping() 
{
    // Takes ~1 second total (runs simultaneously)
    $responses = Http::pool(fn (Pool $pool) => [
        $pool->as('jne')->get('[https://api.jne.co.id/cost](https://api.jne.co.id/cost)'),
        $pool->as('pos')->get('[https://api.pos.co.id/cost](https://api.pos.co.id/cost)'),
        $pool->as('tiki')->get('[https://api.tiki.co.id/cost](https://api.tiki.co.id/cost)'),
    ]);

    return Inertia::render('Shipping', [
        'costs' => [
            'jne' => $responses['jne']->json(),
            'pos' => $responses['pos']->json(),
            'tiki' => $responses['tiki']->json(),
        ]
    ]);
}
```