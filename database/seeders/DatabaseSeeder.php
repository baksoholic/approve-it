<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     */
    public function run(): void
    {
        // Create Roles (Only Superadmin and User)
        $superadminRole = Role::firstOrCreate(['key' => 'superadmin', 'name' => 'Superadmin']);
        $userRole = Role::firstOrCreate(['key' => 'user', 'name' => 'User']);

        // Create Superadmin User
        User::firstOrCreate(
            ['email' => 'admin@admin.com'],
            [
                'name' => 'Super Admin',
                'password' => bcrypt('password'),
                'role_id' => $superadminRole->id,
            ]
        );

        // Create Regular Users for Testing
        User::firstOrCreate(
            ['email' => 'user1@test.com'],
            [
                'name' => 'User A (Applicant)',
                'password' => bcrypt('password'),
                'role_id' => $userRole->id,
            ]
        );

        User::firstOrCreate(
            ['email' => 'approver1@test.com'],
            [
                'name' => 'User B (Approver)',
                'password' => bcrypt('password'),
                'role_id' => $userRole->id,
            ]
        );

        User::firstOrCreate(
            ['email' => 'approver2@test.com'],
            [
                'name' => 'User C (Approver 2)',
                'password' => bcrypt('password'),
                'role_id' => $userRole->id,
            ]
        );
    }
}
