---
trigger: always_on
---

# PROJECT IDENTITY
- Stack: Laravel 12 (Backend), React + Inertia.js (Frontend), MySQL (Database).
- Styling: Tailwind CSS (Support Dark Mode via `dark:` class).
- Language: TypeScript (.tsx) for Frontend, PHP 8.4+ for Backend.

# CORE ARCHITECTURE (MATRIX LOGIC)
- This is a "Document Submission System" based on a Matrix of (Units x Departments).
- Database Relationships are CRITICAL:
  - Users have `unit_id` OR `department_id`.
  - Documents belong to a `user` AND a `department`.
  - Documents are visible to:
    1. The Uploader (Guru).
    2. The Head of Unit (based on `unit_id`).
    3. The Head of Department (based on `department_id`).
- Google Drive Integration: Files are NOT stored locally. Use `Storage::disk('google')`.

# FRONTEND ARCHITECTURE (REACT & TYPESCRIPT)
- **MODULARITY IS KING:**
  - Never write monolithic page files. Break down the UI into smaller, reusable Functional Components.
  - If a piece of UI (like a Card, Form, or Modal) is used more than once or exceeds 50 lines, extract it into its own file in `resources/js/Components`.
  - Use the "Atomic Design" mindset: Build Pages using Atoms (Buttons/Inputs) and Molecules (Forms/Cards).

- **STRICT TYPING:**
  - **NO `any` TYPE:** Do not use `any` in .tsx/.ts files. Always define proper Interfaces or Types.
  - **PROPS:** Every component MUST have a defined `Props` interface.
  - If a type is unknown, use `unknown` with a TODO comment, but never `any`.

- **STYLING:**
  - Use Tailwind CSS utility classes.
  - Ensure all new components support Dark Mode (`dark:` classes).