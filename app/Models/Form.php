<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;

class Form extends Model
{
    use HasFactory, SoftDeletes;

    protected $fillable = ['name', 'description', 'approval_type'];

    public function fields()
    {
        return $this->hasMany(FormField::class)->orderBy('order');
    }

    public function approvers()
    {
        return $this->hasMany(FormApprover::class)->orderBy('order');
    }

    public function submissions()
    {
        return $this->hasMany(Submission::class);
    }
}
