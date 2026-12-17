<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{

    public function up(): void
    {
        DB::statement('CREATE EXTENSION IF NOT EXISTS "uuid-ossp";');
        DB::statement('CREATE EXTENSION IF NOT EXISTS "postgis";');
        DB::statement('CREATE SCHEMA IF NOT EXISTS master_data;');
        DB::statement('CREATE SCHEMA IF NOT EXISTS operasional;');
        DB::statement('CREATE SCHEMA IF NOT EXISTS system;');
    }

    public function down(): void
    {
        DB::statement('DROP SCHEMA IF EXISTS system CASCADE;');
        DB::statement('DROP SCHEMA IF EXISTS operasional CASCADE;');
        DB::statement('DROP SCHEMA IF EXISTS master_data CASCADE;');

    }
};
