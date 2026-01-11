<?php

namespace Database\Factories;

use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends \Illuminate\Database\Eloquent\Factories\Factory<\App\Models\Document>
 */
class DocumentFactory extends Factory
{
    /**
     * Define the model's default state.
     *
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'user_id' => \App\Models\User::factory(),
            'unit_id' => \App\Models\Unit::factory(),
            'department_id' => \App\Models\Department::factory(),
            'title' => fake()->sentence(),
            'description' => fake()->paragraph(),
            'file_path' => 'documents/' . fake()->uuid() . '.pdf',
            'google_file_id' => fake()->uuid(),
            'status' => fake()->randomElement(['pending', 'approved', 'rejected']),
        ];
    }
}
