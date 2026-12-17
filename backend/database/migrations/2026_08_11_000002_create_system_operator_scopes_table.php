<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('system.operator_scopes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('system.users')->cascadeOnDelete();
            $table->string('scope_type', 50)->default('KABUPATEN');
            $table->uuid('kabupaten_id');
            $table->timestamps();

            $table->foreign('kabupaten_id')
                  ->references('id')
                  ->on('master_data.kabupaten')
                  ->cascadeOnDelete();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('system.operator_scopes');
    }
};
