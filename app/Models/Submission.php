<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;

class Submission extends Model
{
    use HasFactory;

    protected $fillable = [
        'form_id',
        'user_id',
        'data',
        'status',
        'processing_status',
        'processed_by',
        'processed_at',
        'processing_note',
        'subject',
        'archived_at',
    ];

    protected $casts = [
        'data' => 'array',
        'archived_at' => 'datetime',
        'processed_at' => 'datetime',
    ];

    public function form()
    {
        return $this->belongsTo(Form::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function processor()
    {
        return $this->belongsTo(User::class, 'processed_by');
    }

    public function values()
    {
        return $this->hasMany(SubmissionValue::class);
    }

    public function approvals()
    {
        return $this->hasMany(SubmissionApproval::class);
    }

    public function logs()
    {
        return $this->morphMany(ActivityLog::class, 'subject');
    }
}
