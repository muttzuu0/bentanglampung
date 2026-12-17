
-- Fix Kecamatan (length = 6)
UPDATE master_data.wilayah k
SET geometry = ST_Multi(ST_CollectionExtract(ST_MakeValid((
    SELECT ST_Buffer(ST_Buffer(ST_Union(d.geometry), 0.00005, 'join=miter'), -0.00005, 'join=miter')
    FROM master_data.wilayah d
    WHERE LENGTH(d.kode) = 10 AND d.kode LIKE k.kode || '%'
)), 3))
WHERE LENGTH(k.kode) = 6 AND k.kode LIKE '18%';

-- Fix Kabupaten (length = 4)
UPDATE master_data.wilayah k
SET geometry = ST_Multi(ST_CollectionExtract(ST_MakeValid((
    SELECT ST_Buffer(ST_Buffer(ST_Union(d.geometry), 0.00005, 'join=miter'), -0.00005, 'join=miter')
    FROM master_data.wilayah d
    WHERE LENGTH(d.kode) = 10 AND d.kode LIKE k.kode || '%'
)), 3))
WHERE LENGTH(k.kode) = 4 AND k.kode LIKE '18%';

