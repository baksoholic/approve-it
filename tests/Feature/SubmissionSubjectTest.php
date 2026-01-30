<?php

namespace Tests\Feature;

use App\Models\User;
use App\Models\Form;
use App\Models\Submission;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class SubmissionSubjectTest extends TestCase
{
    use RefreshDatabase;

    public function test_submission_requires_subject()
    {
        $user = User::factory()->create();
        $form = Form::factory()->create(['is_active' => true]);

        $response = $this->actingAs($user)->post(route('forms.store', $form->id), [
            'fields' => [],
            // Missing subject
        ]);

        $response->assertSessionHasErrors('subject');
    }

    public function test_submission_stores_subject()
    {
        $user = User::factory()->create();
        $form = Form::factory()->create(['is_active' => true]);

        $response = $this->actingAs($user)->post(route('forms.store', $form->id), [
            'subject' => 'Test Subject Requirements',
            'fields' => [],
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('submissions', [
            'subject' => 'Test Subject Requirements',
            'user_id' => $user->id,
            'form_id' => $form->id,
        ]);
    }

    public function test_archiver_can_search_by_subject()
    {
        $this->seed(); // Need roles

        $archiverRole = \App\Models\Role::where('key', 'archiver')->first();
        $archiver = User::factory()->create(['role_id' => $archiverRole->id]); // Archiver
        $user = User::factory()->create();
        $form = Form::factory()->create();

        Submission::create([
            'user_id' => $user->id,
            'form_id' => $form->id,
            'subject' => 'Alpha Bravo Charlie',
            'status' => 'pending',
        ]);

        Submission::create([
            'user_id' => $user->id,
            'form_id' => $form->id,
            'subject' => 'Delta Echo Foxtrot',
            'status' => 'pending',
        ]);

        $response = $this->actingAs($archiver)->get(route('admin.archives.index', ['search' => 'Alpha']));

        $response->assertOk();
        $response->assertSee('Alpha Bravo Charlie');
        $response->assertDontSee('Delta Echo Foxtrot');
    }
}
