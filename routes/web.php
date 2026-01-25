<?php

use App\Http\Controllers\ProfileController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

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
    Route::patch('/submissions/{submission}/status', [\App\Http\Controllers\SubmissionController::class, 'updateStatus'])->name('submissions.update-status');
    Route::get('/submissions/{submission}/view/{value}/{filename?}', [\App\Http\Controllers\SubmissionController::class, 'viewFile'])->name('submissions.view');
    Route::get('/submissions/{submission}/download/{value}', [\App\Http\Controllers\SubmissionController::class, 'downloadFile'])->name('submissions.download');
});

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    // Superadmin Routes
    Route::middleware(['role:superadmin'])->prefix('admin')->name('admin.')->group(function () {
        Route::resource('users', \App\Http\Controllers\UserController::class);
        Route::patch('forms/{id}/restore', [\App\Http\Controllers\FormController::class, 'restore'])->name('forms.restore');
        Route::delete('forms/{id}/force-delete', [\App\Http\Controllers\FormController::class, 'forceDelete'])->name('forms.force-delete');
        Route::patch('forms/{form}/toggle-status', [\App\Http\Controllers\FormController::class, 'toggleStatus'])->name('forms.toggle-status');
        Route::get('forms/{form}/submissions', [\App\Http\Controllers\FormController::class, 'submissions'])->name('forms.submissions');
        Route::resource('forms', \App\Http\Controllers\FormController::class);
        Route::get('/settings', [\App\Http\Controllers\SettingsController::class, 'index'])->name('settings.index');
        Route::post('/settings', [\App\Http\Controllers\SettingsController::class, 'update'])->name('settings.update');
        Route::post('/settings/assets', [\App\Http\Controllers\SettingsController::class, 'storeAsset'])->name('settings.store-asset');
        Route::delete('/settings/assets/{id}', [\App\Http\Controllers\SettingsController::class, 'destroyAsset'])->name('settings.destroy-asset');
        Route::inertia('/docs/google-drive', 'Docs/GoogleDrive')->name('docs.google-drive');
    });
});

require __DIR__ . '/auth.php';
