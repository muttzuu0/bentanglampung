<?php

namespace Tests\Feature\Ingestion;

use Tests\TestCase;
use App\Services\Ingestion\ProdeskelNumberParser;
use App\Services\Ingestion\ProdeskelDateParser;
use App\Services\Ingestion\RowHashService;

class ProdeskelParserTest extends TestCase
{
    protected ProdeskelNumberParser $numberParser;
    protected ProdeskelDateParser $dateParser;
    protected RowHashService $hashService;

    protected function setUp(): void
    {
        parent::setUp();
        $this->numberParser = new ProdeskelNumberParser();
        $this->dateParser = new ProdeskelDateParser(1990, 2030);
        $this->hashService = new RowHashService();
    }

    /**
     * Test Indonesian number parser behaviors.
     */
    public function test_indonesian_number_parser(): void
    {
        // 1. Thousands dots
        $res1 = $this->numberParser->parse('1.101', 'integer');
        $this->assertNull($res1['error']);
        $this->assertEquals(1101, $res1['value']);

        $res2 = $this->numberParser->parse('42.000.000', 'integer');
        $this->assertNull($res2['error']);
        $this->assertEquals(42000000, $res2['value']);

        // 2. Decimal comma
        $res3 = $this->numberParser->parse('0,89', 'decimal');
        $this->assertNull($res3['error']);
        $this->assertEquals(0.89, $res3['value']);

        $res4 = $this->numberParser->parse('30,00', 'decimal');
        $this->assertNull($res4['error']);
        $this->assertEquals(30.0, $res4['value']);

        // 3. Blank string => NULL (NEVER 0)
        $resBlank1 = $this->numberParser->parse('', 'integer');
        $this->assertNull($resBlank1['error']);
        $this->assertNull($resBlank1['value']);

        $resBlank2 = $this->numberParser->parse('   ', 'decimal');
        $this->assertNull($resBlank2['error']);
        $this->assertNull($resBlank2['value']);

        $resNull = $this->numberParser->parse(null, 'integer');
        $this->assertNull($resNull['error']);
        $this->assertNull($resNull['value']);

        // 4. Invalid numeric => NULL + INVALID_NUMBER (NEVER silently coerce to 0)
        $resInv1 = $this->numberParser->parse('abc', 'integer');
        $this->assertEquals('INVALID_NUMBER', $resInv1['error']);
        $this->assertNull($resInv1['value']);

        $resInv2 = $this->numberParser->parse('-', 'decimal');
        $this->assertEquals('INVALID_NUMBER', $resInv2['error']);
        $this->assertNull($resInv2['value']);

        $resInv3 = $this->numberParser->parse('N/A', 'integer');
        $this->assertEquals('INVALID_NUMBER', $resInv3['error']);
        $this->assertNull($resInv3['value']);

        // 5. String data type preservation (Mandatory Correction 12)
        $resStr = $this->numberParser->parse('001234', 'string');
        $this->assertNull($resStr['error']);
        $this->assertSame('001234', $resStr['value']);
    }

    /**
     * Test Date parser behaviors.
     */
    public function test_prodeskel_date_parser(): void
    {
        // 1. Valid DD/MM/YYYY
        $res1 = $this->dateParser->parse('01/08/2025');
        $this->assertEquals('VALID', $res1['status']);
        $this->assertEquals('2025-08-01', $res1['parsed_date']);

        $res2 = $this->dateParser->parse('15-12-2023');
        $this->assertEquals('VALID', $res2['status']);
        $this->assertEquals('2023-12-15', $res2['parsed_date']);

        // 2. Syntax invalid
        $resInv1 = $this->dateParser->parse('32/01/2024');
        $this->assertEquals('INVALID_DATE', $resInv1['status']);
        $this->assertNull($resInv1['parsed_date']);

        $resInv2 = $this->dateParser->parse('not-a-date');
        $this->assertEquals('INVALID_DATE', $resInv2['status']);
        $this->assertNull($resInv2['parsed_date']);

        // 3. Implausible future dates rejected without autocorrection
        $resImp1 = $this->dateParser->parse('01/01/3016');
        $this->assertEquals('IMPLAUSIBLE_DATE', $resImp1['status']);
        $this->assertNull($resImp1['parsed_date']);

        $resImp2 = $this->dateParser->parse('10/10/2106');
        $this->assertEquals('IMPLAUSIBLE_DATE', $resImp2['status']);
        $this->assertNull($resImp2['parsed_date']);

        $resImp3 = $this->dateParser->parse('05/05/3024');
        $this->assertEquals('IMPLAUSIBLE_DATE', $resImp3['status']);
        $this->assertNull($resImp3['parsed_date']);
    }

    /**
     * Test Row Hash determinism without row index (Mandatory Correction 1).
     */
    public function test_row_hash_determinism_and_independence_from_row_index(): void
    {
        $rawValues = ['LAMPUNG', 'KAB. LAMPUNG BARAT', 'BALIK BUKIT', 'DESA', '1804042002', 'KUBU PERAHU'];

        $hashAtRow1 = $this->hashService->computeRawContentHash('test_dataset', $rawValues);
        $hashAtRow500 = $this->hashService->computeRawContentHash('test_dataset', $rawValues);

        // Raw content hash MUST be identical regardless of row number
        $this->assertEquals($hashAtRow1, $hashAtRow500);

        // But source_row_identity MUST be unique to the row index
        $id1 = $this->hashService->computeSourceRowIdentity('sha_file', 1);
        $id500 = $this->hashService->computeSourceRowIdentity('sha_file', 500);
        $this->assertNotEquals($id1, $id500);
        $this->assertEquals('sha_file:1', $id1);
        $this->assertEquals('sha_file:500', $id500);
    }
}
