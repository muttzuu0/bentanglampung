import pandas as pd
import re
from typing import List, Dict, Any

from etl.core.base_validator import BaseValidator
from etl.core.exceptions import ValidationError


class PendudukValidator(BaseValidator):
    """Concrete validator strictly for 'Penduduk dan KK' dataset."""

    def _validate_rules(self, df: pd.DataFrame) -> None:
        """Executes business rules for Penduduk dan KK data.
        
        Since this runs BEFORE transformation (raw extraction), all checks
        are performed on raw string formats without casting or mutating the data.
        """
        errors: List[Dict[str, Any]] = []
        
        errors.extend(self._check_geographic_completeness(df))
        errors.extend(self._check_metrics_completeness(df))
        errors.extend(self._check_metrics_numeric_format(df))
        
        if errors:
            raise ValidationError("Penduduk dan KK business validation failed", details=errors)

    def _check_geographic_completeness(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        errors = []
        required_geo = ["provinsi", "kabupaten", "kecamatan", "status", "kode_desa", "nama_desa", "tanggal"]
        
        for col in required_geo:
            if col in df.columns and df[col].isnull().any():
                errors.append({
                    "rule": "GeographicCompleteness",
                    "column": col,
                    "message": "Geographic anchor columns cannot be null."
                })
        return errors

    def _check_metrics_completeness(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        errors = []
        # Kolom 12 (kepadatan) mungkin opsional, tapi 4 ini wajib ada nilainya (minimal '0')
        required_metrics = ["jumlah_laki", "jumlah_perempuan", "total_penduduk", "jumlah_kk"]
        
        for col in required_metrics:
            if col in df.columns:
                # Cek null atau string kosong. 
                # (Strip digunakan hanya untuk evaluasi, tidak merubah df asli)
                is_empty = df[col].isnull() | (df[col].astype(str).str.strip() == "")
                if is_empty.any():
                    errors.append({
                        "rule": "MetricsCompleteness",
                        "column": col,
                        "message": "Demographic metrics cannot be empty strings or null."
                    })
        return errors

    def _check_metrics_numeric_format(self, df: pd.DataFrame) -> List[Dict[str, Any]]:
        errors = []
        metrics = ["jumlah_laki", "jumlah_perempuan", "total_penduduk", "jumlah_kk"]
        
        # Regex format angka Indonesia (misal: "0", "882", "1.781", "10.000")
        # Mengizinkan angka digit saja, opsional dipisah dengan titik setiap 3 digit.
        indo_num_pattern = r'^\d{1,3}(\.\d{3})*$'
        
        for col in metrics:
            if col in df.columns:
                # Pastikan bukan null sebelum regex (karena null dicover di method sebelumnya)
                valid_mask = df[col].notnull()
                
                # Cek hanya baris yang ada nilainya
                series_to_check = df.loc[valid_mask, col].astype(str).str.strip()
                
                is_invalid_format = ~series_to_check.str.match(indo_num_pattern)
                
                if is_invalid_format.any():
                    errors.append({
                        "rule": "NumericFormatConstraint",
                        "column": col,
                        "message": "Values must represent valid numbers (allowing dot as thousands separator)."
                    })
        return errors
