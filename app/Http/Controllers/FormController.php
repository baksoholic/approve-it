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
        $defaultName = $this->generateDefaultName();

        return Inertia::render('Admin/Forms/Builder', [
            'users' => User::whereHas('role', function ($q) {
                $q->where('key', 'user');
            })->get(),
            'defaultName' => $defaultName,
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'name' => 'nullable|string|max:255|unique:forms,name',
            'description' => 'nullable|string',
            'approval_type' => 'required|in:sequential,parallel',
            'fields' => 'required|array|min:1',
            'fields.*.label' => 'required|string',
            'fields.*.type' => 'required|in:text,number,checkbox,file,url,date,textarea,email,phone,datetime,daterange',
            'fields.*.options' => 'nullable|array',
            'fields.*.required' => 'boolean',
            'fields.*.multipleSelection' => 'nullable|boolean',
            'fields.*.selectionType' => 'nullable|in:unlimited,exact,range',
            'fields.*.exactNumber' => 'nullable|integer|min:1',
            'fields.*.rangeMin' => 'nullable|integer|min:0',
            'fields.*.rangeMax' => 'nullable|integer|min:1',
            'fields.*.randomize' => 'nullable|boolean',
            'fields.*.hasOtherOption' => 'nullable|boolean',
            'fields.*.minLength' => 'nullable|integer|min:0',
            'fields.*.maxLength' => 'nullable|integer|min:1',
            'fields.*.minNumber' => 'nullable|numeric',
            'fields.*.maxNumber' => 'nullable|numeric',
            'fields.*.showTime' => 'nullable|boolean',
            'fields.*.dateFormat' => 'nullable|string',
            'approvers' => 'required|array|min:1',
            'approvers.*.user_id' => 'required|exists:users,id',
            'approvers.*.order' => 'required|integer',
        ], [
            'name.unique' => 'Form with name "' . $request->name . '" already exists. Please choose a different name.',
        ]);

        $name = $request->name;
        if (empty($name)) {
            $name = $this->generateDefaultName();
        }

        DB::transaction(function () use ($request, $name) {
            $form = Form::create([
                'name' => $name,
                'description' => $request->description,
                'approval_type' => $request->approval_type,
            ]);

            // Save Fields
            foreach ($request->fields as $index => $fieldData) {
                // Generate a simpler name/slug from label
                $slug = \Illuminate\Support\Str::slug($fieldData['label']) . '_' . $index;

                // Extract settings
                $settings = [
                    'multipleSelection' => $fieldData['multipleSelection'] ?? null,
                    'selectionType' => $fieldData['selectionType'] ?? null,
                    'exactNumber' => $fieldData['exactNumber'] ?? null,
                    'rangeMin' => $fieldData['rangeMin'] ?? null,
                    'rangeMax' => $fieldData['rangeMax'] ?? null,
                    'randomize' => $fieldData['randomize'] ?? null,
                    'hasOtherOption' => $fieldData['hasOtherOption'] ?? null,
                    'minLength' => $fieldData['minLength'] ?? null,
                    'maxLength' => $fieldData['maxLength'] ?? null,
                    'minNumber' => $fieldData['minNumber'] ?? null,
                    'maxNumber' => $fieldData['maxNumber'] ?? null,
                    'showTime' => $fieldData['showTime'] ?? null,
                    'dateFormat' => $fieldData['dateFormat'] ?? null,
                ];

                // Remove null values to keep JSON clean
                $settings = array_filter($settings, fn($value) => !is_null($value));

                $form->fields()->create([
                    'label' => $fieldData['label'],
                    'name' => $slug,
                    'type' => $fieldData['type'],
                    'options' => $fieldData['options'] ?? null,
                    'required' => $fieldData['required'] ?? false,
                    'order' => $index + 1,
                    'settings' => !empty($settings) ? $settings : null,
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
     * Display submissions for the specified form.
     */
    public function submissions(\Illuminate\Http\Request $request, Form $form)
    {
        $search = $request->input('search');

        $submissions = $form->submissions()
            ->with(['user', 'approvals.user'])
            ->when($search, function ($query) use ($search) {
                $query->where(function ($q) use ($search) {
                    $q->whereHas('user', function ($uq) use ($search) {
                        $uq->where('name', 'like', "%{$search}%")
                            ->orWhere('email', 'like', "%{$search}%");
                    })
                        ->orWhere('subject', 'like', "%{$search}%");
                });
            })
            ->latest()
            ->paginate(10)
            ->withQueryString();

        return Inertia::render('Admin/Forms/Submissions', [
            'form' => $form,
            'submissions' => $submissions,
            'filters' => $request->only(['search']),
        ]);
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
        $form->load(['fields', 'approvers.user']);

        $form->load(['fields', 'approvers.user']);

        // Convert to array and merge settings manually to ensure they persist through JSON serialization
        $formData = $form->toArray();
        $formData['fields'] = $form->fields->map(function ($field) {
            $fieldArray = $field->toArray();
            if (!empty($field->settings)) {
                return array_merge($fieldArray, $field->settings);
            }
            return $fieldArray;
        })->all();

        return Inertia::render('Admin/Forms/Builder', [
            'form' => $formData,
            'users' => User::whereDoesntHave('role', function ($query) {
                $query->where('name', 'admin');
            })->get(['id', 'name', 'email']), // Filter admins if needed
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, Form $form)
    {
        $request->validate([
            'name' => 'nullable|string|max:255|unique:forms,name,' . $form->id,
            'description' => 'nullable|string',
            'approval_type' => 'required|in:sequential,parallel',
            'fields' => 'required|array|min:1',
            'fields.*.label' => 'required|string',
            'fields.*.type' => 'required|in:text,number,checkbox,file,url,date,textarea,email,phone,datetime,daterange',
            'fields.*.options' => 'nullable|array',
            'fields.*.required' => 'boolean',
            'fields.*.multipleSelection' => 'nullable|boolean',
            'fields.*.selectionType' => 'nullable|in:unlimited,exact,range',
            'fields.*.exactNumber' => 'nullable|integer|min:1',
            'fields.*.rangeMin' => 'nullable|integer|min:0',
            'fields.*.rangeMax' => 'nullable|integer|min:1',
            'fields.*.randomize' => 'nullable|boolean',
            'fields.*.hasOtherOption' => 'nullable|boolean',
            'fields.*.minLength' => 'nullable|integer|min:0',
            'fields.*.maxLength' => 'nullable|integer|min:1',
            'fields.*.minNumber' => 'nullable|numeric',
            'fields.*.maxNumber' => 'nullable|numeric',
            'fields.*.showTime' => 'nullable|boolean',
            'fields.*.dateFormat' => 'nullable|string',
            'approvers' => 'required|array|min:1',
            'approvers.*.user_id' => 'required|exists:users,id',
        ], [
            'name.unique' => 'Form with name "' . $request->name . '" already exists. Please choose a different name.',
        ]);

        $name = $request->name;
        if (empty($name)) {
            $name = $this->generateDefaultName();
        }

        DB::transaction(function () use ($request, $form, $name) {
            $form->update([
                'name' => $name,
                'description' => $request->description,
                'approval_type' => $request->approval_type,
            ]);

            // --- Synchronize Fields ---
            $incomingFields = $request->fields;
            $existingFieldIds = $form->fields()->pluck('id')->toArray();
            $processedFieldIds = [];

            foreach ($incomingFields as $index => $fieldData) {
                // Determine if it's an existing field
                $fieldId = isset($fieldData['id']) && is_numeric($fieldData['id']) ? (int) $fieldData['id'] : null;

                // Extract settings
                $settings = [
                    'multipleSelection' => filter_var($fieldData['multipleSelection'] ?? false, FILTER_VALIDATE_BOOLEAN),
                    'selectionType' => $fieldData['selectionType'] ?? 'unlimited',
                    'exactNumber' => isset($fieldData['exactNumber']) ? (int) $fieldData['exactNumber'] : null,
                    'rangeMin' => isset($fieldData['rangeMin']) ? (int) $fieldData['rangeMin'] : null,
                    'rangeMax' => isset($fieldData['rangeMax']) ? (int) $fieldData['rangeMax'] : null,
                    'randomize' => filter_var($fieldData['randomize'] ?? false, FILTER_VALIDATE_BOOLEAN),
                    'hasOtherOption' => filter_var($fieldData['hasOtherOption'] ?? false, FILTER_VALIDATE_BOOLEAN),
                    'minLength' => isset($fieldData['minLength']) ? (int) $fieldData['minLength'] : null,
                    'maxLength' => isset($fieldData['maxLength']) ? (int) $fieldData['maxLength'] : null,
                    'minNumber' => isset($fieldData['minNumber']) ? (float) $fieldData['minNumber'] : null,
                    'maxNumber' => isset($fieldData['maxNumber']) ? (float) $fieldData['maxNumber'] : null,
                    'showTime' => filter_var($fieldData['showTime'] ?? false, FILTER_VALIDATE_BOOLEAN),
                    'dateFormat' => $fieldData['dateFormat'] ?? null,
                ];
                $settings = array_filter($settings, fn($value) => !is_null($value));

                $fieldPayload = [
                    'label' => $fieldData['label'],
                    'type' => $fieldData['type'],
                    'options' => $fieldData['options'] ?? null,
                    'required' => $fieldData['required'] ?? false,
                    'order' => $index + 1,
                    'settings' => !empty($settings) ? $settings : null,
                ];

                if ($fieldId && in_array($fieldId, $existingFieldIds)) {
                    // Update existing
                    $form->fields()->where('id', $fieldId)->update($fieldPayload);
                    $processedFieldIds[] = $fieldId;
                } else {
                    // Create new
                    // Generate a simpler name/slug from label
                    $fieldPayload['name'] = \Illuminate\Support\Str::slug($fieldData['label']) . '_' . $index . '_' . time();
                    $newField = $form->fields()->create($fieldPayload);
                    $processedFieldIds[] = $newField->id;
                }
            }

            // Delete fields not in the request
            $form->fields()->whereNotIn('id', $processedFieldIds)->delete();

            // --- Synchronize Approvers ---
            $incomingApprovers = $request->approvers;
            $existingApproverIds = $form->approvers()->pluck('id')->toArray();
            $processedApproverIds = [];

            foreach ($incomingApprovers as $index => $approverData) {
                // Note: Frontend might not pass 'id' for approvers if not handled, 
                // but let's assume we want to preserve order/settings if possible.
                // For approvers, simple sync by user_id and order might be safer if ID is missing.
                $approverId = isset($approverData['id']) && is_numeric($approverData['id']) ? (int) $approverData['id'] : null;

                $approverPayload = [
                    'user_id' => $approverData['user_id'],
                    'order' => $approverData['order'] ?? ($index + 1),
                ];

                if ($approverId && in_array($approverId, $existingApproverIds)) {
                    $form->approvers()->where('id', $approverId)->update($approverPayload);
                    $processedApproverIds[] = $approverId;
                } else {
                    $newApprover = $form->approvers()->create($approverPayload);
                    $processedApproverIds[] = $newApprover->id;
                }
            }

            // Delete approvers not in the request
            $form->approvers()->whereNotIn('id', $processedApproverIds)->delete();
        });

        return redirect()->route('admin.forms.index')->with('success', 'Form updated successfully.');
    }

    private function generateDefaultName()
    {
        $prefix = 'Untitled Form';
        // Check for existing forms with "Untitled Form X"
        $forms = Form::where('name', 'like', "$prefix%")->pluck('name');

        $maxNumber = 0;

        foreach ($forms as $name) {
            if ($name === $prefix) {
                $maxNumber = max($maxNumber, 1); // "Untitled Form" counts as 1 effectively if we want next to be 2
            } elseif (preg_match('/^Untitled Form (\d+)$/', $name, $matches)) {
                $maxNumber = max($maxNumber, (int) $matches[1]);
            }
        }

        return $prefix . ' ' . ($maxNumber + 1);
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

    public function toggleStatus(Form $form)
    {
        $form->update([
            'is_active' => !$form->is_active
        ]);

        return redirect()->back()->with('success', 'Form status updated.');
    }
}
