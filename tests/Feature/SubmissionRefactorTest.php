<?php

namespace Tests\Feature;

use App\Models\Form;
use App\Models\FormField;
use App\Models\Role;
use App\Models\Submission;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Queue;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;
use App\Jobs\UploadFileToDrive;

class SubmissionRefactorTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        // Run seed if needed, or manually create roles
        $this->seed();
    }

    public function test_store_submission_delegates_to_service_and_dispatches_job()
    {
        Storage::fake('local');
        Queue::fake();

        // Setup User & Form
        $user = User::factory()->create();
        $form = Form::factory()->create(['is_active' => true]);

        // Add a text field
        $textField = FormField::factory()->create([
            'form_id' => $form->id,
            'name' => 'title',
            'label' => 'Title',
            'type' => 'text',
            'required' => true,
        ]);

        // Add a file field
        $fileField = FormField::factory()->create([
            'form_id' => $form->id,
            'name' => 'document',
            'label' => 'Document',
            'type' => 'file',
            'required' => true,
        ]);

        $file = UploadedFile::fake()->create('doc.pdf', 100);

        // Act
        $response = $this->actingAs($user)->post(route('submissions.store', $form->slug), [
            'subject' => 'My Submission',
            'fields' => [
                'title' => 'Test Title',
                'document' => $file,
            ]
        ]);

        // Assert
        $response->assertSessionHas('success');
        $this->assertDatabaseHas('submissions', [
            'subject' => 'My Submission',
            'user_id' => $user->id,
            'form_id' => $form->id,
        ]);

        // Verify Job Dispatched
        Queue::assertPushed(UploadFileToDrive::class);
    }

    public function test_update_submission_delegates_to_service()
    {
        // Setup
        $user = User::factory()->create();
        $form = Form::factory()->create(['slug' => 'test-form']);
        $field = FormField::factory()->create([
            'form_id' => $form->id,
            'name' => 'reason',
            'type' => 'text',
        ]);

        $submission = Submission::factory()->create([
            'form_id' => $form->id,
            'user_id' => $user->id,
            'status' => 'returned', // Can only update returned
        ]);

        // Act
        $response = $this->actingAs($user)->put(route('submissions.update', $submission->id), [
            'subject' => 'Updated Subject',
            'fields' => [
                'reason' => 'New Reason'
            ]
        ]);

        // Assert
        $response->assertSessionHas('success');
        $this->assertDatabaseHas('submissions', [
            'id' => $submission->id,
            'subject' => 'Updated Subject',
            'status' => 'pending', // Validation/Update logic resets status to pending
        ]);
    }
}
