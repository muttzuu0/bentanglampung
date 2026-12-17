function calculateRingArea(ring: number[][]): number {
  if (!ring || ring.length < 3) return 0;
  let area = 0;
  for (let i = 0; i < ring.length - 1; i++) {
    const p1 = ring[i];
    const p2 = ring[i + 1];
    area += p1[0] * p2[1] - p2[0] * p1[1];
  }
  return Math.abs(area) / 2;
}

export function stripInteriorRingsFromGeoJSON(data: any): any {
  if (!data || data.type !== 'FeatureCollection' || !Array.isArray(data.features)) return data;
  return {
    ...data,
    features: data.features.map((feature: any) => {
      const geometry = feature?.geometry;
      if (!geometry) return feature;

      if (geometry.type === 'Polygon') {
        if (!Array.isArray(geometry.coordinates) || geometry.coordinates.length === 0) return feature;
        return {
          ...feature,
          geometry: {
            ...geometry,
            coordinates: [geometry.coordinates[0]],
          },
        };
      }

      if (geometry.type === 'MultiPolygon') {
        if (!Array.isArray(geometry.coordinates)) return feature;
        const cleanedPolygons: any[] = [];
        for (const polygon of geometry.coordinates) {
          if (!Array.isArray(polygon) || polygon.length === 0) continue;
          const exterior = polygon[0];
          if (Array.isArray(exterior) && exterior.length >= 3) {
            const area = calculateRingArea(exterior);
            if (area > 1e-7) {
              cleanedPolygons.push([exterior]);
            }
          }
        }

        if (cleanedPolygons.length === 0 && geometry.coordinates.length > 0) {
          let maxArea = -1;
          let largest: any = null;
          for (const polygon of geometry.coordinates) {
            if (Array.isArray(polygon) && polygon[0]) {
              const a = calculateRingArea(polygon[0]);
              if (a > maxArea) {
                maxArea = a;
                largest = polygon[0];
              }
            }
          }
          if (largest) cleanedPolygons.push([largest]);
        }

        return {
          ...feature,
          geometry: {
            ...geometry,
            coordinates: cleanedPolygons,
          },
        };
      }

      return feature;
    }),
  };
}

export function countInteriorRings(data: any): number {
  if (!data || data.type !== 'FeatureCollection') return 0;
  return data.features.reduce((total: number, feature: any) => {
    const geometry = feature?.geometry;
    if (!geometry) return total;
    if (geometry.type === 'Polygon') return total + Math.max(0, geometry.coordinates.length - 1);
    if (geometry.type === 'MultiPolygon') {
      return total + geometry.coordinates.reduce((sum: number, polygon: any[]) => sum + Math.max(0, polygon.length - 1), 0);
    }
    return total;
  }, 0);
}
