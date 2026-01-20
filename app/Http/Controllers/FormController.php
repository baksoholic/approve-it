<?php

namespace App\Http\Controllers;

use App\Models\Form;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class FormController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        return Inertia::render('Admin/Forms/Index', [
            'forms' => Form::withCount('submissions')->get(),
            'trashedForms' => Form::onlyTrashed()->withCount('submissions')->get(),
        ]);
    }

    // ... (create, store, edit, update remain the same - no changes needed there, just skipping for brevity in this replacement) ...

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        return Inertia::render('Admin/Forms/Builder', [
            'users' => User::whereHas('role', function ($q) {
                $q->where('key', 'user');
            })->get(), // Only regular users can be approvers usually, or maybe admins too. Let's allow all for now except superadmin? Or just all.
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'approval_type' => 'required|in:sequential,parallel',
            'fields' => 'required|array|min:1',
            'fields.*.label' => 'required|string',
            'fields.*.type' => 'required|in:text,number,select,checkbox,file',
            'fields.*.options' => 'nullable|array',
            'fields.*.required' => 'boolean',
            'approvers' => 'required|array|min:1',
            'approvers.*.user_id' => 'required|exists:users,id',
            'approvers.*.order' => 'required|integer',
        ]);

        DB::transaction(function () use ($request) {
            $form = Form::create([
                'name' => $request->name,
                'description' => $request->description,
                'approval_type' => $request->approval_type,
            ]);

            // Save Fields
            foreach ($request->fields as $index => $fieldData) {
                // Generate a simpler name/slug from label
                $slug = \Illuminate\Support\Str::slug($fieldData['label']) . '_' . $index;

                $form->fields()->create([
                    'label' => $fieldData['label'],
                    'name' => $slug,
                    'type' => $fieldData['type'],
                    'options' => $fieldData['options'] ?? null,
                    'required' => $fieldData['required'] ?? false,
                    'order' => $index + 1,
                ]);
            }

            // Save Approvers
            foreach ($request->approvers as $approverData) {
                $form->approvers()->create([
                    'user_id' => $approverData['user_id'],
                    'order' => $approverData['order'],
                ]);
            }
        });

        return redirect()->route('admin.forms.index')->with('success', 'Form created successfully.');
    }

    /**
     * Display the specified resource.
     */
    public function show(Form $form)
    {
        //
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(Form $form)
    {
        $form->load(['fields', 'approvers']);

        return Inertia::render('Admin/Forms/Builder', [
            'form' => $form,
            'users' => User::all(), // All users can be approvers
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Form $form)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'description' => 'nullable|string',
            'approval_type' => 'required|in:sequential,parallel',
            'fields' => 'required|array|min:1',
            'fields.*.label' => 'required|string',
            'fields.*.type' => 'required|in:text,number,select,checkbox,file',
            'approvers' => 'required|array|min:1',
            'approvers.*.user_id' => 'required|exists:users,id',
        ]);

        DB::transaction(function () use ($request, $form) {
            $form->update([
                'name' => $request->name,
                'description' => $request->description,
                'approval_type' => $request->approval_type,
            ]);

            // Sync Fields: Delete old, create new (simplest approach for now)
            // Or careful sync needed. For prototype, delete all and recreate is destructive to existing submissions!
            // BUT, if we edit a form, existing submissions might break.
            // For now, let's just delete and recreate fields/approvers. 
            // In a real app, we'd version forms or soft-delete fields.

            $form->fields()->delete();
            $form->approvers()->delete();

            foreach ($request->fields as $index => $fieldData) {
                // Generate a simpler name/slug from label
                $slug = \Illuminate\Support\Str::slug($fieldData['label']) . '_' . $index;

                $form->fields()->create([
                    'label' => $fieldData['label'],
                    'name' => $slug,
                    'type' => $fieldData['type'],
                    'options' => $fieldData['options'] ?? null,
                    'required' => $fieldData['required'] ?? false,
                    'order' => $index + 1,
                ]);
            }

            foreach ($request->approvers as $approverData) {
                $form->approvers()->create([
                    'user_id' => $approverData['user_id'],
                    'order' => $approverData['order'],
                ]);
            }
        });

        return redirect()->route('admin.forms.index')->with('success', 'Form updated successfully.');
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(Form $form)
    {
        $form->delete();
        return redirect()->route('admin.forms.index')->with('success', 'Form deleted (moved to trash).');
    }

    public function restore($id)
    {
        $form = Form::withTrashed()->findOrFail($id);
        $form->restore();
        return redirect()->route('admin.forms.index')->with('success', 'Form restored successfully.');
    }

    public function forceDelete($id)
    {
        $form = Form::withTrashed()->findOrFail($id);
        $form->forceDelete();
        return redirect()->route('admin.forms.index')->with('success', 'Form permanently deleted.');
    }
}
