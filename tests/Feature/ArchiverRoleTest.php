<?php

namespace Tests\Feature;

use App\Models\Form;
use App\Models\Role;
use App\Models\Submission;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ArchiverRoleTest extends TestCase
{
    use RefreshDatabase;

    protected $superadmin;
    protected $archiver;
    protected $user;

    protected function setUp(): void
    {
        parent::setUp();

        // Create Roles
        Role::firstOrCreate(['key' => 'superadmin', 'name' => 'Superadmin']);
        Role::firstOrCreate(['key' => 'user', 'name' => 'User']);
        $archiverRole = Role::firstOrCreate(['key' => 'archiver'], ['name' => 'Archiver']);

        // Create Users
        $this->superadmin = User::factory()->create(['role_id' => 1]); // Assuming 1 is superadmin
        $this->user = User::factory()->create(['role_id' => 2]);
        $this->archiver = User::factory()->create(['role_id' => $archiverRole->id]);
    }

    public function test_archiver_can_access_forms_list()
    {
        $response = $this->actingAs($this->archiver)->get(route('admin.forms.index'));
        $response->assertStatus(200);
    }

    public function test_archiver_cannot_access_user_management()
    {
        $response = $this->actingAs($this->archiver)->get(route('admin.users.index'));
        $response->assertStatus(403);
    }

    public function test_archiver_cannot_create_forms()
    {
        $response = $this->actingAs($this->archiver)->get(route('admin.forms.create'));
        $response->assertStatus(403);

        $response = $this->actingAs($this->archiver)->post(route('admin.forms.store'), [
            'name' => 'Test Form',
        ]);
        $response->assertStatus(403);
    }

    public function test_archiver_can_view_submissions()
    {
        $form = Form::create([
            'name' => 'Test Form',
            'description' => 'Test Desc',
            'approval_type' => 'sequential',
            'is_active' => true,
        ]);

        $submission = Submission::create([
            'form_id' => $form->id,
            'user_id' => $this->user->id,
            'status' => 'pending',
            'current_step' => 1,
        ]);

        $response = $this->actingAs($this->archiver)->get(route('admin.forms.submissions', $form->id));
        $response->assertStatus(200);

        $response = $this->actingAs($this->archiver)->get(route('submissions.show', $submission->id));
        $response->assertStatus(200);
    }

    public function test_archiver_can_download_submission_file()
    {
        Storage::fake('google');

        $form = Form::create([
            'name' => 'Test Form',
            'description' => 'Test Desc',
            'approval_type' => 'sequential',
            'is_active' => true,
        ]);

        $submission = Submission::create([
            'form_id' => $form->id,
            'user_id' => $this->user->id,
            'status' => 'pending',
            'current_step' => 1,
        ]);

        // Mock a file field and value
        $field = $form->fields()->create(['label' => 'File', 'name' => 'file', 'type' => 'file', 'order' => 1]);
        $value = $submission->values()->create([
            'form_field_id' => $field->id,
            'value' => 'documents/test.pdf'
        ]);

        // Mock file existence
        Storage::disk('google')->put('documents/test.pdf', 'content');

        $response = $this->actingAs($this->archiver)->get(route('submissions.download', [$submission->id, $value->id]));

        $response->assertStatus(200);
        $response->assertHeader('content-disposition', 'attachment; filename=test.pdf');
    }
}
