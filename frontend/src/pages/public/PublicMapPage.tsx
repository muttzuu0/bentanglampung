import { useDocumentTitle } from '@/hooks';
import { WebGisExplorer } from '@/components/map/WebGisExplorer';

export function PublicMapPage({ mode = 'wilayah' }: { mode?: 'wilayah' | 'webgis' }) {
  useDocumentTitle(mode === 'webgis' ? 'Peta WebGIS' : 'Peta Wilayah');

  return (
    <div className={`flex flex-col relative w-full ${mode === 'webgis' ? 'min-h-screen' : 'h-full'}`}>
      <WebGisExplorer key={mode} mode={mode} />
    </div>
  );
}
