<?php

namespace Tests\Feature\System;

use App\Models\System\User;
use App\Services\System\AuditLogService;
use Illuminate\Foundation\Testing\DatabaseTransactions;
use Illuminate\Http\Request;
use Tests\TestCase;

class AuditLogTest extends TestCase
{
    use DatabaseTransactions;

    public function test_sensitive_data_redaction()
    {
        $service = app(AuditLogService::class);
        $request = Request::create('/test', 'POST');
        $request->server->set('REMOTE_ADDR', '192.168.1.1');
        
        $oldValues = [
            'name' => 'Old Name',
            'password' => 'oldplainpassword',
            'two_factor_secret' => 'oldsecret'
        ];
        
        $newValues = [
            'name' => 'New Name',
            'password' => 'newplainpassword',
            'two_factor_secret' => 'newsecret',
            'session_id' => '12345'
        ];
        
        $log = $service->log('test_event', null, null, null, $oldValues, $newValues, $request);
        
        $this->assertEquals('[REDACTED]', $log->old_values['password']);
        $this->assertEquals('[REDACTED]', $log->old_values['two_factor_secret']);
        $this->assertEquals('Old Name', $log->old_values['name']);
        
        $this->assertEquals('[REDACTED]', $log->new_values['password']);
        $this->assertEquals('[REDACTED]', $log->new_values['two_factor_secret']);
        $this->assertEquals('[REDACTED]', $log->new_values['session_id']);
        $this->assertEquals('New Name', $log->new_values['name']);
    }
}
