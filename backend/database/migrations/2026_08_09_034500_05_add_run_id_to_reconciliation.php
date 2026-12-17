<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('master_data.etl_reconciliation', function (Blueprint $table) {
            $table->uuid('run_id')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('master_data.etl_reconciliation', function (Blueprint $table) {
            $table->dropColumn('run_id');
        });
    }
};
