import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import { 
  ShieldAlert, 
  Skull, 
  Sword, 
  Anchor, 
  Users, 
  Activity, 
  Layers, 
  Info, 
  ExternalLink, 
  ChevronRight,
  Map as MapIcon,
  AlertTriangle,
  Target,
  Globe
} from 'lucide-react';
import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';
import { CONFLICTS, Conflict, ConflictType } from './data/conflicts';

function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

const TYPE_CONFIG: Record<ConflictType, { icon: React.ReactNode; label: string; color: string }> = {
  war: { icon: <Sword className="w-4 h-4" />, label: 'Military War', color: '#ef4444' },
  terrorism: { icon: <Skull className="w-4 h-4" />, label: 'Terrorism', color: '#f97316' },
  gang: { icon: <Users className="w-4 h-4" />, label: 'Gang Violence', color: '#eab308' },
  cartel: { icon: <Target className="w-4 h-4" />, label: 'Drug Cartel', color: '#8b5cf6' },
  insurgency: { icon: <ShieldAlert className="w-4 h-4" />, label: 'Insurgency', color: '#3b82f6' },
  piracy: { icon: <Anchor className="w-4 h-4" />, label: 'Piracy', color: '#06b6d4' },
};

const INTENSITY_COLORS = {
  low: '#eab308',
  medium: '#f97316',
  high: '#ef4444',
};

