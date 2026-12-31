<?php

namespace App\Http\Controllers;

use App\Models\Form;
use App\Models\Submission;
use App\Services\GoogleDriveService;
use Illuminate\Http\Request;
use Inertia\Inertia;

class ArchiverController extends Controller
{
    /**
     * Display a listing of all submissions for the archive.
     */
    public function index(Request $request, GoogleDriveService $googleDriveService)
    {
        $search = $request->input('search');
        $status = $request->input('status');
        $formId = $request->input('form_id');
        $date = $request->input('date');
        $archived = $request->input('archived');

        $submissions = Submission::with([
            'user',
            'form',
            'values' => fn ($q) => $q->whereHas('field', fn ($f) => $f->where('type', 'file'))->with('field:id,label,type'),
        ])
            ->when($search, function ($query, $search) {
                $escaped = str_replace(['%', '_'], ['\\%', '\\_'], $search);
                $query->where(function ($q) use ($escaped) {
                    $q->whereHas('user', function ($uq) use ($escaped) {
                        $uq->where('name', 'like', "%{$escaped}%")
                            ->orWhere('email', 'like', "%{$escaped}%");
                    })->orWhere('subject', 'like', "%{$escaped}%");
                });
            })
            ->when($status, function ($query, $status) {
                $query->where('status', $status);
            })
            ->when($formId, function ($query, $formId) {
                $query->where('form_id', $formId);
            })
            ->when($date, function ($query, $date) {
                // Assuming date format YYYY-MM
                $query->where('created_at', 'like', "{$date}%");
            })
            ->when($archived, function ($query, $archived) {
                if ($archived === 'yes') {
                    $query->whereNotNull('archived_at');
                } elseif ($archived === 'no') {
                    $query->whereNull('archived_at');
                }
            })
            ->orderByRaw('archived_at IS NOT NULL ASC')
            ->latest()
            ->paginate(15)
            ->withQueryString();

        $submissions->getCollection()->transform(function (Submission $submission) use ($googleDriveService) {
            $submission->setAttribute('file_links', $googleDriveService->extractFileLinks($submission));
            $submission->unsetRelation('values');

            return $submission;
        });

        $forms = Form::select('id', 'name')->get();
        return Inertia::render('Admin/Archives/Index', [
            'submissions' => $submissions,
            'forms' => $forms,
            'filters' => $request->only(['search', 'status', 'form_id', 'date', 'archived']),
        ]);
    }

    /**
     * Toggle the archived status of a submission.
     */
    public function toggleArchive(Request $request, Submission $submission)
    {
        $submission->update([
            'archived_at' => $submission->archived_at ? null : now(),
        ]);

        return back()->with('success', $submission->archived_at ? 'Submission archived.' : 'Submission unarchived.');
    }
}
