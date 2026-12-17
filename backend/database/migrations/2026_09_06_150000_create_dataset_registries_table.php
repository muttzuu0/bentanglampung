<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up()
    {
        Schema::create('dataset_registries', function (Blueprint $table) {
            $table->id();
            $table->string('file_name')->unique();
            $table->string('table_name')->unique();
            $table->string('category');
            $table->string('type');
            $table->string('eav_field')->nullable();
            $table->json('headers');
            $table->json('indicators')->nullable();
            $table->timestamps();
        });
    }

    public function down()
    {
        Schema::dropIfExists('dataset_registries');
    }
};
