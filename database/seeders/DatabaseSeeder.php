<?php

namespace Database\Seeders;

use App\Models\Department;
use App\Models\Role;
use App\Models\Unit;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // 1. Create Roles
        $roles = [
            ['name' => 'Superadmin', 'key' => 'superadmin'],
            ['name' => 'Kepala Bidang', 'key' => 'kabid'],
            ['name' => 'Kepala Unit', 'key' => 'kanit'],
            ['name' => 'Guru', 'key' => 'guru'],
        ];

        foreach ($roles as $role) {
            Role::firstOrCreate(['key' => $role['key']], $role);
        }

        // 2. Create Departments (Bidang)
        $departments = ['Keuangan', 'Agama', 'SDM'];
        foreach ($departments as $dept) {
            Department::firstOrCreate(['name' => $dept]);
        }

        // 3. Create Units
        $units = ['SD', 'SMP', 'SMA'];
        foreach ($units as $unit) {
            Unit::firstOrCreate(['name' => $unit]);
        }

        // 4. Create Superadmin User
        $superadminRole = Role::where('key', 'superadmin')->first();
        if ($superadminRole) {
            User::firstOrCreate(
                ['email' => 'admin@admin.com'],
                [
                    'name' => 'Superadmin',
                    'password' => Hash::make('password'),
                    'email_verified_at' => now(),
                    'role_id' => $superadminRole->id,
                    'remember_token' => Str::random(10),
                ]
            );
        }

        // 5. Create Guru User
        $guruRole = Role::where('key', 'guru')->first();
        $sdUnit = Unit::where('name', 'SD')->first();
        if ($guruRole && $sdUnit) {
            User::firstOrCreate(
                ['email' => 'guru@guru.com'],
                [
                    'name' => 'Guru SD',
                    'password' => Hash::make('password'),
                    'email_verified_at' => now(),
                    'role_id' => $guruRole->id,
                    'unit_id' => $sdUnit->id,
                    'remember_token' => Str::random(10),
                ]
            );
        }

        // 6. Create Kepala Bidang (Kabid) User
        $kabidRole = Role::where('key', 'kabid')->first();
        $keuanganDept = Department::where('name', 'Keuangan')->first();
        if ($kabidRole && $keuanganDept) {
            User::firstOrCreate(
                ['email' => 'kabid@kabid.com'],
                [
                    'name' => 'Kabid Keuangan',
                    'password' => Hash::make('password'),
                    'email_verified_at' => now(),
                    'role_id' => $kabidRole->id,
                    'department_id' => $keuanganDept->id,
                    'remember_token' => Str::random(10),
                ]
            );
        }

        // 7. Create Kepala Unit (Kanit) User
        $kanitRole = Role::where('key', 'kanit')->first();
        $smpUnit = Unit::where('name', 'SMP')->first();
        if ($kanitRole && $smpUnit) {
            User::firstOrCreate(
                ['email' => 'kanit@kanit.com'],
                [
                    'name' => 'Kanit SMP',
                    'password' => Hash::make('password'),
                    'email_verified_at' => now(),
                    'role_id' => $kanitRole->id,
                    'unit_id' => $smpUnit->id,
                    'remember_token' => Str::random(10),
                ]
            );
        }
    }
}
