<?php

namespace Tests\Feature;

use App\Models\Form;
use App\Models\FormField;
use App\Models\Submission;
use App\Models\User;
use App\Models\Role;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class FormValidationTest extends TestCase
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

    public function test_variable_exact_number_validation()
    {
        $form = Form::create([
            'name' => 'Validation Form',
            'created_by' => $this->user->id,
            'approval_type' => 'sequential',
        ]);

        $field = FormField::create([
            'form_id' => $form->id,
            'label' => 'Exact Field',
            'name' => 'exact_field',
            'type' => 'checkbox',
            'options' => ['A', 'B', 'C', 'D'],
            'order' => 1,
            'required' => true,
            'settings' => [
                'multipleSelection' => true,
                'selectionType' => 'exact',
                'exactNumber' => 2
            ],
        ]);

        // Case 1: Too few (1 selected)
        $response = $this->actingAs($this->user)
            ->post(route('forms.store', $form), [
                'fields' => [
                    'exact_field' => ['A']
                ]
            ]);
        $response->assertSessionHasErrors(['fields.exact_field']);

        // Case 2: Too many (3 selected)
        $response = $this->actingAs($this->user)
            ->post(route('forms.store', $form), [
                'fields' => [
                    'exact_field' => ['A', 'B', 'C']
                ]
            ]);
        $response->assertSessionHasErrors(['fields.exact_field']);

        // Case 3: Correct (2 selected)
        $response = $this->actingAs($this->user)
            ->post(route('forms.store', $form), [
                'fields' => [
                    'exact_field' => ['A', 'B']
                ]
            ]);
        $response->assertSessionHasNoErrors();
    }

    public function test_variable_range_validation()
    {
        $form = Form::create([
            'name' => 'Range Form',
            'created_by' => $this->user->id,
            'approval_type' => 'sequential',
        ]);

        $field = FormField::create([
            'form_id' => $form->id,
            'label' => 'Range Field',
            'name' => 'range_field',
            'type' => 'checkbox',
            'options' => ['A', 'B', 'C', 'D', 'E'],
            'order' => 1,
            'required' => true,
            'settings' => [
                'multipleSelection' => true,
                'selectionType' => 'range',
                'rangeMin' => 2,
                'rangeMax' => 4
            ],
        ]);

        // Case 1: Too few (1 selected) -> Min 2
        $response = $this->actingAs($this->user)
            ->post(route('forms.store', $form), [
                'fields' => [
                    'range_field' => ['A']
                ]
            ]);
        $response->assertSessionHasErrors(['fields.range_field']);

        // Case 2: Too many (5 selected) -> Max 4
        $response = $this->actingAs($this->user)
            ->post(route('forms.store', $form), [
                'fields' => [
                    'range_field' => ['A', 'B', 'C', 'D', 'E']
                ]
            ]);
        $response->assertSessionHasErrors(['fields.range_field']);

        // Case 3: Correct (2 selected)
        $response = $this->actingAs($this->user)
            ->post(route('forms.store', $form), [
                'fields' => [
                    'range_field' => ['A', 'B']
                ]
            ]);
        $response->assertSessionHasNoErrors();
    }
}
