<?php

namespace App\Http\Controllers;

use App\Models\Department;
use App\Models\Unit;
use Illuminate\Http\Request;
use Inertia\Inertia;

class OrganizationController extends Controller
{
    /**
     * Display a listing of Units and Departments.
     */
    public function index()
    {
        return Inertia::render('Organization/Index', [
            'units' => Unit::latest()->get(),
            'departments' => Department::latest()->get(),
        ]);
    }
}
