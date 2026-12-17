<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{

    public function up(): void
    {

        Schema::create('system.users', function (Blueprint $table) {
            $table->id();
            $table->string('kode_user', 50)->unique();
            $table->string('nama_lengkap', 255);
            $table->string('username', 255)->unique()->nullable();
            $table->string('email', 255)->unique()->nullable();
            $table->string('password', 255);
            $table->string('nomor_hp', 50)->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamp('last_login')->nullable();
            $table->string('remember_token', 100)->nullable();
            $table->timestamp('email_verified_at')->nullable();
            $table->timestamps();
        });

        Schema::create('system.roles', function (Blueprint $table) {
            $table->id();
            $table->string('kode', 100)->unique();
            $table->string('nama', 255);
            $table->text('deskripsi')->nullable();
            $table->boolean('is_active')->default(true);
            $table->timestamps();
        });

        Schema::create('system.permissions', function (Blueprint $table) {
            $table->id();
            $table->string('kode', 100)->unique();
            $table->string('nama', 255);
            $table->string('modul', 100)->nullable();
            $table->text('deskripsi')->nullable();
            $table->timestamps();
        });

        Schema::create('system.user_roles', function (Blueprint $table) {
            $table->foreignId('user_id')->constrained('system.users')->cascadeOnDelete();
            $table->foreignId('role_id')->constrained('system.roles')->cascadeOnDelete();
            $table->timestamp('created_at')->nullable();
            $table->primary(['user_id', 'role_id']);
        });

        Schema::create('system.role_permissions', function (Blueprint $table) {
            $table->foreignId('role_id')->constrained('system.roles')->cascadeOnDelete();
            $table->foreignId('permission_id')->constrained('system.permissions')->cascadeOnDelete();
            $table->timestamp('created_at')->nullable();
            $table->primary(['role_id', 'permission_id']);
        });

        Schema::create('system.login_log', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained('system.users')->cascadeOnDelete();
            $table->timestamp('login_at');
            $table->timestamp('logout_at')->nullable();
            $table->string('ip_address', 45)->nullable();
            $table->string('browser', 255)->nullable();
            $table->string('device', 50)->nullable();
            $table->string('status', 50);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('system.login_log');
        Schema::dropIfExists('system.role_permissions');
        Schema::dropIfExists('system.user_roles');
        Schema::dropIfExists('system.permissions');
        Schema::dropIfExists('system.roles');
        Schema::dropIfExists('system.users');
    }
};
