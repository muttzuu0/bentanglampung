<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{

    public function up(): void
    {
        Schema::table('system.audit_logs', function (Blueprint $table) {
            $table->index('created_at', 'idx_audit_logs_created_at');
            $table->index('event', 'idx_audit_logs_event');
            $table->index('user_id', 'idx_audit_logs_user_id');
        });
    }

    public function down(): void
    {
        Schema::table('system.audit_logs', function (Blueprint $table) {
            $table->dropIndex('idx_audit_logs_created_at');
            $table->dropIndex('idx_audit_logs_event');
            $table->dropIndex('idx_audit_logs_user_id');
        });
    }
};
