<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('system.trusted_devices', function (Blueprint $table) {
            $table->string('device_label', 255)->nullable()->after('ip_address');
            $table->timestamp('last_used_at')->nullable()->after('device_label');
        });
    }

    public function down(): void
    {
        Schema::table('system.trusted_devices', function (Blueprint $table) {
            $table->dropColumn(['device_label', 'last_used_at']);
        });
    }
};
