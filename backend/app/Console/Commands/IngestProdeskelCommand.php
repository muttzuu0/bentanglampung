<?php

namespace App\Console\Commands;

use App\Services\Ingestion\ProdeskelIngestionPipeline;
use Illuminate\Console\Command;
use Throwable;

class IngestProdeskelCommand extends Command
{

    protected $signature = 'data:ingest-prodeskel
                            {--dry-run : Run pipeline in dry-run mode without staging database writes}
                            {--dataset= : Specific dataset_key to ingest}
                            {--source= : Specific source file to ingest}
                            {--run-id= : Optional custom run identifier}
                            {--validate-only : Alias for dry-run validation}';

    protected $description = 'Ingest, validate, stage, and trace Prodeskel raw datasets (Phase C)';

    public function handle(ProdeskelIngestionPipeline $pipeline): int
    {
        $isDryRun = $this->option('dry-run') || $this->option('validate-only');
        $dataset = $this->option('dataset');

        $this->info("==================================================");
        $this->info("BENTANG LAMPUNG — UNIFIED PRODESKEL INGESTION");
        $this->info("Phase C: Staging, Validation, Rejection & Provenance");
        $this->info("Mode: " . ($isDryRun ? "DRY-RUN / VALIDATION ONLY" : "STAGING INGESTION (Database Writes)"));
        if ($dataset) {
            $this->info("Target Dataset: {$dataset}");
        } else {
            $this->info("Target: ALL 43 Authoritative Sources");
        }
        $this->info("==================================================");

        try {
            $startTime = microtime(true);
            $report = $pipeline->run($isDryRun, $dataset);
            $duration = round(microtime(true) - $startTime, 2);

            $this->newLine();
            $this->info("--- EXECUTION COMPLETED ({$duration}s) ---");
            $this->info("Run ID: " . $report['run_id']);
            $this->info("Status: " . strtoupper($report['status']));
            $this->info("Parser Version: " . $report['parser_version']);
            $this->info("Files Processed: " . $report['source_file_count']);
            $this->info("Total Rows Read: " . number_format($report['source_row_count']));
            $this->info("Accepted Rows: " . number_format($report['accepted_row_count']));
            $this->info("Rejected Rows: " . number_format($report['rejected_row_count']));
            $this->info("Pending Rows: " . number_format($report['pending_row_count']));
            $this->info("Master Rows: " . number_format($report['master_row_count']));
            $this->info("Warning Rows: " . number_format($report['warning_row_count']));
            $this->info("True Conflict Groups: " . number_format($report['true_conflict_groups'] ?? 0));
            $this->info("True Conflict Affected Rows: " . number_format($report['true_conflict_affected_rows'] ?? 0));

            $matrix = $report['publication_matrix'] ?? [];
            $this->info("Publication Matrix:");
            $this->info("  - PUBLISH_CANDIDATE: " . number_format($matrix['PUBLISH_CANDIDATE'] ?? 0));
            $this->info("  - CONFLICT_REVIEW_REQUIRED: " . number_format($matrix['CONFLICT_REVIEW_REQUIRED'] ?? 0));
            $this->info("  - NOT_ELIGIBLE: " . number_format($matrix['NOT_ELIGIBLE'] ?? 0));
            $this->info("  - PENDING_CODEBOOK: " . number_format($matrix['PENDING_CODEBOOK'] ?? 0));
            $this->info("  - MASTER_REFERENCE: " . number_format($matrix['MASTER_REFERENCE'] ?? 0));

            $conservation = $report['conservation_check'];
            if ($conservation['is_conserved']) {
                $this->info("Row Conservation: PASS (Read {$conservation['total_read']} == Sum {$conservation['sum_terminal']})");
            } else {
                $this->error("Row Conservation: FAIL (Read {$conservation['total_read']} != Sum {$conservation['sum_terminal']})");
            }

            $headers = ['Dataset Key', 'Rows Read', 'Accepted', 'Rejected', 'Pending', 'Master', 'Conflict Grps', 'Quarantined', 'Status'];
            $tableRows = [];
            foreach ($report['manifest'] as $m) {
                $tableRows[] = [
                    $m['dataset_key'],
                    number_format($m['file_rows']),
                    number_format($m['accepted']),
                    number_format($m['rejected']),
                    number_format($m['pending']),
                    number_format($m['master']),
                    number_format($m['true_conflict_groups'] ?? 0),
                    number_format($m['true_conflict_affected_rows'] ?? 0),
                    $m['status'],
                ];
            }
            $this->table($headers, $tableRows);

            $reportFilename = ($isDryRun ? 'dry_run_report_' : 'staging_ingest_report_') . date('Ymd_His') . '.json';
            $reportPath = storage_path('app/' . $reportFilename);
            file_put_contents($reportPath, json_encode($report, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
            $this->info("Saved report JSON to: {$reportPath}");

            return ($report['status'] === 'completed' || $report['status'] === 'validated') ? Command::SUCCESS : Command::FAILURE;

        } catch (Throwable $e) {
            $this->error("Pipeline Execution Failed: " . $e->getMessage());
            $this->error($e->getTraceAsString());
            return Command::FAILURE;
        }
    }
}
