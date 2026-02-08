<?php

namespace App\Http\Controllers;

use App\Models\Department;
use App\Models\Document;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Inertia\Inertia;
use Illuminate\Validation\ValidationException;

class DocumentController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index(Request $request)
    {
        $user = $request->user();

        $documents = Document::query()
            ->with(['user', 'unit', 'department'])
            ->when($user->role->key === 'guru', function ($query) use ($user) {
                // Guru only sees own documents
                $query->where('user_id', $user->id);
            })
            ->when($user->role->key === 'kanit', function ($query) use ($user) {
                // Kanit sees documents from their unit
                $query->where('unit_id', $user->unit_id);
            })
            ->when($user->role->key === 'kabid', function ($query) use ($user) {
                // Kabid sees documents for their department
                $query->where('department_id', $user->department_id);
            })
            // Superadmin sees all (no filter)
            ->latest()
            ->get();

        return Inertia::render('Documents/Index', [
            'documents' => $documents,
        ]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        return Inertia::render('Documents/Create', [
            'departments' => Department::all(),
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'title' => 'required|string|max:255',
            'description' => 'required|string',
            'department_id' => 'required|exists:departments,id',
            'file' => 'required|file|mimes:pdf,doc,docx,jpg,png|max:10240', // 10MB max
        ]);

        $user = $request->user();

        // Ensure user has a unit (Guru/Kanit should)
        if (!$user->unit_id) {
            throw ValidationException::withMessages([
                'unit_id' => 'You do not belong to any Unit, so you cannot upload documents.',
            ]);
        }

        $file = $request->file('file');

        // Upload to Google Drive
        // The 'google' disk is configured to use the Google Drive adapter
        // Use storeAs to preserve the original filename as requested
        try {
            $path = $file->storeAs('documents', $file->getClientOriginalName(), 'google');
        } catch (\Exception $e) {
            \Illuminate\Support\Facades\Log::error('DocumentController: Failed to upload file to Google Drive.', [
                'user_id' => $user->id,
                'file_name' => $file->getClientOriginalName(),
                'error' => $e->getMessage()
            ]);
            throw $e;
        }

        // With the Google Drive adapter, the path returned IS usually the ID or path referencable
        // However, we want to store the ID explicitly if possible, or just use the path as the ID
        // The adapter usually returns the file ID as the path for 'put', or we can get metadata.
        // For simplicity with this adapter, the path is often the file ID or path.
        $googleFileId = $path;

        Document::create([
            'user_id' => $user->id,
            'unit_id' => $user->unit_id,
            'department_id' => $request->department_id,
            'title' => $request->title,
            'description' => $request->description,
            'file_path' => $path,
            'google_file_id' => $googleFileId,
            'status' => 'pending',
        ]);

        \Illuminate\Support\Facades\Log::info("Document Submitted Successfully", [
            'document_id' => $document->id ?? 'unknown', // id might not be available if not refreshed, but usually create returns instance
            'user_id' => $user->id,
            'title' => $request->title
        ]);

        return redirect()->route('documents.index')->with('success', 'Document submitted successfully.');
    }
    public function updateStatus(Request $request, Document $document)
    {
        $request->validate([
            'status' => 'required|in:approved,rejected',
        ]);

        $user = $request->user();

        // Check authorization
        if ($user->role->key === 'kanit') {
            // Kanit can only approve/reject documents from their own Unit
            if ($user->unit_id !== $document->unit_id) {
                abort(403, 'Unauthorized. You can only manage documents from your Unit.');
            }
        } elseif ($user->role->key === 'kabid') {
            // Kabid can only approve/reject documents for their Department
            if ($user->department_id !== $document->department_id) {
                abort(403, 'Unauthorized. You can only manage documents for your Department.');
            }
        } elseif ($user->role->key === 'superadmin') {
            // Superadmin implies absolute power, allowing action
            // Or restrict if business logic demands. For now, allow.
        } else {
            // Guru or others cannot approve
            abort(403, 'Unauthorized.');
        }

        $document->update([
            'status' => $request->status,
        ]);

        return back()->with('success', 'Document status updated.');
    }
}
