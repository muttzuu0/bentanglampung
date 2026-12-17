<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('system.users', function (Blueprint $table) {
            $table->string('status', 50)->default('ACTIVE')->after('is_active');
            $table->boolean('require_password_change')->default(false)->after('password');
            $table->text('two_factor_secret')->nullable()->after('require_password_change');
            $table->timestamp('two_factor_confirmed_at')->nullable()->after('two_factor_secret');
        });
    }

    public function down(): void
    {
        Schema::table('system.users', function (Blueprint $table) {
            $table->dropColumn([
                'status',
                'require_password_change',
                'two_factor_secret',
                'two_factor_confirmed_at',
            ]);
        });
    }
};
