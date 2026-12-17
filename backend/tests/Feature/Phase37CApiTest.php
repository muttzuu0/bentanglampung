<?php

namespace Tests\Feature;

use Illuminate\Foundation\Testing\WithoutMiddleware;
use Illuminate\Support\Str;
use Tests\TestCase;

class Phase37CApiTest extends TestCase
{
    use WithoutMiddleware;

    public function test_api_endpoints()
    {
        $endpoints = [
            'infrastruktur',
            'fasilitas_pendidikan',
            'fasilitas_kesehatan',
            'sanitasi',
            'sumber_air',
        ];

        foreach ($endpoints as $ep) {
            // A. Valid UUID -> accepted (200)
            $validUuid = Str::uuid()->toString();
            $response = $this->getJson("/api/v1/operasional/{$ep}?desa_id={$validUuid}");
            $response->assertStatus(200);

            // B. Invalid UUID -> HTTP 422
            $response = $this->getJson("/api/v1/operasional/{$ep}?desa_id=123-invalid");
            $response->assertStatus(422);

            // C. Valid exact tanggal_update -> accepted
            $response = $this->getJson("/api/v1/operasional/{$ep}?tanggal_update=2023-01-01");
            $response->assertStatus(200);

            // D. Invalid date -> HTTP 422
            $response = $this->getJson("/api/v1/operasional/{$ep}?tanggal_update=not-a-date");
            $response->assertStatus(422);

            // E. No filters -> existing behavior
            $response = $this->getJson("/api/v1/operasional/{$ep}");
            $response->assertStatus(200);
            
            // Check UUID constraint on show endpoint
            // Invalid UUID should be 404 because of route constraint
            $response = $this->getJson("/api/v1/operasional/{$ep}/invalid-uuid");
            $response->assertStatus(404);
            
            echo "Endpoint $ep PASS\n";
        }
        
        $this->assertTrue(true);
    }
}
