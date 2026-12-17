
-- Fix Kecamatan (length = 6)
UPDATE master_data.wilayah k
SET geometry = ST_Multi(ST_CollectionExtract(ST_MakeValid((
    SELECT ST_Union(d.geometry)
    FROM master_data.wilayah d
    WHERE LENGTH(d.kode) = 10 AND d.kode LIKE k.kode || '%'
)), 3))
WHERE LENGTH(k.kode) = 6 AND k.kode LIKE '18%';

-- Fix Kabupaten (length = 4)
UPDATE master_data.wilayah k
SET geometry = ST_Multi(ST_CollectionExtract(ST_MakeValid((
    SELECT ST_Union(d.geometry)
    FROM master_data.wilayah d
    WHERE LENGTH(d.kode) = 10 AND d.kode LIKE k.kode || '%'
)), 3))
WHERE LENGTH(k.kode) = 4 AND k.kode LIKE '18%';

-- Fix Coordinates for all levels
UPDATE master_data.wilayah
SET latitude = ST_Y(ST_PointOnSurface(geometry)),
    longitude = ST_X(ST_PointOnSurface(geometry))
WHERE geometry IS NOT NULL AND kode LIKE '18%';

