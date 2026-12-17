

import {
  MapContainer as LeafletMapContainer,
  ZoomControl,
} from 'react-leaflet';
import { cn } from '@/utils';
import { mapConfig } from '@/config';
import 'leaflet/dist/leaflet.css';

interface MapContainerProps {
  className?: string;
  children?: React.ReactNode;
}

export function MapContainer({ className, children }: MapContainerProps) {
  return (
    <div className={cn('relative w-full h-full', className)}>
      <LeafletMapContainer
        center={mapConfig.defaultCenter}
        zoom={mapConfig.defaultZoom}
        minZoom={mapConfig.minZoom}
        maxZoom={mapConfig.maxZoom}
        className="w-full h-full z-0"
        zoomControl={false}
      >
        <ZoomControl position="topright" />

        {children}
      </LeafletMapContainer>
    </div>
  );
}
