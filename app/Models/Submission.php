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
        'status',
        'current_step',
    ];

    protected $casts = [
        'current_step' => 'integer',
        'values' => 'array', // Assuming values might need casting if JSON? No, values are in separate table.
    ];

    public function form()
    {
        return $this->belongsTo(Form::class);
    }

    public function user()
    {
        return $this->belongsTo(User::class);
    }

    public function values()
    {
        return $this->hasMany(SubmissionValue::class);
    }

    public function approvals()
    {
        return $this->hasMany(SubmissionApproval::class);
    }

    public function activityLogs()
    {
        return $this->morphMany(ActivityLog::class, 'subject');
    }
}
