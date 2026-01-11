<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Role;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MasterDataTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed();
    }

    public function test_superadmin_can_access_organization_index()
    {
        $superadmin = User::first(); // Seeded superadmin
        $response = $this->actingAs($superadmin)->get(route('organization.index'));
        $response->assertStatus(200);
    }

    public function test_guru_cannot_access_organization_index()
    {
        $guruRole = Role::where('key', 'guru')->first();
        $guru = User::factory()->create(['role_id' => $guruRole->id]);

        $response = $this->actingAs($guru)->get(route('organization.index'));
        $response->assertStatus(403);
    }

    public function test_superadmin_can_create_department()
    {
        $superadmin = User::first();
        $response = $this->actingAs($superadmin)->post(route('departments.store'), [
            'name' => 'New Department'
        ]);

        $response->assertRedirect(route('organization.index'));
        $this->assertDatabaseHas('departments', ['name' => 'New Department']);
    }

    public function test_superadmin_can_create_user_with_role()
    {
        $superadmin = User::first();
        $kabidRole = Role::where('key', 'kabid')->first();
        $dept = Department::first();

        $response = $this->actingAs($superadmin)->post(route('users.store'), [
            'name' => 'New Kabid',
            'email' => 'kabid@example.com',
            'password' => 'password',
            'password_confirmation' => 'password',
            'role_id' => $kabidRole->id,
            'department_id' => $dept->id
        ]);

        $response->assertRedirect(route('users.index'));
        $this->assertDatabaseHas('users', [
            'email' => 'kabid@example.com',
            'role_id' => $kabidRole->id,
            'department_id' => $dept->id
        ]);
    }
}