export default function App() {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstance = useRef<L.Map | null>(null);
  const layersRef = useRef<L.LayerGroup[]>([]);
  
  const [activeLayers, setActiveLayers] = useState<Record<ConflictType, boolean>>({
    war: true,
    terrorism: true,
    gang: true,
    cartel: true,
    insurgency: true,
    piracy: true,
  });

  const [selectedConflict, setSelectedConflict] = useState<Conflict | null>(null);
  const [stats, setStats] = useState({
    total: CONFLICTS.length,
    highIntensity: CONFLICTS.filter(c => c.intensity === 'high').length,
    activeWars: CONFLICTS.filter(c => c.type === 'war').length,
  });

  useEffect(() => {
    if (!mapRef.current || mapInstance.current) return;

    // Initialize map
    mapInstance.current = L.map(mapRef.current, {
      center: [20, 0],
      zoom: 3,
      zoomControl: false,
      attributionControl: false,
    });

    // Dark theme tiles
    L.tileLayer('https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png', {
      maxZoom: 19,
    }).addTo(mapInstance.current);

    // Add zoom control to bottom right
    L.control.zoom({ position: 'bottomright' }).addTo(mapInstance.current);

    renderLayers();

    return () => {
      mapInstance.current?.remove();
      mapInstance.current = null;
    };
  }, []);

  useEffect(() => {
    renderLayers();
  }, [activeLayers]);

  const renderLayers = () => {
    if (!mapInstance.current) return;

    // Clear existing layers
    layersRef.current.forEach(layer => layer.remove());
    layersRef.current = [];

    const newLayerGroup = L.layerGroup().addTo(mapInstance.current);

    CONFLICTS.forEach(conflict => {
      if (!activeLayers[conflict.type]) return;

      const color = INTENSITY_COLORS[conflict.intensity];
      let layer: L.Layer;

      if (conflict.shape === 'point') {
        layer = L.circleMarker(conflict.coordinates as L.LatLngExpression, {
          radius: conflict.intensity === 'high' ? 8 : 6,
          fillColor: color,
          color: '#fff',
          weight: 1,
          opacity: 1,
          fillOpacity: 0.8,
        });
      } else if (conflict.shape === 'polygon') {
        layer = L.polygon(conflict.coordinates as L.LatLngExpression[], {
          fillColor: color,
          color: color,
          weight: 2,
          opacity: 0.8,
          fillOpacity: 0.3,
        });
      } else {
        layer = L.polyline(conflict.coordinates as L.LatLngExpression[], {
          color: color,
          weight: 4,
          opacity: 0.8,
          dashArray: '10, 10',
        });
      }

      layer.on('click', () => {
        setSelectedConflict(conflict);
      });

      // Custom Popup
      const popupContent = `
        <div class="p-4 font-sans">
          <div class="flex items-center gap-2 mb-2">
            <span class="text-xs font-mono uppercase px-1.5 py-0.5 rounded bg-zinc-800 border border-zinc-700">
              ${conflict.type}
            </span>
            <span class="text-xs font-mono uppercase px-1.5 py-0.5 rounded" style="background: ${color}22; color: ${color}; border: 1px solid ${color}44">
              ${conflict.intensity} intensity
            </span>
          </div>
          <h3 class="text-lg font-bold text-white mb-1">${conflict.name}</h3>
          <p class="text-sm text-zinc-400 mb-3">${conflict.country}, ${conflict.region}</p>
          <div class="space-y-2">
            <div class="flex justify-between text-xs">
              <span class="text-zinc-500">Casualties:</span>
              <span class="text-zinc-200 font-mono">${conflict.casualties}</span>
            </div>
            <div class="flex justify-between text-xs">
              <span class="text-zinc-500">Fighters:</span>
              <span class="text-zinc-200 font-mono">${conflict.fighters}</span>
            </div>
          </div>
          <button class="mt-4 w-full py-2 bg-zinc-800 hover:bg-zinc-700 text-xs font-bold rounded transition-colors border border-zinc-700">
            VIEW FULL INTEL
          </button>
        </div>
      `;

      layer.bindPopup(popupContent, { closeButton: false });
      newLayerGroup.addLayer(layer);
    });

    layersRef.current.push(newLayerGroup);
  };

  const toggleLayer = (type: ConflictType) => {
    setActiveLayers(prev => ({ ...prev, [type]: !prev[type] }));
  };

  return (
    <div className="flex h-screen w-screen bg-zinc-950 text-zinc-100 font-sans overflow-hidden">
      {/* Sidebar */}
      <aside className="w-80 border-r border-zinc-800 bg-zinc-900/50 flex flex-col z-20">
        <div className="p-6 border-b border-zinc-800">
          <div className="flex items-center gap-2 mb-2">
            <Globe className="w-6 h-6 text-red-500" />
            <h1 className="text-xl font-black tracking-tighter uppercase italic">Global Monitor</h1>
          </div>
          <p className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">Geopolitical Intelligence System v4.2</p>
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-6">
          {/* Stats Grid */}
          <div className="grid grid-cols-2 gap-2">
            <div className="p-3 bg-zinc-900 border border-zinc-800 rounded">
              <p className="text-[10px] text-zinc-500 uppercase font-bold">Total Conflicts</p>
              <p className="text-2xl font-mono font-bold text-white">{stats.total}</p>
            </div>
            <div className="p-3 bg-zinc-900 border border-zinc-800 rounded">
              <p className="text-[10px] text-zinc-500 uppercase font-bold">High Alert</p>
              <p className="text-2xl font-mono font-bold text-red-500">{stats.highIntensity}</p>
            </div>
          </div>

          {/* Layer Controls */}
          <div>
            <h2 className="text-xs font-bold text-zinc-500 uppercase tracking-wider mb-3 flex items-center gap-2">
              <Layers className="w-3 h-3" /> Layer Control
            </h2>
            <div className="space-y-1">
              {(Object.keys(TYPE_CONFIG) as ConflictType[]).map(type => (
                <button
                  key={type}
                  onClick={() => toggleLayer(type)}
                  className={cn(
                    "w-full flex items-center justify-between p-2 rounded text-xs transition-all border",
                    activeLayers[type] 
                      ? "bg-zinc-800 border-zinc-700 text-white" 
                      : "bg-transparent border-transparent text-zinc-500 hover:bg-zinc-800/50"
                  )}
                >
                  <div className="flex items-center gap-3">
                    <div style={{ color: activeLayers[type] ? TYPE_CONFIG[type].color : '#52525b' }}>
                      {TYPE_CONFIG[type].icon}
                    </div>
                    <span className="font-medium">{TYPE_CONFIG[type].label}</span>
                  </div>
                  <div className={cn(
                    "w-2 h-2 rounded-full",
                    activeLayers[type] ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.5)]" : "bg-zinc-700"
                  )} />
                </button>
              ))}
            </div>
          </div>

          {/* Conflict Intel Panel */}
          {selectedConflict ? (
            <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4 duration-300">
              <div className="p-4 bg-zinc-900 border border-zinc-800 rounded-lg relative overflow-hidden">
                <div className="absolute top-0 left-0 w-1 h-full" style={{ backgroundColor: INTENSITY_COLORS[selectedConflict.intensity] }} />
                <div className="flex justify-between items-start mb-2">
                  <h3 className="text-sm font-bold text-white uppercase leading-tight">{selectedConflict.name}</h3>
                  <button onClick={() => setSelectedConflict(null)} className="text-zinc-500 hover:text-white">
                    <ChevronRight className="w-4 h-4 rotate-90" />
                  </button>
                </div>
                <p className="text-[10px] text-zinc-400 mb-4">{selectedConflict.country} | {selectedConflict.region}</p>
                
                <div className="space-y-3">
                  <div>
                    <label className="text-[9px] uppercase font-bold text-zinc-500 block mb-1">Involved Actors</label>
                    <div className="flex flex-wrap gap-1">
                      {selectedConflict.actors.map(actor => (
                        <span key={actor} className="text-[9px] bg-zinc-800 px-1.5 py-0.5 rounded border border-zinc-700">{actor}</span>
                      ))}
                    </div>
                  </div>
                  
                  <div className="grid grid-cols-2 gap-2">
                    <div>
                      <label className="text-[9px] uppercase font-bold text-zinc-500 block">Casualties</label>
                      <p className="text-xs font-mono text-zinc-200">{selectedConflict.casualties}</p>
                    </div>
                    <div>
                      <label className="text-[9px] uppercase font-bold text-zinc-500 block">Fighters</label>
                      <p className="text-xs font-mono text-zinc-200">{selectedConflict.fighters}</p>
                    </div>
                  </div>

                  <div>
                    <label className="text-[9px] uppercase font-bold text-zinc-500 block mb-1">Recent Intelligence</label>
                    <p className="text-[11px] text-zinc-300 leading-relaxed italic">"{selectedConflict.recentEvents}"</p>
                  </div>

                  <a 
                    href={selectedConflict.newsLink} 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="flex items-center justify-center gap-2 w-full py-2 bg-red-600 hover:bg-red-500 text-[10px] font-black uppercase tracking-widest rounded transition-all"
                  >
                    <ExternalLink className="w-3 h-3" /> External Intel Link
                  </a>
                </div>
              </div>
            </div>
          ) : (
            <div className="p-8 border border-dashed border-zinc-800 rounded-lg text-center">
              <Info className="w-8 h-8 text-zinc-700 mx-auto mb-2" />
              <p className="text-xs text-zinc-500">Select a conflict zone on the map to view detailed intelligence reports.</p>
            </div>
          )}
        </div>

        <div className="p-4 border-t border-zinc-800 bg-zinc-950/50">
          <div className="flex items-center justify-between text-[10px] text-zinc-500 font-mono">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
              <span>SYSTEM ONLINE</span>
            </div>
            <span>{new Date().toLocaleTimeString()}</span>
          </div>
        </div>
      </aside>

      {/* Main Map Area */}
      <main className="flex-1 relative dashboard-grid">
        <div ref={mapRef} className="absolute inset-0 z-10" />
        
        {/* Map Overlays */}
        <div className="absolute top-6 right-6 z-20 space-y-2">
          <div className="bg-zinc-900/80 backdrop-blur border border-zinc-800 p-3 rounded shadow-2xl">
            <h4 className="text-[10px] font-bold text-zinc-500 uppercase mb-2">Intensity Legend</h4>
            <div className="space-y-2">
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-red-500" />
                <span className="text-[10px] uppercase font-medium">High Conflict</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-orange-500" />
                <span className="text-[10px] uppercase font-medium">Medium Conflict</span>
              </div>
              <div className="flex items-center gap-2">
                <div className="w-3 h-3 rounded-full bg-yellow-500" />
                <span className="text-[10px] uppercase font-medium">Low Conflict</span>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Status Bar */}
        <div className="absolute bottom-6 left-6 z-20 flex gap-4">
          <div className="bg-zinc-900/80 backdrop-blur border border-zinc-800 px-4 py-2 rounded flex items-center gap-3">
            <Activity className="w-4 h-4 text-red-500" />
            <div className="flex flex-col">
              <span className="text-[8px] text-zinc-500 uppercase font-bold">Global Activity Index</span>
              <span className="text-xs font-mono font-bold">78.4% CRITICAL</span>
            </div>
          </div>
          <div className="bg-zinc-900/80 backdrop-blur border border-zinc-800 px-4 py-2 rounded flex items-center gap-3">
            <MapIcon className="w-4 h-4 text-blue-500" />
            <div className="flex flex-col">
              <span className="text-[8px] text-zinc-500 uppercase font-bold">Map Projection</span>
              <span className="text-xs font-mono font-bold">MERCATOR_WGS84</span>
            </div>
          </div>
        </div>

        {/* Scanning Effect Overlay */}
        <div className="absolute inset-0 pointer-events-none z-30 opacity-10">
          <div className="h-1 w-full bg-blue-500/20 absolute top-0 animate-[scan_4s_linear_infinite]" />
        </div>
      </main>

      <style>{`
        @keyframes scan {
          from { top: 0; }
          to { top: 100%; }
        }
      `}</style>
    </div>
  );
}
