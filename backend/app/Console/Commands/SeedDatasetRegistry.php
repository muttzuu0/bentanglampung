<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Database\Seeders\DatasetRegistrySeeder;

class SeedDatasetRegistry extends Command
{
    protected $signature = 'prodeskel:seed-registry';
    protected $description = 'Seed canonical dataset registries into system.dataset_registries';

    public function handle()
    {
        $this->info('Seeding canonical dataset registries from backend/config/canonical_datasets.php...');

        $seeder = new DatasetRegistrySeeder();
        $seeder->setCommand($this);
        $seeder->run();

        return 0;
    }
}
