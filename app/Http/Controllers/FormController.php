<?php

namespace App\Http\Controllers;

use App\Models\Form;
use App\Models\Submission;
use App\Models\User;
use App\Services\FormService;
use App\Services\GoogleDriveService;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Illuminate\Support\Facades\DB;

class FormController extends Controller
{
    protected $formService;

    public function __construct(FormService $formService)
    {
        $this->formService = $formService;
    }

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
            'processors' => User::whereHas('role', function ($q) {
                $q->where('key', 'processor');
            })->get(['id', 'name', 'email']),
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
            'processor_id' => [
                'nullable',
                'exists:users,id',
                function ($attribute, $value, $fail) {
                    if ($value && ! User::whereKey($value)->whereHas('role', fn ($q) => $q->where('key', 'processor'))->exists()) {
                        $fail('Selected processor must have the Processor role.');
                    }
                },
            ],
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
                'processor_id' => $request->processor_id ?: null,
            ]);

            // Use Service to sync fields and approvers
            $this->formService->syncFields($form, $request->fields);
            $this->formService->syncApprovers($form, $request->approvers);
        });

        return redirect()->route('admin.forms.index')->with('success', 'Form created successfully.');
    }

    /**
     * Display submissions for the specified form.
     */
    public function submissions(\Illuminate\Http\Request $request, Form $form, GoogleDriveService $googleDriveService)
    {
        $search = $request->input('search');

        $submissions = $form->submissions()
            ->with([
                'user',
                'approvals.user',
                'values' => fn ($q) => $q->whereHas('field', fn ($f) => $f->where('type', 'file'))->with('field:id,label,type'),
            ])
            ->when($search, function ($query) use ($search) {
                $escaped = str_replace(['%', '_'], ['\\%', '\\_'], $search);
                $query->where(function ($q) use ($escaped) {
                    $q->whereHas('user', function ($uq) use ($escaped) {
                        $uq->where('name', 'like', "%{$escaped}%")
                            ->orWhere('email', 'like', "%{$escaped}%");
                    })
                        ->orWhere('subject', 'like', "%{$escaped}%");
                });
            })
            ->latest()
            ->paginate(10)
            ->withQueryString();

        $submissions->getCollection()->transform(function (Submission $submission) use ($googleDriveService) {
            $submission->setAttribute('file_links', $googleDriveService->extractFileLinks($submission));
            $submission->unsetRelation('values');

            return $submission;
        });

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
            'processors' => User::whereHas('role', function ($q) {
                $q->where('key', 'processor');
            })->get(['id', 'name', 'email']),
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
            'processor_id' => [
                'nullable',
                'exists:users,id',
                function ($attribute, $value, $fail) {
                    if ($value && ! User::whereKey($value)->whereHas('role', fn ($q) => $q->where('key', 'processor'))->exists()) {
                        $fail('Selected processor must have the Processor role.');
                    }
                },
            ],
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
                'processor_id' => $request->processor_id ?: null,
            ]);

            // Use Service to sync fields and approvers
            $this->formService->syncFields($form, $request->fields);
            $this->formService->syncApprovers($form, $request->approvers);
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
