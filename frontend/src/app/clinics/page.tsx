'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';
import Link from 'next/link';
import * as maplibregl from 'maplibre-gl';
import 'maplibre-gl/dist/maplibre-gl.css';
import { Clinic } from '@/lib/types';
import { getNearbyClinics } from '@/lib/api';

const MAP_TOKEN = (
  process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN ||
  process.env.NEXT_PUBLIC_MAPBOX_TOKEN ||
  ''
).trim();

const OSM_RASTER_STYLE: maplibregl.StyleSpecification = {
  version: 8,
  sources: {
    osm: {
      type: 'raster',
      tiles: ['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],
      tileSize: 256,
      attribution: '&copy; OpenStreetMap contributors',
    },
  },
  layers: [
    {
      id: 'osm-tiles',
      type: 'raster',
      source: 'osm',
      minzoom: 0,
      maxzoom: 19,
    },
  ],
};

function resolveMapStyle(): string | maplibregl.StyleSpecification {
  if (MAP_TOKEN && !MAP_TOKEN.startsWith('pk.')) {
    return `https://api.maptiler.com/maps/streets-v2/style.json?key=${encodeURIComponent(MAP_TOKEN)}`;
  }
  return OSM_RASTER_STYLE;
}

/** Generate a GeoJSON polygon circle around [lng, lat] with given radius in km to highlight user area. */
function buildUserRadiusGeoJSON(lng: number, lat: number, radiusKm = 1.2): GeoJSON.FeatureCollection {
  const points = 64;
  const coords: number[][] = [];
  const distX = radiusKm / (111.32 * Math.max(0.2, Math.cos((lat * Math.PI) / 180)));
  const distY = radiusKm / 110.574;
  for (let i = 0; i <= points; i++) {
    const theta = (i / points) * (2 * Math.PI);
    coords.push([lng + distX * Math.cos(theta), lat + distY * Math.sin(theta)]);
  }
  return {
    type: 'FeatureCollection',
    features: [
      {
        type: 'Feature',
        geometry: { type: 'Polygon', coordinates: [coords] },
        properties: {},
      },
    ],
  };
}

const BELAGAVI_DEFAULT = { lat: 15.8497, lng: 74.5165 };

export default function ClinicsPage() {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const userMarkerRef = useRef<maplibregl.Marker | null>(null);
  const clinicMarkersRef = useRef<maplibregl.Marker[]>([]);
  const fallbackAppliedRef = useRef(false);

  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number }>(BELAGAVI_DEFAULT);
  const [usingGps, setUsingGps] = useState(false);
  const [locating, setLocating] = useState(false);
  const [radiusKm, setRadiusKm] = useState<number>(15);
  const [filterType, setFilterType] = useState<'all' | 'open' | 'emergency'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClinic, setSelectedClinic] = useState<Clinic | null>(null);
  const [mapReady, setMapReady] = useState(false);

  const loadClinics = useCallback(async (lat: number, lng: number, radius: number) => {
    setLoading(true);
    try {
      const data = await getNearbyClinics(lat, lng, undefined, radius);
      setClinics(data);
      setSelectedClinic(data.length > 0 ? data[0] : null);
    } catch (err) {
      console.error('Failed to load real clinics:', err);
      setClinics([]);
      setSelectedClinic(null);
    } finally {
      setLoading(false);
    }
  }, []);

  const requestUserGps = useCallback(
    (activeRadius = radiusKm) => {
      if (typeof navigator === 'undefined' || !navigator.geolocation) {
        loadClinics(BELAGAVI_DEFAULT.lat, BELAGAVI_DEFAULT.lng, activeRadius);
        return;
      }
      setLocating(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setUserLocation(loc);
          setUsingGps(true);
          setLocating(false);
          loadClinics(loc.lat, loc.lng, activeRadius);
          mapRef.current?.flyTo({ center: [loc.lng, loc.lat], zoom: 13.5 });
        },
        () => {
          setUsingGps(false);
          setLocating(false);
          loadClinics(BELAGAVI_DEFAULT.lat, BELAGAVI_DEFAULT.lng, activeRadius);
        },
        { enableHighAccuracy: true, timeout: 7000, maximumAge: 30000 }
      );
    },
    [loadClinics, radiusKm]
  );

  useEffect(() => {
    requestUserGps(15);
  }, []);

  // Initialize MapLibre GL map
  useEffect(() => {
    const container = mapContainerRef.current;
    if (!container) return;

    const map = new maplibregl.Map({
      container,
      style: resolveMapStyle(),
      center: [userLocation.lng, userLocation.lat],
      zoom: 13,
      attributionControl: { compact: true },
    });

    map.addControl(new maplibregl.NavigationControl({ visualizePitch: true }), 'top-right');

    const ensureUserRadiusLayer = () => {
      try {
        const data = buildUserRadiusGeoJSON(userLocation.lng, userLocation.lat, 1.2);
        const existing = map.getSource('user-radius') as maplibregl.GeoJSONSource | undefined;
        if (existing) {
          existing.setData(data);
        } else {
          map.addSource('user-radius', { type: 'geojson', data });
          map.addLayer({
            id: 'user-radius-fill',
            type: 'fill',
            source: 'user-radius',
            paint: {
              'fill-color': '#2563EB',
              'fill-opacity': 0.14,
            },
          });
          map.addLayer({
            id: 'user-radius-outline',
            type: 'line',
            source: 'user-radius',
            paint: {
              'line-color': '#2563EB',
              'line-width': 2.5,
              'line-dasharray': [2, 2],
            },
          });
        }
      } catch {
        // style still loading
      }
    };

    map.on('load', () => {
      setMapReady(true);
      map.resize();
      ensureUserRadiusLayer();
    });

    map.on('style.load', () => {
      ensureUserRadiusLayer();
    });

    map.on('error', () => {
      if (!fallbackAppliedRef.current) {
        fallbackAppliedRef.current = true;
        try {
          map.setStyle(OSM_RASTER_STYLE);
        } catch {
          // ignore
        }
      }
    });

    const resizeObserver = new ResizeObserver(() => {
      map.resize();
    });
    resizeObserver.observe(container);

    mapRef.current = map;

    return () => {
      resizeObserver.disconnect();
      map.remove();
      mapRef.current = null;
      setMapReady(false);
    };
  }, []);

  // Update highlighted user location marker + radius ring whenever coordinates update
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    // Update highlight radius layer
    try {
      const src = map.getSource('user-radius') as maplibregl.GeoJSONSource | undefined;
      if (src) {
        src.setData(buildUserRadiusGeoJSON(userLocation.lng, userLocation.lat, 1.2));
      }
    } catch {
      // ignore if style not yet ready
    }

    if (userMarkerRef.current) {
      userMarkerRef.current.remove();
    }

    // Prominent highlighted user location marker with pulsing radar ring + label
    const userEl = document.createElement('div');
    userEl.className = 'relative flex flex-col items-center cursor-pointer';
    userEl.innerHTML = `
      <span style="font-family:Nunito,sans-serif;" class="mb-1 px-2 py-0.5 rounded-full bg-blue-600 text-white border-2 border-ink text-[10px] font-black shadow-md whitespace-nowrap">
        ${usingGps ? 'YOU (LIVE GPS)' : 'YOUR AREA'}
      </span>
      <div class="relative flex items-center justify-center">
        <span class="absolute w-11 h-11 rounded-full bg-blue-500/35 animate-ping"></span>
        <span class="absolute w-8 h-8 rounded-full bg-blue-500/25 border border-blue-600"></span>
        <div class="relative w-6 h-6 rounded-full bg-blue-600 border-2 border-white shadow-lg flex items-center justify-center">
          <span class="w-2.5 h-2.5 rounded-full bg-white"></span>
        </div>
      </div>
    `;

    const marker = new maplibregl.Marker({ element: userEl, anchor: 'bottom' })
      .setLngLat([userLocation.lng, userLocation.lat])
      .setPopup(
        new maplibregl.Popup({ offset: 22 }).setHTML(
          `<div style="font-family:Nunito,sans-serif;padding:2px 4px;">
            <strong>${usingGps ? 'Your Live GPS Location' : 'Belagavi Center'}</strong>
            <p style="font-size:11px;margin-top:2px;">${userLocation.lat.toFixed(5)}, ${userLocation.lng.toFixed(5)}</p>
          </div>`
        )
      )
      .addTo(map);

    userMarkerRef.current = marker;
  }, [userLocation.lat, userLocation.lng, usingGps, mapReady]);

  // Update real veterinary clinic markers
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    clinicMarkersRef.current.forEach((m) => m.remove());
    clinicMarkersRef.current = [];

    const visibleClinics = clinics.filter((c) => {
      const q = searchQuery.toLowerCase();
      const matchesSearch =
        c.name.toLowerCase().includes(q) || c.address.toLowerCase().includes(q);
      const matchesFilter =
        filterType === 'all'
          ? true
          : filterType === 'open'
          ? c.open_now
          : c.is_emergency_24x7;
      return matchesSearch && matchesFilter;
    });

    visibleClinics.forEach((clinic) => {
      const isSelected = selectedClinic?.id === clinic.id;
      const el = document.createElement('div');
      el.className = isSelected
        ? 'px-2.5 py-1 rounded-full bg-brand-orange text-ink border-2 border-ink border-b-4 flex items-center gap-1 shadow-lg cursor-pointer transform -translate-y-1 transition-transform'
        : 'w-9 h-9 rounded-full bg-white text-ink border-2 border-ink flex items-center justify-center shadow-md cursor-pointer hover:bg-pastel-yellow transition-colors';

      el.innerHTML = isSelected
        ? `<span class="material-symbols-outlined text-sm text-ink">local_hospital</span><span style="font-family:Nunito,sans-serif;font-weight:800;font-size:11px">${clinic.name.slice(0, 18)}</span>`
        : '<span class="material-symbols-outlined text-base text-brand-orange">local_hospital</span>';

      el.addEventListener('click', () => {
        setSelectedClinic(clinic);
        map.flyTo({ center: [clinic.longitude, clinic.latitude], zoom: 14.5 });
      });

      const marker = new maplibregl.Marker({ element: el })
        .setLngLat([clinic.longitude, clinic.latitude])
        .addTo(map);

      clinicMarkersRef.current.push(marker);
    });
  }, [clinics, selectedClinic, filterType, searchQuery, mapReady]);

  function handleRecenter() {
    if (mapRef.current) {
      mapRef.current.flyTo({ center: [userLocation.lng, userLocation.lat], zoom: 13.5 });
    }
  }

  function handleRadiusChange(nextRadius: number) {
    setRadiusKm(nextRadius);
    loadClinics(userLocation.lat, userLocation.lng, nextRadius);
  }

  const filteredClinicsList = clinics.filter((c) => {
    const q = searchQuery.toLowerCase();
    const matchesSearch =
      c.name.toLowerCase().includes(q) || c.address.toLowerCase().includes(q);
    const matchesFilter =
      filterType === 'all'
        ? true
        : filterType === 'open'
        ? c.open_now
        : c.is_emergency_24x7;
    return matchesSearch && matchesFilter;
  });

  const activeClinic = selectedClinic || filteredClinicsList[0] || null;

  return (
    <div className="max-w-md md:max-w-5xl lg:max-w-7xl mx-auto px-4 md:px-8 pt-4 pb-28 md:pb-12 flex flex-col gap-5">
      {/* Top Header */}
      <header className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-3">
          <Link
            href="/dashboard"
            aria-label="Back to Home"
            className="inline-flex items-center justify-center w-10 h-10 rounded-full bg-white text-ink border-2 border-ink border-b-4 transition-transform active:translate-y-0.5"
          >
            <span className="material-symbols-outlined text-xl">chevron_left</span>
          </Link>
          <div>
            <h1 className="font-headline font-black text-xl md:text-2xl text-ink">
              Nearest Veterinary Clinic Finder
            </h1>
            <p className="font-body text-xs text-light-on-surface-variant hidden sm:block">
              Real OpenStreetMap &amp; verified veterinary hospitals around your live location
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => requestUserGps(radiusKm)}
            disabled={locating}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full border-2 border-ink font-headline text-xs font-bold transition-transform active:translate-y-0.5 ${
              usingGps ? 'bg-pastel-mint text-ink' : 'bg-pastel-yellow text-ink hover:bg-brand-orange'
            }`}
          >
            <span className="material-symbols-outlined text-sm text-blue-700">
              {locating ? 'progress_activity' : 'my_location'}
            </span>
            <span>{locating ? 'Locating...' : usingGps ? 'Live GPS Highlighted' : 'Use My Live GPS'}</span>
          </button>

          <select
            value={radiusKm}
            onChange={(e) => handleRadiusChange(Number(e.target.value))}
            aria-label="Search radius"
            className="px-2.5 py-1.5 rounded-full bg-white border-2 border-ink font-headline text-xs font-bold text-ink"
          >
            <option value={10}>10 km</option>
            <option value={15}>15 km</option>
            <option value={30}>30 km</option>
          </select>
        </div>
      </header>

      {/* Main Responsive Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Interactive MapLibre Vector/OSM Map */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="relative rounded-2xl border-2 border-ink border-b-4 overflow-hidden h-[380px] md:h-[560px] shadow-sm bg-light-surface-container">
            <div ref={mapContainerRef} className="w-full h-full min-h-[380px]" />

            {/* User Coordinates Pill Overlay */}
            <div className="absolute top-3 left-3 z-10 px-3 py-1.5 rounded-full bg-white/95 border-2 border-ink shadow-sm flex items-center gap-2 text-[11px] font-headline font-bold text-ink">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse" />
              <span>
                {usingGps ? 'Your GPS' : 'Default'}: {userLocation.lat.toFixed(4)}, {userLocation.lng.toFixed(4)}
              </span>
            </div>

            {/* Recenter Button */}
            <button
              type="button"
              onClick={handleRecenter}
              aria-label="Recenter on your location"
              title="Recenter on your location"
              className="absolute bottom-4 right-4 z-10 inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-blue-600 text-white border-2 border-ink border-b-4 font-headline text-xs font-bold shadow-lg transition-transform active:translate-y-0.5 hover:bg-blue-700"
            >
              <span className="material-symbols-outlined text-base">my_location</span>
              <span>My Location</span>
            </button>
          </div>
        </div>

        {/* Right Column: Search, Filter, Active Clinic & Real Directory */}
        <div className="lg:col-span-5 flex flex-col gap-4">
          <form
            role="search"
            onSubmit={(e) => e.preventDefault()}
            className="flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-white border-2 border-ink border-b-4 shadow-sm"
          >
            <span className="material-symbols-outlined text-ink text-base">search</span>
            <input
              type="search"
              aria-label="Search veterinary clinics"
              placeholder="Filter real clinics by name or road..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent border-none p-0 focus:outline-none focus:ring-0 font-body text-xs text-ink placeholder:text-light-on-surface-variant"
            />
          </form>

          {/* Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1">
            <button
              type="button"
              onClick={() => setFilterType('all')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full border-2 border-ink border-b-4 font-headline text-xs font-bold whitespace-nowrap shrink-0 transition-transform active:translate-y-0.5 ${
                filterType === 'all' ? 'bg-pastel-lavender text-ink' : 'bg-white text-light-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-sm">local_hospital</span>
              <span>All Vets ({clinics.length})</span>
            </button>

            <button
              type="button"
              onClick={() => setFilterType('open')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full border-2 border-ink border-b-4 font-headline text-xs font-bold whitespace-nowrap shrink-0 transition-transform active:translate-y-0.5 ${
                filterType === 'open' ? 'bg-pastel-pink text-ink' : 'bg-white text-light-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-sm">schedule</span>
              <span>Open Now</span>
            </button>

            <button
              type="button"
              onClick={() => setFilterType('emergency')}
              className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full border-2 border-ink border-b-4 font-headline text-xs font-bold whitespace-nowrap shrink-0 transition-transform active:translate-y-0.5 ${
                filterType === 'emergency' ? 'bg-pastel-yellow text-ink' : 'bg-white text-light-on-surface-variant'
              }`}
            >
              <span className="material-symbols-outlined text-sm">emergency</span>
              <span>24x7 Emergency</span>
            </button>
          </div>

          {/* Active Selected Real Clinic Card */}
          {loading ? (
            <div className="rounded-2xl bg-white border-2 border-ink border-b-4 p-6 text-center flex flex-col items-center gap-2 shadow-sm">
              <span className="material-symbols-outlined text-3xl text-brand-orange animate-spin">progress_activity</span>
              <p className="font-headline text-xs font-bold text-ink">
                Fetching real veterinary clinics near you...
              </p>
            </div>
          ) : activeClinic ? (
            <article className="rounded-2xl bg-brand-orange text-on-brand-orange border-2 border-ink border-b-4 p-4 md:p-5 flex flex-col gap-3.5 shadow-md">
              <div className="flex items-start justify-between gap-2">
                <div className="flex flex-col gap-0.5">
                  <h2 className="font-headline font-black text-lg md:text-xl text-ink leading-tight">
                    {activeClinic.name}
                  </h2>
                  <p className="font-body text-xs text-ink/90 flex items-center gap-1">
                    <span className="material-symbols-outlined text-sm shrink-0">location_on</span>
                    <span>{activeClinic.address} · {activeClinic.distance_km} km</span>
                  </p>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-white text-ink border border-ink font-headline text-[10px] font-bold flex items-center gap-1 shrink-0">
                  <span className="w-2 h-2 rounded-full bg-success" />
                  {activeClinic.open_now ? 'Open' : 'Closed'}
                </span>
              </div>

              <div className="rounded-xl bg-white text-ink border-2 border-ink p-2.5 grid grid-cols-3 gap-2 text-center">
                <div className="flex flex-col">
                  <span className="font-body text-[10px] text-light-on-surface-variant">Rating</span>
                  <span className="font-headline font-bold text-sm text-ink">{activeClinic.rating} ★</span>
                </div>
                <div className="flex flex-col border-x border-light-outline-variant">
                  <span className="font-body text-[10px] text-light-on-surface-variant">Distance</span>
                  <span className="font-headline font-bold text-sm text-ink">{activeClinic.distance_km} km</span>
                </div>
                <div className="flex flex-col">
                  <span className="font-body text-[10px] text-light-on-surface-variant">Hours</span>
                  <span className="font-headline font-bold text-xs text-ink truncate pt-0.5">
                    {activeClinic.opening_hours || (activeClinic.is_emergency_24x7 ? 'Open 24 Hours' : 'See map')}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <a
                  href={`https://www.google.com/maps/dir/?api=1&destination=${activeClinic.latitude},${activeClinic.longitude}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-white text-ink border-2 border-ink font-headline text-xs font-bold transition-transform active:translate-y-0.5 hover:bg-pastel-yellow shadow-xs"
                >
                  <span className="material-symbols-outlined text-base">directions</span>
                  <span>Directions</span>
                </a>
                {activeClinic.phone && activeClinic.phone !== 'See map listing' && activeClinic.phone !== 'Not listed' ? (
                  <a
                    href={`tel:${activeClinic.phone}`}
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-white text-ink border-2 border-ink font-headline text-xs font-bold transition-transform active:translate-y-0.5 hover:bg-pastel-mint shadow-xs"
                  >
                    <span className="material-symbols-outlined text-base">call</span>
                    <span>Call Clinic</span>
                  </a>
                ) : (
                  <a
                    href={`https://www.openstreetmap.org/?mlat=${activeClinic.latitude}&mlon=${activeClinic.longitude}#map=17/${activeClinic.latitude}/${activeClinic.longitude}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-white text-ink border-2 border-ink font-headline text-xs font-bold transition-transform active:translate-y-0.5 hover:bg-pastel-mint shadow-xs"
                  >
                    <span className="material-symbols-outlined text-base">map</span>
                    <span>Open Map</span>
                  </a>
                )}
              </div>
            </article>
          ) : (
            <div className="rounded-2xl bg-white border-2 border-ink border-b-4 p-5 text-center flex flex-col items-center gap-2 shadow-sm">
              <span className="material-symbols-outlined text-3xl text-brand-orange">location_searching</span>
              <p className="font-headline text-sm font-bold text-ink">
                No mapped veterinary clinics within {radiusKm} km
              </p>
              <button
                type="button"
                onClick={() => handleRadiusChange(30)}
                className="px-4 py-1.5 rounded-full bg-pastel-yellow border-2 border-ink font-headline text-xs font-bold"
              >
                Expand Radius to 30 km
              </button>
            </div>
          )}

          {/* Real Nearby Clinics Directory */}
          <div className="flex flex-col gap-2 max-h-[260px] overflow-y-auto pr-1">
            <span className="font-headline text-xs font-bold text-ink">
              Real Clinics Near You ({filteredClinicsList.length})
            </span>
            {!loading && filteredClinicsList.length === 0 ? (
              <div className="p-4 text-center bg-white rounded-xl border-2 border-ink text-xs font-body text-light-on-surface-variant">
                No clinics match your filter.
              </div>
            ) : (
              filteredClinicsList.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedClinic(c);
                    mapRef.current?.flyTo({ center: [c.longitude, c.latitude], zoom: 15 });
                  }}
                  className={`w-full text-left p-2.5 rounded-xl border-2 border-ink flex items-center justify-between cursor-pointer transition-all ${
                    selectedClinic?.id === c.id
                      ? 'bg-pastel-yellow border-b-4'
                      : 'bg-white hover:bg-light-surface-container-low'
                  }`}
                >
                  <div className="flex flex-col min-w-0 pr-2">
                    <span className="font-headline font-bold text-xs text-ink truncate">{c.name}</span>
                    <span className="font-body text-[10px] text-light-on-surface-variant truncate">{c.address}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <span className="font-mono text-[11px] font-bold text-ink">{c.distance_km} km</span>
                    <span className="material-symbols-outlined text-sm text-light-primary">chevron_right</span>
                  </div>
                </button>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
