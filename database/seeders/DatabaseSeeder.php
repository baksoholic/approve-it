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
        // Create Roles
        $superadminRole = Role::firstOrCreate(['key' => 'superadmin'], ['name' => 'Superadmin']);
        $userRole = Role::firstOrCreate(['key' => 'user'], ['name' => 'User']);
        $archiverRole = Role::firstOrCreate(['key' => 'archiver'], ['name' => 'Archiver']);
        $processorRole = Role::firstOrCreate(['key' => 'processor'], ['name' => 'Processor']);

        // Create Superadmin User
        User::firstOrCreate(
            ['email' => 'hrghiffari@gmail.com'],
            [
                'name' => 'Super Admin',
                'password' => bcrypt('password'),
                'role_id' => $superadminRole->id,
                'email_verified_at' => now(),
            ]
        );

        // Create Regular Users for Testing
        User::firstOrCreate(
            ['email' => 'user1@test.com'],
            [
                'name' => 'User A (Applicant)',
                'password' => bcrypt('password'),
                'role_id' => $userRole->id,
                'email_verified_at' => now(),
            ]
        );

        User::firstOrCreate(
            ['email' => 'approver1@test.com'],
            [
                'name' => 'User B (Approver)',
                'password' => bcrypt('password'),
                'role_id' => $userRole->id,
                'email_verified_at' => now(),
            ]
        );

        User::firstOrCreate(
            ['email' => 'approver2@test.com'],
            [
                'name' => 'User C (Approver 2)',
                'password' => bcrypt('password'),
                'role_id' => $userRole->id,
                'email_verified_at' => now(),
            ]
        );

        // Create Archiver User
        User::firstOrCreate(
            ['email' => 'yaihaattari@gmail.com'],
            [
                'name' => 'Archiver User',
                'password' => bcrypt('password'),
                'role_id' => $archiverRole->id,
                'email_verified_at' => now(),
            ]
        );
    }
}
