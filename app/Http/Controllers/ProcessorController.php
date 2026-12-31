<?php

namespace App\Http\Controllers;

use App\Models\Form;
use App\Models\Submission;
use App\Services\GoogleDriveService;
use App\Services\SubmissionService;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Gate;
use Inertia\Inertia;

class ProcessorController extends Controller
{
    public function __construct(
        protected SubmissionService $submissionService,
        protected GoogleDriveService $googleDriveService
    ) {}

    /**
     * Display post-approval submissions assigned for admin processing.
     */
    public function index(Request $request)
    {
        /** @var \App\Models\User $user */
        $user = auth()->user();
        $isSuperAdmin = $user->role?->key === 'superadmin';

        $search = trim((string) $request->input('search', ''));
        $processingStatus = $request->input('processing_status', 'pending');
        $formId = $request->input('form_id');

        $baseQuery = Submission::query()
            ->where(function ($query) {
                $query->where(function ($q) {
                    $q->where('status', 'approved')
                        ->whereNotNull('processing_status');
                })->orWhere(function ($q) {
                    $q->where('status', '!=', 'approved')
                        ->whereHas('form', fn ($f) => $f->whereNotNull('processor_id'));
                });
            })
            ->when(! $isSuperAdmin, function ($query) use ($user) {
                $query->whereHas('form', fn ($f) => $f->where('processor_id', $user->id));
            });

        $counts = [
            'pending' => (clone $baseQuery)->where('status', 'approved')->where('processing_status', 'pending')->count(),
            'completed' => (clone $baseQuery)->where('status', 'approved')->where('processing_status', 'completed')->count(),
            'awaiting_approval' => (clone $baseQuery)->where('status', '!=', 'approved')->count(),
        ];

        $submissions = (clone $baseQuery)
            ->with([
                'user:id,name,email',
                'form:id,name,processor_id',
                'form.processor:id,name',
                'processor:id,name',
                'values' => fn ($q) => $q->whereHas('field', fn ($f) => $f->where('type', 'file'))->with('field:id,label,type'),
            ])
            ->when($processingStatus && $processingStatus !== 'all', function ($query) use ($processingStatus) {
                if ($processingStatus === 'awaiting_approval') {
                    $query->where('status', '!=', 'approved');
                } else {
                    $query->where('status', 'approved')
                        ->where('processing_status', $processingStatus);
                }
            })
            ->when($formId && $formId !== 'all', function ($query) use ($formId) {
                $query->where('form_id', $formId);
            })
            ->when($search !== '', function ($query) use ($search) {
                $escaped = str_replace(['%', '_'], ['\\%', '\\_'], $search);
                $query->where(function ($q) use ($escaped, $search) {
                    $q->where('subject', 'like', "%{$escaped}%")
                        ->orWhereHas('user', function ($uq) use ($escaped) {
                            $uq->where('name', 'like', "%{$escaped}%")
                                ->orWhere('email', 'like', "%{$escaped}%");
                        })
                        ->orWhereHas('form', fn ($fq) => $fq->where('name', 'like', "%{$escaped}%"));

                    if (ctype_digit($search)) {
                        $q->orWhere('id', (int) $search);
                    }
                });
            })
            ->orderByRaw("CASE
                WHEN status = 'approved' AND processing_status = 'pending' THEN 0
                WHEN status != 'approved' THEN 1
                ELSE 2
            END ASC")
            ->latest('updated_at')
            ->paginate(15)
            ->withQueryString();

        $submissions->getCollection()->transform(function (Submission $submission) {
            $submission->setAttribute('file_links', $this->googleDriveService->extractFileLinks($submission));
            $submission->unsetRelation('values');

            return $submission;
        });

        $forms = Form::query()
            ->when(! $isSuperAdmin, fn ($q) => $q->where('processor_id', $user->id))
            ->whereNotNull('processor_id')
            ->select(['id', 'name'])
            ->orderBy('name')
            ->get();

        return Inertia::render('Admin/Processing/Index', [
            'submissions' => $submissions,
            'forms' => $forms,
            'counts' => $counts,
            'filters' => [
                'search' => $search,
                'processing_status' => $processingStatus,
                'form_id' => $formId ? (string) $formId : 'all',
            ],
        ]);
    }

    /**
     * Mark a submission as processed or return it to the submitter.
     */
    public function process(Request $request, Submission $submission)
    {
        $submission->loadMissing('form');
        Gate::authorize('process', $submission);

        $validated = $request->validate([
            'action' => 'required|in:complete,return',
            'note' => 'nullable|string|max:1000|required_if:action,return',
        ], [
            'note.required_if' => 'Alasan pengembalian wajib diisi.',
        ]);

        /** @var \App\Models\User $user */
        $user = auth()->user();
        $this->submissionService->processSubmission(
            $submission,
            $user,
            $validated['action'],
            $validated['note'] ?? null
        );

        $message = $validated['action'] === 'complete'
            ? 'Dokumen telah ditandai selesai diproses.'
            : 'Dokumen dikembalikan ke pemohon untuk revisi.';

        return back()->with('success', $message);
    }
}
