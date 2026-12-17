<?php

namespace App\Models\System;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Builder;

class DatasetRegistry extends Model
{
    protected $table = 'system.dataset_registries';

    protected $guarded = ['id'];

    const STATUS_VERIFIED = 'verified';
    const STATUS_PENDING_VERIFICATION = 'pending_verification';
    const STATUS_DISABLED = 'disabled';

    const READINESS_READY = 'ready';
    const READINESS_NOT_INGESTED = 'not_ingested';
    const READINESS_PENDING_SEMANTICS = 'pending_semantics';
    const READINESS_MASTER_ONLY = 'master_only';

    const TYPE_FLAT = 'flat';
    const TYPE_DIMENSIONAL = 'dimensional';
    const TYPE_MASTER = 'master';

    const CONFIDENCE_HIGH = 'HIGH';
    const CONFIDENCE_LOW = 'LOW';

    const EVIDENCE_RAW_PLUS_PARSER = 'raw_plus_parser';
    const EVIDENCE_OFFICIAL_CODEBOOK = 'official_codebook';
    const EVIDENCE_UNKNOWN = 'unknown';

    protected $casts = [
        'dimension_fields' => 'array',
        'natural_key' => 'array',
        'indicator_definitions' => 'array',
        'attribute_definitions' => 'array',
        'evidence_sources' => 'array',
        'presentation_order' => 'integer',
        'is_public' => 'boolean',
        'is_active' => 'boolean',
    ];

    public function scopeVerified(Builder $query): Builder
    {
        return $query->where('definition_status', self::STATUS_VERIFIED);
    }

    public function scopePublic(Builder $query): Builder
    {
        return $query->where('is_public', true);
    }

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('is_active', true);
    }

    public function scopeDomain(Builder $query, string $domain): Builder
    {
        return $query->where('canonical_domain', $domain);
    }

    public function scopePresentationCategory(Builder $query, string $category): Builder
    {
        return $query->where('presentation_category', $category);
    }

    public function scopePublicationGate(Builder $query): Builder
    {
        return $query->where('is_active', true)
            ->where('is_public', true)
            ->where('public_readiness', self::READINESS_READY)
            ->where('definition_status', self::STATUS_VERIFIED)
            ->where('semantic_confidence', self::CONFIDENCE_HIGH)
            ->where('dataset_type', '!=', self::TYPE_MASTER);
    }

    public function scopeReady(Builder $query): Builder
    {
        return $query->where('public_readiness', self::READINESS_READY);
    }

    public function scopeThematic(Builder $query): Builder
    {
        return $query->where('dataset_type', '!=', self::TYPE_MASTER);
    }

    public function isVerified(): bool
    {
        return $this->definition_status === self::STATUS_VERIFIED;
    }

    public function isReady(): bool
    {
        return $this->public_readiness === self::READINESS_READY;
    }

    public function isDimensional(): bool
    {
        return $this->dataset_type === self::TYPE_DIMENSIONAL;
    }

    public function isFlat(): bool
    {
        return $this->dataset_type === self::TYPE_FLAT;
    }

    public function getIndicatorIds(): array
    {
        return array_column($this->indicator_definitions ?? [], 'id');
    }
}
