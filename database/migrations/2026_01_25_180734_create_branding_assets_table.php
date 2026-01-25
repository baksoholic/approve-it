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
        Schema::create('branding_assets', function (Blueprint $table) {
            $table->id();
            $table->string('image_path');
            $table->text('description')->nullable();
            $table->timestamps();
        });

        // Migrate existing settings data
        $loginImage = \Illuminate\Support\Facades\DB::table('settings')->where('key', 'login_background_image')->value('value');
        $loginText = \Illuminate\Support\Facades\DB::table('settings')->where('key', 'login_text')->value('value');

        if ($loginImage) {
            \Illuminate\Support\Facades\DB::table('branding_assets')->insert([
                'image_path' => $loginImage,
                'description' => $loginText,
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            // Optional: Clean up old settings to avoid confusion, 
            // but keeping them might be safer for rollback. 
            // For now, let's keep them but they won't be used.
        }
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::dropIfExists('branding_assets');
    }
};
