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
        // Ensure 'processor' role exists safely
        if (! DB::table('roles')->where('key', 'processor')->exists()) {
            DB::table('roles')->insert([
                'key' => 'processor',
                'name' => 'Processor',
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        }

        Schema::table('forms', function (Blueprint $table) {
            $table->foreignId('processor_id')
                ->nullable()
                ->after('approval_type')
                ->constrained('users')
                ->nullOnDelete();
        });

        Schema::table('submissions', function (Blueprint $table) {
            $table->string('processing_status', 32)->nullable()->after('status');
            $table->foreignId('processed_by')
                ->nullable()
                ->after('processing_status')
                ->constrained('users')
                ->nullOnDelete();
            $table->timestamp('processed_at')->nullable()->after('processed_by');
            $table->text('processing_note')->nullable()->after('processed_at');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('submissions', function (Blueprint $table) {
            $table->dropForeign(['processed_by']);
            $table->dropColumn(['processing_status', 'processed_by', 'processed_at', 'processing_note']);
        });

        Schema::table('forms', function (Blueprint $table) {
            $table->dropForeign(['processor_id']);
            $table->dropColumn('processor_id');
        });

        DB::table('roles')->where('key', 'processor')->delete();
    }
};
