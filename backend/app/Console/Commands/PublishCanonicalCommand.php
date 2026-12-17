<?php

namespace App\Console\Commands;

use App\Services\Publication\CanonicalPublicationService;
use Illuminate\Console\Command;
use Throwable;

class PublishCanonicalCommand extends Command
{

    protected $signature = 'data:publish-canonical
                            {--ingestion-run= : Staging ingestion run ID to publish from}
                            {--dry-run : Run publication in dry-run mode without operational database writes}
                            {--dataset= : Specific dataset_key to publish}
                            {--validate-only : Alias for dry-run validation}';

    protected $description = 'Deduplicate, type, index, and publish canonical facts from staging (Phase D)';

    public function handle(CanonicalPublicationService $service): int
    {
        ini_set('memory_limit', '1024M');

        $isDryRun = $this->option('dry-run') || $this->option('validate-only');
        $dataset = $this->option('dataset');
        $ingestionRun = $this->option('ingestion-run') ?: CanonicalPublicationService::DEFAULT_INGESTION_RUN_ID;

        $this->info("==================================================");
        $this->info("BENTANG LAMPUNG — CANONICAL OPERATIONAL PUBLICATION");
        $this->info("Phase D: Deduplication, Canonical Facts, Provenance & Activation");
        $this->info("Mode: " . ($isDryRun ? "DRY-RUN / VALIDATION ONLY" : "CANONICAL PUBLICATION (Database Writes)"));
        $this->info("Source Staging Run: {$ingestionRun}");
        if ($dataset) {
            $this->info("Target Dataset: {$dataset}");
        } else {
            $this->info("Target: ALL 35 Public Thematic Datasets");
        }
        $this->info("==================================================");

        try {
            $startTime = microtime(true);
            $report = $service->publish($ingestionRun, $isDryRun, $dataset);
            $duration = round(microtime(true) - $startTime, 2);

            $this->newLine();
            $this->info("--- PUBLICATION EXECUTION COMPLETED ({$duration}s) ---");
            $this->info("Publication Run ID: " . $report['publication_run_id']);
            $this->info("Status: " . strtoupper($report['status']));
            $this->info("Datasets Processed: " . $report['dataset_count']);
            $this->info("Candidate Staging Rows: " . number_format($report['candidate_staging_rows']));
            $this->info("Canonical Fact Rows: " . number_format($report['canonical_fact_rows']));
            $this->info("Duplicate Rows Collapsed: " . number_format($report['duplicate_rows_collapsed']));
            $this->info("Provenance Link Rows: " . number_format($report['provenance_link_rows']));
            $this->info("Quarantined Rows Excluded: " . number_format($report['conflict_rows_excluded']));
            $this->info("Rejected Rows Excluded: " . number_format($report['rejected_rows_excluded']));
            $this->info("Pending Rows Excluded: " . number_format($report['pending_rows_excluded']));
            $this->info("Global Content Fingerprint: " . $report['global_content_fingerprint']);

            $reconciliation = $report['reconciliation_check'];
            if ($reconciliation['candidate_equals_facts_plus_duplicates'] && $reconciliation['provenance_equals_candidates']) {
                $this->info("Reconciliation Equations: PASS (Candidate {$report['candidate_staging_rows']} == Facts {$report['canonical_fact_rows']} + Duplicates {$report['duplicate_rows_collapsed']}; Provenance == Candidate)");
            } else {
                $this->error("Reconciliation Equations: FAIL!");
            }

            $headers = ['Dataset Key', 'Target Table', 'Candidates', 'Canonical Facts', 'Collapsed', 'Provenance', 'Excluded', 'Status'];
            $tableRows = [];
            foreach ($report['datasets'] as $d) {
                $tableRows[] = [
                    $d['dataset_key'],
                    $d['target_table'],
                    number_format($d['candidate_rows'] ?? 0),
                    number_format($d['canonical_fact_rows'] ?? 0),
                    number_format($d['duplicate_rows_collapsed'] ?? 0),
                    number_format($d['provenance_links'] ?? 0),
                    number_format(($d['conflict_rows_excluded'] ?? 0) + ($d['rejected_rows_excluded'] ?? 0)),
                    $d['status'] ?? 'unknown',
                ];
            }
            $this->table($headers, $tableRows);

            $reportFilename = ($isDryRun ? 'canonical_dry_run_report_' : 'canonical_publish_report_') . date('Ymd_His') . '.json';
            $reportPath = storage_path('app/' . $reportFilename);
            file_put_contents($reportPath, json_encode($report, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
            $this->info("Saved report JSON to: {$reportPath}");

            return ($report['status'] === 'active' || $report['status'] === 'validated') ? Command::SUCCESS : Command::FAILURE;

        } catch (Throwable $e) {
            $this->error("Publication Execution Failed: " . $e->getMessage());
            $this->error($e->getTraceAsString());
            return Command::FAILURE;
        }
    }
}
