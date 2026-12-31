<?php

namespace App\Http\Controllers;

use App\Models\Role;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\Rules;
use Inertia\Inertia;
use Illuminate\Support\Facades\Log;

class UserController extends Controller
{
    /**
     * Display a listing of the resource.
     */
    public function index()
    {
        $users = User::with(['role'])->latest()->get();
        return Inertia::render('Users/Index', [
            'users' => $users
        ]);
    }

    /**
     * Show the form for creating a new resource.
     */
    public function create()
    {
        return Inertia::render('Users/Create', [
            'roles' => Role::all(),
        ]);
    }

    /**
     * Store a newly created resource in storage.
     */
    public function store(Request $request)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|lowercase|email|max:255|unique:' . User::class,
            'password' => ['required', 'confirmed', Rules\Password::defaults()],
            'role_id' => 'required|exists:roles,id',
        ]);

        try {
            $user = new User();
            $user->name = $request->name;
            $user->email = $request->email;
            $user->password = Hash::make($request->password);
            $user->role_id = $request->role_id;
            $user->save();

            event(new Registered($user));

            Log::info('User Created', ['admin_id' => auth()->id(), 'user_id' => $user->id, 'role_id' => $user->role_id]);

            return redirect()->route('admin.users.index')->with('success', 'User created successfully.');
        } catch (\Exception $e) {
            Log::error('User Creation Failed', ['error' => $e->getMessage()]);
            return back()->with('error', 'Failed to create user. Please try again.');
        }
    }

    /**
     * Show the form for editing the specified resource.
     */
    public function edit(User $user)
    {
        return Inertia::render('Users/Edit', [
            'user' => $user->load(['role']),
            'roles' => Role::all(),
        ]);
    }

    /**
     * Update the specified resource in storage.
     */
    public function update(Request $request, User $user)
    {
        $request->validate([
            'name' => 'required|string|max:255',
            'email' => 'required|string|lowercase|email|max:255|unique:' . User::class . ',email,' . $user->id,
            'role_id' => 'required|exists:roles,id',
            'password' => ['nullable', 'confirmed', Rules\Password::defaults()],
        ]);

        $newRole = Role::find($request->role_id);
        $isCurrentlySuperAdmin = $user->role?->key === 'superadmin';
        if ($isCurrentlySuperAdmin && $newRole?->key !== 'superadmin') {
            $otherSuperAdminsCount = User::where('id', '!=', $user->id)
                ->whereHas('role', fn ($q) => $q->where('key', 'superadmin'))
                ->count();

            if ($otherSuperAdminsCount === 0) {
                return back()->with('error', 'Cannot downgrade the last remaining Superadmin.');
            }
        }

        try {
            $user->name = $request->name;
            $user->email = $request->email;
            $user->role_id = $request->role_id;

            if ($request->filled('password')) {
                $user->password = Hash::make($request->password);
            }

            $user->save();

            Log::info('User Updated', ['admin_id' => auth()->id(), 'user_id' => $user->id, 'updated_fields' => $request->keys()]);

            return redirect()->route('admin.users.index')->with('success', 'User updated successfully.');
        } catch (\Exception $e) {
            Log::error('User Update Failed', ['user_id' => $user->id, 'error' => $e->getMessage()]);
            return back()->with('error', 'Failed to update user.');
        }
    }

    /**
     * Remove the specified resource from storage.
     */
    public function destroy(User $user)
    {
        if ($user->id === auth()->id()) {
            return back()->with('error', 'You cannot delete yourself.');
        }

        if ($user->role?->key === 'superadmin') {
            $otherSuperAdminsCount = User::where('id', '!=', $user->id)
                ->whereHas('role', fn ($q) => $q->where('key', 'superadmin'))
                ->count();

            if ($otherSuperAdminsCount === 0) {
                return back()->with('error', 'Cannot delete the last remaining Superadmin.');
            }
        }

        try {
            $user->delete();
            Log::info('User Deleted', ['admin_id' => auth()->id(), 'user_id' => $user->id]);
            return redirect()->route('admin.users.index')->with('success', 'User deleted successfully.');
        } catch (\Exception $e) {
            Log::error('User Deletion Failed', ['user_id' => $user->id, 'error' => $e->getMessage()]);
            return back()->with('error', 'Failed to delete user.');
        }
    }
}
