import { useEffect, useRef, useState } from 'react';
import Globe, { type GlobeMethods } from 'react-globe.gl';
import { EARTH_TEXTURE_URLS, GLOBE_ARCS, GLOBE_HUBS } from '../../data/globeHubs';
import { audioEngine } from '../../lib/audioEngine';
import type { GlobeHub } from '../../types/portfolio';

interface ReactGlobeOverlayProps {
  activeHubId: string;
  onSelectHub: (hub: GlobeHub) => void;
}

export function ReactGlobeOverlay({ activeHubId, onSelectHub }: ReactGlobeOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const globeRef = useRef<GlobeMethods | undefined>(undefined);
  const [size, setSize] = useState({ width: 560, height: 420 });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const updateSize = () => {
      setSize({
        width: el.clientWidth || 560,
        height: el.clientHeight || 420,
      });
    };
    updateSize();
    const ro = new ResizeObserver(updateSize);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const hub = GLOBE_HUBS.find((h) => h.id === activeHubId) || GLOBE_HUBS[0];
    globeRef.current?.pointOfView(
      { lat: hub.lat, lng: hub.lng, altitude: 2.05 },
      900
    );
  }, [activeHubId]);

  return (
    <div ref={containerRef} className="relative h-full w-full overflow-hidden">
      <Globe
        ref={globeRef}
        width={size.width}
        height={size.height}
        backgroundColor="rgba(0,0,0,0)"
        globeImageUrl={EARTH_TEXTURE_URLS.blueMarble}
        bumpImageUrl={EARTH_TEXTURE_URLS.topology}
        showAtmosphere
        atmosphereColor="#22d3ee"
        atmosphereAltitude={0.18}
        pointsData={GLOBE_HUBS}
        pointLat="lat"
        pointLng="lng"
        pointLabel={(obj) => (obj as GlobeHub).city}
        pointColor={(obj) => ((obj as GlobeHub).isOrigin ? '#eab308' : '#22d3ee')}
        pointAltitude={(obj) => ((obj as GlobeHub).isOrigin ? 0.08 : 0.05)}
        pointRadius={0.65}
        onPointClick={(obj) => {
          audioEngine.playClick();
          onSelectHub(obj as GlobeHub);
        }}
        arcsData={GLOBE_ARCS}
        arcStartLat="startLat"
        arcStartLng="startLng"
        arcEndLat="endLat"
        arcEndLng="endLng"
        arcColor="color"
        arcStroke={0.6}
        arcDashLength={0.45}
        arcDashGap={0.22}
        arcDashAnimateTime={2400}
        ringsData={GLOBE_HUBS.filter((h) => h.isOrigin)}
        ringLat="lat"
        ringLng="lng"
        ringColor={() => '#22d3ee'}
        ringMaxRadius={6}
        ringPropagationSpeed={2}
        onGlobeReady={() => {
          const controls = globeRef.current?.controls();
          if (controls) {
            controls.enableZoom = false;
            controls.autoRotate = true;
            controls.autoRotateSpeed = 0.55;
          }
          globeRef.current?.pointOfView({ lat: 14, lng: 107, altitude: 2.1 }, 0);
        }}
      />
    </div>
  );
}
