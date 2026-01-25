<?php

namespace Tests\Feature;

use App\Models\Form;
use App\Models\FormField;
use App\Models\Submission;
use App\Models\User;
use App\Models\Role;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Inertia\Testing\AssertableInertia as Assert;
use Tests\TestCase;

class FormSettingsSerializationTest extends TestCase
{
    use RefreshDatabase;

    protected $user;
    protected $role;

    protected function setUp(): void
    {
        parent::setUp();

        $this->role = Role::create(['name' => 'superadmin', 'key' => 'superadmin']);
        $this->user = User::factory()->create([
            'role_id' => $this->role->id
        ]);
    }

    public function test_builder_edit_receives_serialized_settings()
    {
        $form = Form::create([
            'name' => 'Test Form',
            'description' => 'Test Description',
            'created_by' => $this->user->id,
            'approval_type' => 'sequential',
        ]);

        $settings = [
            'multipleSelection' => true,
            'selectionType' => 'exact',
            'exactNumber' => 3,
            'randomize' => true,
            'hasOtherOption' => true,
        ];

        FormField::create([
            'form_id' => $form->id,
            'label' => 'Test Field',
            'name' => 'test_field',
            'type' => 'checkbox',
            'options' => ['A', 'B', 'C', 'D'],
            'order' => 1,
            'required' => true,
            'settings' => $settings,
        ]);

        $response = $this->actingAs($this->user)
            ->get(route('admin.forms.edit', $form));

        $response->assertStatus(200);

        $response->assertInertia(
            fn(Assert $page) => $page
                ->component('Admin/Forms/Builder')
                ->has(
                    'form.fields.0',
                    fn(Assert $json) => $json
                        ->where('multipleSelection', true)
                        ->where('selectionType', 'exact')
                        ->where('exactNumber', 3)
                        ->where('randomize', true)
                        ->where('hasOtherOption', true)
                        ->etc()
                )
        );
    }

    public function test_public_form_receives_serialized_settings()
    {
        $form = Form::create([
            'name' => 'Public Form',
            'description' => 'Test Description',
            'created_by' => $this->user->id,
            'approval_type' => 'sequential',
        ]);

        $settings = [
            'multipleSelection' => true,
            'selectionType' => 'range',
            'rangeMin' => 2,
            'rangeMax' => 4,
        ];

        FormField::create([
            'form_id' => $form->id,
            'label' => 'Public Field',
            'name' => 'public_field',
            'type' => 'checkbox',
            'options' => ['A', 'B', 'C', 'D', 'E'],
            'order' => 1,
            'required' => true,
            'settings' => $settings,
        ]);

        $response = $this->actingAs($this->user)
            ->get(route('forms.show', $form));

        $response->assertStatus(200);

        $response->assertInertia(
            fn(Assert $page) => $page
                ->component('User/Forms/Show')
                ->has(
                    'form.fields.0',
                    fn(Assert $json) => $json
                        ->where('multipleSelection', true)
                        ->where('selectionType', 'range')
                        ->where('rangeMin', 2)
                        ->where('rangeMax', 4)
                        ->etc()
                )
        );
    }

    public function test_submission_view_receives_serialized_settings()
    {
        $form = Form::create([
            'name' => 'Submission Form',
            'description' => 'Test Description',
            'created_by' => $this->user->id,
            'approval_type' => 'sequential',
        ]);

        $settings = [
            'multipleSelection' => true,
            'randomize' => true,
        ];

        FormField::create([
            'form_id' => $form->id,
            'label' => 'Submission Field',
            'name' => 'submission_field',
            'type' => 'checkbox',
            'options' => ['X', 'Y', 'Z'],
            'order' => 1,
            'required' => true,
            'settings' => $settings,
        ]);

        $submission = Submission::create([
            'form_id' => $form->id,
            'user_id' => $this->user->id,
            'status' => 'pending',
            'current_step' => 1,
        ]);

        $response = $this->actingAs($this->user)
            ->get(route('submissions.show', $submission));

        $response->assertStatus(200);

        $response->assertInertia(
            fn(Assert $page) => $page
                ->component('User/Submissions/Show')
                ->has(
                    'submission.form.fields.0',
                    fn(Assert $json) => $json
                        ->where('multipleSelection', true)
                        ->where('randomize', true)
                        ->etc()
                )
        );
    }
}
