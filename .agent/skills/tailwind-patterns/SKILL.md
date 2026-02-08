---
name: tailwind-patterns
description: Tailwind CSS v3 best practices, configuration, and patterns for efficient styling in React/Laravel projects.
allowed-tools: Read, Write, Edit, Glob, Grep
---

# Tailwind CSS Patterns (v3)

> Utility-first CSS framework patterns compatible with Tailwind CSS v3.x.

---

## 1. Core Configuration (`tailwind.config.js`)

Unlike v4's CSS-first approach, v3 relies on the JS configuration file.

### Content Configuration
Ensure all template files are scanned to generate utilities:

```javascript
/** @type {import('tailwindcss').Config} */
module.exports = {
  content: [
    './vendor/laravel/framework/src/Illuminate/Pagination/resources/views/*.blade.php',
    './storage/framework/views/*.php',
    './resources/views/**/*.blade.php',
    './resources/js/**/*.tsx',
  ],
  theme: {
    extend: {
      colors: {
        primary: {
            DEFAULT: '#4F46E5', // Example custom color
            50: '#EEF2FF',
        }
      }
    },
  },
  plugins: [
    require('@tailwindcss/forms'),
  ],
};
```

## 2. Utility-First Principles

### Avoid `@apply` (Mostly)
Avoid using `@apply` to recreate standard CSS classes. Use it ONLY for:
1.  Overriding 3rd-party library styles.
2.  Highly reusable, complex component primitives (e.g., specific button base styles) - though React Components are preferred.

**❌ BAD:**
```css
.btn {
  @apply px-4 py-2 bg-blue-500 text-white rounded;
}
```

**✅ GOOD:**
Extract to a React Component instead.
```tsx
function Button({ className, ...props }) {
  return <button className={`px-4 py-2 bg-blue-500 text-white rounded ${className}`} {...props} />
}
```

### Arbitrary Values
Use JIT arbitrary values for one-off styles that don't fit the design system.

```tsx
<div className="top-[117px]">...</div>
<div className="bg-[#bada55]">...</div>
```

---

## 3. Responsive Design

### Mobile-First
Write styles for mobile first, then override for larger screens.

```tsx
// Width is 100% on mobile, 50% on tablet (md), 33% on desktop (lg)
<div className="w-full md:w-1/2 lg:w-1/3">
```

### Breakpoints
- `sm`: 640px
- `md`: 768px
- `lg`: 1024px
- `xl`: 1280px
- `2xl`: 1536px

---

## 4. Dark Mode

Use the `class` strategy for manual toggling (common in Dashboards).

```javascript
// tailwind.config.js
module.exports = {
  darkMode: 'class',
  // ...
}
```

**Usage:**
```tsx
<div className="bg-white dark:bg-gray-900 text-black dark:text-white">
  Content
</div>
```

---

## 5. Composition & Reusability

### `clsx` or `tailwind-merge`
Use these libraries to handle conditional classes and resolve conflicts in props.

```tsx
import { twMerge } from 'tailwind-merge';

function Card({ className, children }) {
  // Merges default p-4 with whatever is passed in className, properly handling conflicts
  return (
    <div className={twMerge("bg-white rounded-lg shadow p-4", className)}>
      {children}
    </div>
  )
}
```

### Group Hover
Style children based on parent hover state.
```tsx
<div className="group card">
    <p className="text-gray-500 group-hover:text-blue-500">
        Highlight me when card is hovered code
    </p>
</div>
```

---

## 6. Official Plugins

Ensure these are installed if used:
- `@tailwindcss/forms`: Resets form styles to be easily overridable.
- `@tailwindcss/typography`: For styling `prose` content (CMS/Markdown).