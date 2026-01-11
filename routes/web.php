<?php

use App\Http\Controllers\ProfileController;
use Illuminate\Foundation\Application;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

Route::get('/', function () {
    return redirect()->route('login');
});

Route::get('/dashboard', function () {
    return Inertia::render('Dashboard');
})->middleware(['auth', 'verified'])->name('dashboard');

Route::middleware('auth')->group(function () {
    Route::get('/profile', [ProfileController::class, 'edit'])->name('profile.edit');
    Route::patch('/profile', [ProfileController::class, 'update'])->name('profile.update');
    Route::delete('/profile', [ProfileController::class, 'destroy'])->name('profile.destroy');

    Route::patch('/documents/{document}/status', [\App\Http\Controllers\DocumentController::class, 'updateStatus'])->name('documents.update-status');
    Route::resource('documents', \App\Http\Controllers\DocumentController::class)->only(['index', 'create', 'store', 'show']);

    Route::middleware(['role:superadmin'])->group(function () {
        Route::resource('departments', \App\Http\Controllers\DepartmentController::class);
        Route::resource('units', \App\Http\Controllers\UnitController::class);
        Route::resource('users', \App\Http\Controllers\UserController::class);
        Route::get('/organization', [\App\Http\Controllers\OrganizationController::class, 'index'])->name('organization.index');
        Route::get('/settings', [\App\Http\Controllers\SettingsController::class, 'index'])->name('settings.index');
        Route::patch('/settings', [\App\Http\Controllers\SettingsController::class, 'update'])->name('settings.update');
    });
});

require __DIR__ . '/auth.php';
