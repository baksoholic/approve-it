<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('notifications', function (Blueprint $table) {
            // Composite index for filtering by user and read status
            $table->index(['notifiable_id', 'notifiable_type', 'read_at']);

            // Index for sorting by creation date (latest notifications)
            $table->index('created_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('notifications', function (Blueprint $table) {
            // Drop indexes
            $table->dropIndex(['notifiable_id', 'notifiable_type', 'read_at']);
            $table->dropIndex('notifications_created_at_index');
        });
    }
};
