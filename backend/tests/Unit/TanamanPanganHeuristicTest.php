<?php

namespace Tests\Unit;

use PHPUnit\Framework\TestCase;

class TanamanPanganHeuristicTest extends TestCase
{
    private function classifyRecord(array $metrics)
    {
        $luas = $metrics['luas_lahan'] ?? 0;
        $hasil = $metrics['hasil_panen'] ?? 0;
        $nilai = $metrics['nilai'] ?? 0;
        
        $ratio = ($luas > 0) ? ($hasil / $luas) : 0;
        
        $class = '';
        $eligible = false;
        $jumlah = null;
        
        if ($luas == 0 && $hasil == 0) {
            $class = 'EMPTY';
            $eligible = false;
        } else if ($luas == 0 && $hasil > 0) {
            $class = 'NO_AREA';
            $eligible = false;
        } else if ($luas > 0 && $hasil == 0) {
            $class = 'ZERO_YIELD';
            $eligible = true;
            $jumlah = 0.0;
        } else { // $luas > 0 && $hasil > 0
            if ($ratio > 5000) {
                $class = 'EXTREME_RATIO';
                $eligible = true; 
                $jumlah = (float)$hasil; // NO auto convert
            } else {
                $class = 'NORMAL';
                $eligible = true;
                $jumlah = (float)$hasil;
            }
        }
        
        return [
            'class' => $class,
            'eligible' => $eligible,
            'jumlah' => $jumlah
        ];
    }

    public function test_hasil_panen_is_primary_metric_and_financials_isolated()
    {
        $metrics = ['luas_lahan' => 1.5, 'hasil_panen' => 10.5, 'nilai' => 42000000];
        $res = $this->classifyRecord($metrics);
        
        $this->assertEquals('NORMAL', $res['class']);
        $this->assertEquals(10.5, $res['jumlah']);
        $this->assertNotEquals(42000000, $res['jumlah']);
        $this->assertTrue($res['eligible']);
    }

    public function test_extreme_ratio_not_auto_converted()
    {
        // 50,000 ratio
        $metrics = ['luas_lahan' => 1.0, 'hasil_panen' => 50000.0, 'nilai' => 0];
        $res = $this->classifyRecord($metrics);
        
        $this->assertEquals('EXTREME_RATIO', $res['class']);
        $this->assertEquals(50000.0, $res['jumlah'], 'Should not be auto-converted to 50.0');
        $this->assertTrue($res['eligible']);
    }

    public function test_zero_yield_is_valid()
    {
        $metrics = ['luas_lahan' => 2.0, 'hasil_panen' => 0.0, 'nilai' => 0];
        $res = $this->classifyRecord($metrics);
        
        $this->assertEquals('ZERO_YIELD', $res['class']);
        $this->assertEquals(0.0, $res['jumlah']);
        $this->assertTrue($res['eligible']);
    }

    public function test_no_area_is_anomaly()
    {
        $metrics = ['luas_lahan' => 0.0, 'hasil_panen' => 10.0, 'nilai' => 0];
        $res = $this->classifyRecord($metrics);
        
        $this->assertEquals('NO_AREA', $res['class']);
        $this->assertNull($res['jumlah']);
        $this->assertFalse($res['eligible']);
    }

    public function test_all_zero_is_blocked()
    {
        $metrics = ['luas_lahan' => 0.0, 'hasil_panen' => 0.0, 'nilai' => 0];
        $res = $this->classifyRecord($metrics);
        
        $this->assertEquals('EMPTY', $res['class']);
        $this->assertNull($res['jumlah']);
        $this->assertFalse($res['eligible']);
    }
}
