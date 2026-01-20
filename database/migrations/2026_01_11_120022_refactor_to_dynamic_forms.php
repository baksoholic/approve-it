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
        // 1. Drop Legacy Constraints in Users
        Schema::table('users', function (Blueprint $table) {
            $table->dropForeign(['unit_id']);
            $table->dropForeign(['department_id']);
            $table->dropColumn(['unit_id', 'department_id']);
        });

        // 2. Drop Legacy Tables
        Schema::dropIfExists('documents');
        Schema::dropIfExists('units');
        Schema::dropIfExists('departments');

        // 3. Create New Tables

        // Forms
        Schema::create('forms', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->text('description')->nullable();
            $table->enum('approval_type', ['sequential', 'parallel'])->default('sequential');
            $table->timestamps();
        });

        // Form Fields
        Schema::create('form_fields', function (Blueprint $table) {
            $table->id();
            $table->foreignId('form_id')->constrained()->cascadeOnDelete();
            $table->string('label');
            $table->string('name'); // slug
            $table->enum('type', ['text', 'number', 'select', 'checkbox', 'file']);
            $table->json('options')->nullable(); // For select/checkbox
            $table->integer('order')->default(0);
            $table->boolean('required')->default(false);
            $table->timestamps();
        });

        // Form Approvers (Who approves this form)
        Schema::create('form_approvers', function (Blueprint $table) {
            $table->id();
            $table->foreignId('form_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->integer('order')->default(1); // For sequential
            $table->timestamps();
        });

        // Submissions
        Schema::create('submissions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('form_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete(); // Submitter
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->integer('current_step')->default(1); // For sequential flow
            $table->timestamps();
        });

        // Submission Values (The actual data)
        Schema::create('submission_values', function (Blueprint $table) {
            $table->id();
            $table->foreignId('submission_id')->constrained()->cascadeOnDelete();
            $table->foreignId('form_field_id')->constrained()->cascadeOnDelete();
            $table->text('value')->nullable(); // Files will store path/ID here
            $table->timestamps();
        });

        // Submission Approvals (Tracking status per approver)
        Schema::create('submission_approvals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('submission_id')->constrained()->cascadeOnDelete();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete(); // The approver
            $table->enum('status', ['pending', 'approved', 'rejected'])->default('pending');
            $table->text('note')->nullable();
            $table->timestamps();
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        // Drop new tables
        Schema::dropIfExists('submission_approvals');
        Schema::dropIfExists('submission_values');
        Schema::dropIfExists('submissions');
        Schema::dropIfExists('form_approvers');
        Schema::dropIfExists('form_fields');
        Schema::dropIfExists('forms');

        // Restore old tables (Structure only, data is lost)
        Schema::create('units', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->timestamps();
        });

        Schema::create('departments', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->timestamps();
        });

        Schema::table('users', function (Blueprint $table) {
            $table->foreignId('unit_id')->nullable()->constrained();
            $table->foreignId('department_id')->nullable()->constrained();
        });
    }
};
