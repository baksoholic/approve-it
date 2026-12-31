<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

use Illuminate\Database\Eloquent\MassPrunable;

class Form extends Model
{
    use HasFactory, SoftDeletes, MassPrunable;

    protected $fillable = ['name', 'description', 'approval_type', 'processor_id', 'is_active'];
    protected $casts = [
        'is_active' => 'boolean',
    ];

    /**
     * Get the prunable model query.
     */
    public function prunable()
    {
        return static::where('deleted_at', '<=', now()->subDays(30));
    }

    public function fields()
    {
        return $this->hasMany(FormField::class)->orderBy('order');
    }

    public function approvers()
    {
        return $this->hasMany(FormApprover::class)->orderBy('order');
    }

    public function processor()
    {
        return $this->belongsTo(User::class, 'processor_id');
    }

    public function submissions()
    {
        return $this->hasMany(Submission::class);
    }
}
