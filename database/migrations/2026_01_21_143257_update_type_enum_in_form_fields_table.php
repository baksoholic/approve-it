<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Using raw SQL because Schema builder doesn't support changing ENUM values easily
        if (DB::getDriverName() !== 'sqlite') {
            DB::statement("ALTER TABLE form_fields MODIFY COLUMN type ENUM('text', 'number', 'select', 'checkbox', 'file', 'url', 'date', 'textarea') NOT NULL");
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Reverting back to original types (Warning: Data loss if new types were used)
        if (DB::getDriverName() !== 'sqlite') {
            DB::statement("ALTER TABLE form_fields MODIFY COLUMN type ENUM('text', 'number', 'select', 'checkbox', 'file') NOT NULL");
        }
    }
};
