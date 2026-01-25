<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        // Add email, phone, datetime, daterange to definitions
        if (DB::getDriverName() !== 'sqlite') {
            DB::statement("ALTER TABLE form_fields MODIFY COLUMN type ENUM('text', 'number', 'select', 'checkbox', 'file', 'url', 'date', 'textarea', 'email', 'phone', 'datetime', 'daterange') NOT NULL");
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Revert to previous list
        if (DB::getDriverName() !== 'sqlite') {
            DB::statement("ALTER TABLE form_fields MODIFY COLUMN type ENUM('text', 'number', 'select', 'checkbox', 'file', 'url', 'date', 'textarea') NOT NULL");
        }
    }
};
