<?php

namespace App\Http\Requests\Auth;

use Illuminate\Auth\Events\Lockout;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\RateLimiter;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

class LoginRequest extends FormRequest
{
    private const MAX_PAIR_ATTEMPTS = 5;

    private const MAX_IP_ATTEMPTS = 20;

    private const MAX_EMAIL_ATTEMPTS = 15;

    /**
     * Determine if the user is authorized to make this request.
     */
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Get the validation rules that apply to the request.
     *
     * @return array<string, \Illuminate\Contracts\Validation\ValidationRule|array<mixed>|string>
     */
    public function rules(): array
    {
        return [
            'email' => ['required', 'string', 'email'],
            'password' => ['required', 'string'],
        ];
    }

    /**
     * Attempt to authenticate the request's credentials.
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    public function authenticate(): void
    {
        $this->ensureIsNotRateLimited();

        if (! Auth::attempt($this->only('email', 'password'), $this->boolean('remember'))) {
            $this->recordFailedAttempt();

            throw ValidationException::withMessages([
                'email' => trans('auth.failed'),
            ]);
        }

        RateLimiter::clear($this->throttleKey());
        RateLimiter::clear($this->strikeKey());
        RateLimiter::clear($this->emailThrottleKey());
    }

    /**
     * Ensure the login request is not rate limited across pair, email, and IP layers.
     *
     * @throws \Illuminate\Validation\ValidationException
     */
    public function ensureIsNotRateLimited(): void
    {
        $limits = [
            [$this->throttleKey(), self::MAX_PAIR_ATTEMPTS, 'pair'],
            [$this->emailThrottleKey(), self::MAX_EMAIL_ATTEMPTS, 'email'],
            [$this->ipThrottleKey(), self::MAX_IP_ATTEMPTS, 'ip'],
        ];

        $blockedSeconds = 0;
        $triggeredLayers = [];

        foreach ($limits as [$key, $maxAttempts, $layer]) {
            if (RateLimiter::tooManyAttempts($key, $maxAttempts)) {
                $triggeredLayers[] = $layer;
                $blockedSeconds = max($blockedSeconds, RateLimiter::availableIn($key));
            }
        }

        if ($blockedSeconds === 0) {
            return;
        }

        event(new Lockout($this));

        Log::warning('Login rate limit triggered', [
            'email' => Str::lower($this->string('email')),
            'ip' => $this->ip(),
            'layers' => $triggeredLayers,
            'retry_after_seconds' => $blockedSeconds,
        ]);

        throw ValidationException::withMessages([
            'email' => trans('auth.throttle', [
                'seconds' => $blockedSeconds,
                'minutes' => ceil($blockedSeconds / 60),
            ]),
        ]);
    }

    /**
     * Get the rate limiting throttle key for the request (email + IP).
     */
    public function throttleKey(): string
    {
        return 'login:pair:'.Str::transliterate(Str::lower($this->string('email'))).'|'.$this->ip();
    }

    private function strikeKey(): string
    {
        return 'login:strikes:'.Str::transliterate(Str::lower($this->string('email'))).'|'.$this->ip();
    }

    private function emailThrottleKey(): string
    {
        return 'login:email:'.Str::transliterate(Str::lower($this->string('email')));
    }

    private function ipThrottleKey(): string
    {
        return 'login:ip:'.$this->ip();
    }

    private function recordFailedAttempt(): void
    {
        RateLimiter::hit($this->strikeKey(), 3600);
        $strikes = RateLimiter::attempts($this->strikeKey());

        $pairDecay = match (true) {
            $strikes >= 11 => 900, // 15 minutes on 3rd+ lockout cycle
            $strikes >= 6 => 300,  // 5 minutes on 2nd lockout cycle
            default => 60,         // 1 minute on 1st lockout cycle
        };

        RateLimiter::hit($this->throttleKey(), $pairDecay);
        RateLimiter::hit($this->emailThrottleKey(), 900);
        RateLimiter::hit($this->ipThrottleKey(), 300);
    }
}
