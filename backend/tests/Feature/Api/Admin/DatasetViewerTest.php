<?php

namespace Tests\Feature\Api\Admin;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Foundation\Testing\WithFaker;
use Tests\TestCase;
use App\Models\System\User;

class DatasetViewerTest extends TestCase
{
    protected function setUp(): void
    {
        parent::setUp();
        // Since we are interacting with operasional data, we don't refresh the entire DB
        // assuming standard data exists in operasional schemas as governed.
    }

    public function test_can_fetch_dataset_with_valid_table()
    {
        $admin = User::factory()->create();

        $response = $this->actingAs($admin)->withoutMiddleware()->getJson('/api/v1/admin/data-viewer/operasional.statistik_penduduk');

        $response->assertStatus(200);
        $response->assertJsonStructure([
            'success',
            'columns',
            'data' => [
                'current_page',
                'data',
                'last_page',
                'total'
            ]
        ]);
    }

    public function test_rejects_invalid_table()
    {
        $admin = User::factory()->create();

        $response = $this->actingAs($admin)->withoutMiddleware()->getJson('/api/v1/admin/data-viewer/users'); // Not in whitelist

        $response->assertStatus(403);
    }
}
