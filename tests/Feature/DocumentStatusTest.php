<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Document;
use App\Models\Role;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class DocumentStatusTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_kanit_can_approve_unit_document()
    {
        $kanitRole = Role::where('key', 'kanit')->first();
        $unit = Unit::first();
        $kanit = User::factory()->create(['role_id' => $kanitRole->id, 'unit_id' => $unit->id]);

        $document = Document::factory()->create(['unit_id' => $unit->id, 'status' => 'pending']);

        $response = $this->actingAs($kanit)->patch(route('documents.update-status', $document), [
            'status' => 'approved'
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('documents', [
            'id' => $document->id,
            'status' => 'approved'
        ]);
    }

    public function test_kanit_cannot_approve_other_unit_document()
    {
        $kanitRole = Role::where('key', 'kanit')->first();
        $unit1 = Unit::factory()->create();
        $unit2 = Unit::factory()->create();

        $kanit = User::factory()->create(['role_id' => $kanitRole->id, 'unit_id' => $unit1->id]);
        $document = Document::factory()->create(['unit_id' => $unit2->id, 'status' => 'pending']);

        $response = $this->actingAs($kanit)->patch(route('documents.update-status', $document), [
            'status' => 'approved'
        ]);

        $response->assertStatus(403);
    }

    public function test_kabid_can_approve_department_document()
    {
        $kabidRole = Role::where('key', 'kabid')->first();
        $dept = Department::first();
        $kabid = User::factory()->create(['role_id' => $kabidRole->id, 'department_id' => $dept->id]);

        $document = Document::factory()->create(['department_id' => $dept->id, 'status' => 'pending']);

        $response = $this->actingAs($kabid)->patch(route('documents.update-status', $document), [
            'status' => 'rejected'
        ]);

        $response->assertRedirect();
        $this->assertDatabaseHas('documents', [
            'id' => $document->id,
            'status' => 'rejected'
        ]);
    }

    public function test_kabid_cannot_approve_other_department_document()
    {
        $kabidRole = Role::where('key', 'kabid')->first();
        $dept1 = Department::factory()->create();
        $dept2 = Department::factory()->create();

        $kabid = User::factory()->create(['role_id' => $kabidRole->id, 'department_id' => $dept1->id]);
        $document = Document::factory()->create(['department_id' => $dept2->id, 'status' => 'pending']);

        $response = $this->actingAs($kabid)->patch(route('documents.update-status', $document), [
            'status' => 'approved'
        ]);

        $response->assertStatus(403);
    }

    public function test_guru_cannot_approve_document()
    {
        $guruRole = Role::where('key', 'guru')->first();
        $unit = Unit::first();
        $guru = User::factory()->create(['role_id' => $guruRole->id, 'unit_id' => $unit->id]);

        $document = Document::factory()->create(['unit_id' => $unit->id, 'user_id' => $guru->id, 'status' => 'pending']);

        $response = $this->actingAs($guru)->patch(route('documents.update-status', $document), [
            'status' => 'approved'
        ]);

        $response->assertStatus(403);
    }
}
