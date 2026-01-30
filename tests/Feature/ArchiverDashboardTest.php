<?php

namespace Tests\Feature;

use App\Models\Form;
use App\Models\Role;
use App\Models\Submission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class ArchiverDashboardTest extends TestCase
{
    use RefreshDatabase;

    protected $archiver;
    protected $user;
    protected $form;

    protected function setUp(): void
    {
        parent::setUp();

        // Setup Roles
        Role::firstOrCreate(['key' => 'superadmin'], ['name' => 'Superadmin']);
        Role::firstOrCreate(['key' => 'user'], ['name' => 'User']);
        $archiverRole = Role::firstOrCreate(['key' => 'archiver'], ['name' => 'Archiver']);

        // Setup Users
        $this->archiver = User::factory()->create(['role_id' => $archiverRole->id]);
        $this->user = User::factory()->create(['role_id' => 2]); // User Role

        // Setup Form & Submissions
        $this->form = Form::create([
            'name' => 'Test Form',
            'description' => 'Test Desc',
            'approval_type' => 'sequential',
            'is_active' => true,
        ]);

        Submission::create([
            'form_id' => $this->form->id,
            'user_id' => $this->user->id,
            'status' => 'pending',
            'current_step' => 1,
        ]);

        Submission::create([
            'form_id' => $this->form->id,
            'user_id' => $this->user->id,
            'status' => 'approved',
            'current_step' => 1,
        ]);
    }

    public function test_archiver_can_access_archive_dashboard()
    {
        $response = $this->actingAs($this->archiver)->get(route('admin.archives.index'));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(Assert $page) => $page
                ->component('Admin/Archives/Index')
                ->has('submissions.data', 2)
                ->has('forms')
        );
    }

    public function test_archive_dashboard_filtering_by_status()
    {
        $response = $this->actingAs($this->archiver)->get(route('admin.archives.index', ['status' => 'approved']));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(Assert $page) => $page
                ->component('Admin/Archives/Index')
                ->has('submissions.data', 1)
                ->where('submissions.data.0.status', 'approved')
        );
    }

    public function test_archive_dashboard_filtering_by_search()
    {
        $response = $this->actingAs($this->archiver)->get(route('admin.archives.index', ['search' => $this->user->name]));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(Assert $page) => $page
                ->has('submissions.data', 2) // Both submissions belong to this user
        );
    }

    public function test_archive_dashboard_sorting()
    {
        // Clear existing submissions from setup
        Submission::query()->delete();

        // Create submissions with specific timestamps and archive status
        // Archived & Old (Last)
        $archivedOld = Submission::create([
            'form_id' => $this->form->id,
            'user_id' => $this->user->id,
            'archived_at' => now()->subDays(1),
            'status' => 'approved',

        ]);
        $archivedOld->created_at = now()->subDays(2);
        $archivedOld->save();

        // Archived & New (Third)
        $archivedNew = Submission::create([
            'form_id' => $this->form->id,
            'user_id' => $this->user->id,
            'archived_at' => now(),
            'status' => 'approved',

        ]);
        $archivedNew->created_at = now()->subDay();
        $archivedNew->save();

        // Unarchived & Old (Second)
        $unarchivedOld = Submission::create([
            'form_id' => $this->form->id,
            'user_id' => $this->user->id,
            'archived_at' => null,
            'status' => 'pending',

        ]);
        $unarchivedOld->created_at = now()->subDays(2);
        $unarchivedOld->save();

        // Unarchived & New (First)
        $unarchivedNew = Submission::create([
            'form_id' => $this->form->id,
            'user_id' => $this->user->id,
            'archived_at' => null,
            'status' => 'pending',

        ]);
        $unarchivedNew->created_at = now();
        $unarchivedNew->save();

        $response = $this->actingAs($this->archiver)->get(route('admin.archives.index'));

        $response->assertStatus(200);
        $response->assertInertia(
            fn(Assert $page) => $page
                ->component('Admin/Archives/Index')
                ->has('submissions.data', 4)
                // Expected Order:
                // 1. Unarchived New
                // 2. Unarchived Old
                // 3. Archived New
                // 4. Archived Old
                ->where('submissions.data.0.id', $unarchivedNew->id)
                ->where('submissions.data.1.id', $unarchivedOld->id)
                ->where('submissions.data.2.id', $archivedNew->id)
                ->where('submissions.data.3.id', $archivedOld->id)
        );
    }
}
