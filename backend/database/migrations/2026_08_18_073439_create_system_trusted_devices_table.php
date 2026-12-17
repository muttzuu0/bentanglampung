<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{

    public function up(): void
    {
        Schema::create('system.trusted_devices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('system.users')->onDelete('cascade');
            $table->string('device_token', 64)->unique();
            $table->text('user_agent')->nullable();
            $table->ipAddress('ip_address')->nullable();
            $table->timestamp('expires_at');
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('system.trusted_devices');
    }
};
