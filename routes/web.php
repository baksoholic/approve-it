<?php

use App\Http\Controllers\ProfileController;
use Illuminate\Support\Facades\Route;

Route::get('/', function () {
    return redirect()->route('login');
});

// User Dashboard & Submissions
Route::middleware(['auth', 'verified'])->group(function () {
    Route::get('/dashboard', [\App\Http\Controllers\DashboardController::class, 'index'])->name('dashboard');
    Route::get('/forms', [\App\Http\Controllers\SubmissionController::class, 'index'])->name('user.forms.index');

    Route::get('/forms/{form}', [\App\Http\Controllers\SubmissionController::class, 'create'])->name('forms.show');
    Route::post('/forms/{form}', [\App\Http\Controllers\SubmissionController::class, 'store'])->name('forms.store');

    Route::get('/submissions/{submission}', [\App\Http\Controllers\SubmissionController::class, 'show'])->name('submissions.show');
    Route::get('/submissions/{submission}/edit', [\App\Http\Controllers\SubmissionController::class, 'edit'])->name('submissions.edit');
    Route::put('/submissions/{submission}', [\App\Http\Controllers\SubmissionController::class, 'update'])->name('submissions.update');
    Route::patch('/submissions/{submission}/status', [\App\Http\Controllers\SubmissionController::class, 'updateStatus'])->name('submissions.update-status');
    Route::patch('/submissions/{submission}/approvals/{approval}/revert', [\App\Http\Controllers\SubmissionController::class, 'revertApproval'])->name('submissions.revert-approval');
    Route::post('/submissions/{submission}/process', [\App\Http\Controllers\ProcessorController::class, 'process'])->name('submissions.process');
    Route::get('/submissions/{submission}/view/{value}/{filename?}', [\App\Http\Controllers\SubmissionController::class, 'viewFile'])->name('submissions.view');
    Route::get('/submissions/{submission}/download/{value}', [\App\Http\Controllers\SubmissionController::class, 'downloadFile'])->name('submissions.download');

    // Notifications
    Route::get('/notifications/poll', [\App\Http\Controllers\NotificationController::class, 'poll'])
        ->middleware('throttle:10,1')
        ->name('notifications.poll');
    Route::post('/notifications/mark-read', [\App\Http\Controllers\NotificationController::class, 'markAllAsRead'])->name('notifications.read-all');
    Route::get('/notifications/{id}/read', [\App\Http\Controllers\NotificationController::class, 'readAndRedirect'])->name('notifications.read');
    Route::delete('/notifications/clear-all', [\App\Http\Controllers\NotificationController::class, 'clearAll'])->name('notifications.clear-all');
    Route::delete('/notifications/{id}', [\App\Http\Controllers\NotificationController::class, 'clear'])->name('notifications.clear');
});

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    // OTP Verification (rate limited)
    Route::post('/otp/send', [\App\Http\Controllers\OtpController::class, 'send'])
        ->middleware('throttle:5,1') // 5 requests per minute
        ->name('otp.send');
    Route::post('/otp/verify', [\App\Http\Controllers\OtpController::class, 'verify'])
        ->middleware('throttle:5,1')
        ->name('otp.verify');

    // Browser Sessions
    Route::delete('/user/other-browser-sessions', [\App\Http\Controllers\Auth\BrowserSessionController::class, 'destroy'])
        ->name('other-browser-sessions.destroy');

    // Shared Admin Routes (Superadmin & Archiver)
    Route::middleware(['role:superadmin,archiver'])->prefix('admin')->name('admin.')->group(function () {
        Route::get('forms', [\App\Http\Controllers\FormController::class, 'index'])->name('forms.index');
        Route::get('forms/{form}/submissions', [\App\Http\Controllers\FormController::class, 'submissions'])->name('forms.submissions');

        // Archives
        Route::get('archives', [\App\Http\Controllers\ArchiverController::class, 'index'])->name('archives.index');
        Route::patch('archives/{submission}/toggle', [\App\Http\Controllers\ArchiverController::class, 'toggleArchive'])->name('archives.toggle');
    });

    // Post-Approval Processing Routes (Superadmin & Processor)
    Route::middleware(['role:superadmin,processor'])->prefix('admin')->name('admin.')->group(function () {
        Route::get('processing', [\App\Http\Controllers\ProcessorController::class, 'index'])->name('processing.index');
    });

    // Superadmin Only Routes
    Route::middleware(['role:superadmin'])->prefix('admin')->name('admin.')->group(function () {
        Route::post('submissions/{submission}/force-complete', [\App\Http\Controllers\SubmissionController::class, 'forceComplete'])->name('submissions.force-complete');
        Route::post('submissions/bulk-force-complete', [\App\Http\Controllers\SubmissionController::class, 'bulkForceComplete'])->name('submissions.bulk-force-complete');
        Route::post('submissions/bulk-delete', [\App\Http\Controllers\SubmissionController::class, 'bulkDestroy'])->name('submissions.bulk-delete');
        Route::delete('submissions/{submission}', [\App\Http\Controllers\SubmissionController::class, 'destroy'])->name('submissions.destroy');
        Route::post('dashboard/approver-metrics/{user}/exclude', [\App\Http\Controllers\DashboardController::class, 'excludeApproverMetric'])->name('dashboard.approvers.exclude');
        Route::delete('dashboard/approver-metrics/{user}/restore', [\App\Http\Controllers\DashboardController::class, 'restoreApproverMetric'])->name('dashboard.approvers.restore');

        Route::resource('users', \App\Http\Controllers\UserController::class);

        // Forms Management (Write access)
        Route::get('forms/create', [\App\Http\Controllers\FormController::class, 'create'])->name('forms.create');
        Route::post('forms', [\App\Http\Controllers\FormController::class, 'store'])->name('forms.store');
        Route::get('forms/{form}/edit', [\App\Http\Controllers\FormController::class, 'edit'])->name('forms.edit');
        Route::put('forms/{form}', [\App\Http\Controllers\FormController::class, 'update'])->name('forms.update');
        Route::patch('forms/{form}', [\App\Http\Controllers\FormController::class, 'update'])->name('forms.update.patch');
        Route::delete('forms/{form}', [\App\Http\Controllers\FormController::class, 'destroy'])->name('forms.destroy');

        Route::patch('forms/{id}/restore', [\App\Http\Controllers\FormController::class, 'restore'])->name('forms.restore');
        Route::delete('forms/{id}/force-delete', [\App\Http\Controllers\FormController::class, 'forceDelete'])->name('forms.force-delete');
        Route::patch('forms/{form}/toggle-status', [\App\Http\Controllers\FormController::class, 'toggleStatus'])->name('forms.toggle-status');

        Route::get('/settings', [\App\Http\Controllers\SettingsController::class, 'index'])->name('settings.index');
        Route::post('/settings', [\App\Http\Controllers\SettingsController::class, 'update'])->name('settings.update');
        Route::post('/settings/test-smtp', [\App\Http\Controllers\SettingsController::class, 'testSmtp'])->name('settings.test-smtp');
        Route::post('/settings/assets', [\App\Http\Controllers\SettingsController::class, 'storeAsset'])->name('settings.store-asset');
        Route::delete('/settings/assets/{id}', [\App\Http\Controllers\SettingsController::class, 'destroyAsset'])->name('settings.destroy-asset');
        Route::inertia('/docs/google-drive', 'Docs/GoogleDrive')->name('docs.google-drive');
    });
});

require __DIR__.'/auth.php';
