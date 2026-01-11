<?php

namespace Tests\Feature;

use App\Models\Department;
use App\Models\Document;
use App\Models\Role;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;
use Inertia\Testing\AssertableInertia as Assert;

class DocumentSubmissionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seed(); // Seeds Roles, Units, Departments
    }

    public function test_guru_can_view_document_upload_page()
    {
        $guruRole = Role::where('key', 'guru')->first();
        $unit = Unit::first();
        $user = User::factory()->create(['role_id' => $guruRole->id, 'unit_id' => $unit->id]);

        $response = $this->actingAs($user)->get(route('documents.create'));

        $response->assertStatus(200);
    }

    public function test_guru_can_upload_document()
    {
        Storage::fake('google');

        $guruRole = Role::where('key', 'guru')->first();
        $unit = Unit::first();
        $dept = Department::first();
        $user = User::factory()->create(['role_id' => $guruRole->id, 'unit_id' => $unit->id]);

        $file = UploadedFile::fake()->create('document.pdf', 100);

        $response = $this->actingAs($user)->post(route('documents.store'), [
            'title' => 'Test Proposal',
            'description' => 'Test Description',
            'department_id' => $dept->id,
            'file' => $file,
        ]);

        $response->assertRedirect(route('documents.index'));

        $this->assertDatabaseHas('documents', [
            'title' => 'Test Proposal',
            'user_id' => $user->id,
            'unit_id' => $unit->id,
            'department_id' => $dept->id,
        ]);

        // Assert file was stored in 'google' disk (mocked)
        // Since we are mocking 'google' disk as local in tests/config, or using Storage::fake('google')
        // Storage::fake('google') replaces the disk with a testing disk.
        $this->assertTrue(Storage::disk('google')->exists('documents/' . $file->hashName()));
    }

    public function test_guru_can_see_only_own_documents()
    {
        $guruRole = Role::where('key', 'guru')->first();
        $unit = Unit::first();

        $me = User::factory()->create(['role_id' => $guruRole->id, 'unit_id' => $unit->id]);
        $otherGuru = User::factory()->create(['role_id' => $guruRole->id, 'unit_id' => $unit->id]);

        $myDoc = Document::factory()->create(['user_id' => $me->id, 'unit_id' => $unit->id]);
        $otherDoc = Document::factory()->create(['user_id' => $otherGuru->id, 'unit_id' => $unit->id]);

        $response = $this->actingAs($me)->get(route('documents.index'));

        $response->assertInertia(
            fn(Assert $page) => $page
                ->component('Documents/Index')
                ->has('documents', 1)
                ->where('documents.0.title', $myDoc->title)
        );
    }

    public function test_kanit_can_see_unit_documents()
    {
        $kanitRole = Role::where('key', 'kanit')->first();
        $guruRole = Role::where('key', 'guru')->first();

        $unitSD = Unit::where('name', 'SD')->first();
        $unitSMP = Unit::where('name', 'SMP')->first();

        $kanitSD = User::factory()->create(['role_id' => $kanitRole->id, 'unit_id' => $unitSD->id]);

        // Document from SD
        $docSD = Document::factory()->create([
            'unit_id' => $unitSD->id,
            'user_id' => User::factory()->create(['role_id' => $guruRole->id])->id // Temp user
        ]);

        // Document from SMP
        $docSMP = Document::factory()->create([
            'unit_id' => $unitSMP->id,
            'user_id' => User::factory()->create(['role_id' => $guruRole->id])->id
        ]);

        $response = $this->actingAs($kanitSD)->get(route('documents.index'));

        $response->assertInertia(
            fn(Assert $page) => $page
                ->component('Documents/Index')
                ->has('documents', 1)
                ->where('documents.0.id', $docSD->id)
        );
    }

    public function test_kabid_can_see_department_documents()
    {
        $kabidRole = Role::where('key', 'kabid')->first();
        $guruRole = Role::where('key', 'guru')->first();

        $deptKeuangan = Department::where('name', 'Keuangan')->first();
        $deptAgama = Department::where('name', 'Agama')->first();

        // Kabid Keuangan
        $kabidKeuangan = User::factory()->create(['role_id' => $kabidRole->id, 'department_id' => $deptKeuangan->id]);

        // Document for Keuangan
        $docKeuangan = Document::factory()->create([
            'department_id' => $deptKeuangan->id,
            'user_id' => User::factory()->create(['role_id' => $guruRole->id])->id
        ]);

        // Document for Agama
        $docAgama = Document::factory()->create([
            'department_id' => $deptAgama->id,
            'user_id' => User::factory()->create(['role_id' => $guruRole->id])->id
        ]);

        $response = $this->actingAs($kabidKeuangan)->get(route('documents.index'));

        $response->assertInertia(
            fn(Assert $page) => $page
                ->component('Documents/Index')
                ->has('documents', 1)
                ->where('documents.0.id', $docKeuangan->id)
        );
    }
}
