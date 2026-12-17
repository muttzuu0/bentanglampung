SELECT desa_id, kategori, COUNT(*) as c 
FROM operasional.tenaga_kerja 
GROUP BY desa_id, kategori 
ORDER BY c DESC 
LIMIT 5;
