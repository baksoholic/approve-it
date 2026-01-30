<?php

namespace App\Http\Controllers\Auth;

use App\Http\Controllers\Controller;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;

class BrowserSessionController extends Controller
{
    /**
     * Logout from other browser sessions.
     */
    public function destroy(Request $request): RedirectResponse
    {
        $request->validate([
            'password' => 'required',
        ]);

        if (!Hash::check($request->password, $request->user()->password)) {
            throw ValidationException::withMessages([
                'password' => [__('The provided password does not match our records.')],
            ]);
        }

        Auth::logoutOtherDevices($request->password);

        // For database driver, Auth::logoutOtherDevices might only update the password hash
        // which makes other sessions invalid on their next request via AuthenticateSession middleware.
        // However, since we want to clear the list visually, we should also delete them from DB.

        if (config('session.driver') === 'database') {
            DB::table('sessions')
                ->where('user_id', $request->user()->getAuthIdentifier())
                ->where('id', '!=', $request->session()->getId())
                ->delete();
        }

        return back()->with('status', 'browser-sessions-logged-out');
    }
}
