'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import mapboxgl from 'mapbox-gl';
import 'mapbox-gl/dist/mapbox-gl.css';
import { Clinic } from '@/lib/types';
import { getNearbyClinics } from '@/lib/api';

const MAP_TOKEN =
  (
    process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN ||
    process.env.NEXT_PUBLIC_MAPBOX_TOKEN ||
    ''
  ).trim();

// OpenStreetMap fallback style if vector style cannot be fetched
const OSM_FALLBACK_STYLE: mapboxgl.StyleSpecification = {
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

function resolveMapStyle(): string | mapboxgl.StyleSpecification {
  if (MAP_TOKEN.startsWith('pk.')) {
    mapboxgl.accessToken = MAP_TOKEN;
    return 'mapbox://styles/mapbox/streets-v12';
  }
  if (MAP_TOKEN.length > 0) {
    return `https://api.maptiler.com/maps/streets-v2/style.json?key=${encodeURIComponent(MAP_TOKEN)}`;
  }
  return OSM_FALLBACK_STYLE;
}

// Default Anchor Coordinates for SGBIT Belagavi
const SGBIT_BELAGAVI_COORDS = { lat: 15.8497, lng: 74.5165 };

export default function ClinicsPage() {
  const mapContainerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<mapboxgl.Map | null>(null);
  const markersRef = useRef<mapboxgl.Marker[]>([]);
  const fallbackAppliedRef = useRef(false);

  const [clinics, setClinics] = useState<Clinic[]>([]);
  const [loading, setLoading] = useState(true);
  const [userLocation, setUserLocation] = useState<{ lat: number; lng: number }>(SGBIT_BELAGAVI_COORDS);
  const [usingGps, setUsingGps] = useState(false);
  const [filterType, setFilterType] = useState<'all' | 'open' | 'emergency'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedClinic, setSelectedClinic] = useState<Clinic | null>(null);

  useEffect(() => {
    if (typeof navigator !== 'undefined' && navigator.geolocation) {
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const loc = { lat: pos.coords.latitude, lng: pos.coords.longitude };
          setUserLocation(loc);
          setUsingGps(true);
          loadClinics(loc.lat, loc.lng);
        },
        () => {
          loadClinics(SGBIT_BELAGAVI_COORDS.lat, SGBIT_BELAGAVI_COORDS.lng);
        },
        { timeout: 6000 }
      );
    } else {
      loadClinics(SGBIT_BELAGAVI_COORDS.lat, SGBIT_BELAGAVI_COORDS.lng);
    }
  }, []);

  async function loadClinics(lat: number, lng: number) {
    setLoading(true);
    try {
      const data = await getNearbyClinics(lat, lng, undefined, 15);
      setClinics(data);
      if (data.length > 0) {
        setSelectedClinic(data[0]);
      }
    } catch (e) {
      console.error('Failed to load clinics:', e);
    } finally {
      setLoading(false);
    }
  }

  // Initialize interactive vector map (Mapbox token OR MapTiler key OR OSM fallback)
  useEffect(() => {
    if (!mapContainerRef.current) return;

    const map = new mapboxgl.Map({
      container: mapContainerRef.current,
      style: resolveMapStyle(),
      center: [userLocation.lng, userLocation.lat],
      zoom: 13,
    });

    map.on('error', () => {
      if (!fallbackAppliedRef.current) {
        fallbackAppliedRef.current = true;
        try {
          map.setStyle(OSM_FALLBACK_STYLE);
        } catch {
          // ignore
        }
      }
    });

    map.addControl(new mapboxgl.NavigationControl({ visualizePitch: true }), 'top-right');
    mapRef.current = map;

    return () => {
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Re-center map when live GPS resolves
  useEffect(() => {
    if (usingGps && mapRef.current) {
      mapRef.current.flyTo({ center: [userLocation.lng, userLocation.lat], zoom: 13 });
    }
  }, [usingGps, userLocation.lat, userLocation.lng]);

  // Update markers on map
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];

    const userEl = document.createElement('div');
    userEl.className =
      'w-9 h-9 rounded-full bg-brand-orange text-white border-2 border-ink flex items-center justify-center shadow-md';
    userEl.innerHTML = '<span class="material-symbols-outlined text-base">location_on</span>';

    const userMarker = new mapboxgl.Marker(userEl)
      .setLngLat([userLocation.lng, userLocation.lat])
      .setPopup(
        new mapboxgl.Popup({ offset: 15 }).setHTML(
          `<strong style="font-family:Nunito,sans-serif">Your Location</strong><p style="font-size:11px">${
            usingGps ? `${userLocation.lat.toFixed(4)}, ${userLocation.lng.toFixed(4)}` : 'Belagavi, IN'
          }</p>`
        )
      )
      .addTo(map);
    markersRef.current.push(userMarker);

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
        ? 'px-2.5 py-1 rounded-full bg-white text-ink border-2 border-ink border-b-4 flex items-center gap-1 shadow-lg cursor-pointer transform -translate-y-1 transition-transform'
        : 'w-8 h-8 rounded-full bg-pastel-lavender text-ink border-2 border-ink flex items-center justify-center shadow-md cursor-pointer hover:bg-pastel-yellow transition-colors';

      el.innerHTML = isSelected
        ? `<span class="material-symbols-outlined text-sm text-brand-orange">pets</span><span style="font-family:Nunito,sans-serif;font-weight:700;font-size:11px">${clinic.name.split(' ')[0]}</span>`
        : '<span class="material-symbols-outlined text-sm">local_hospital</span>';

      el.addEventListener('click', () => {
        setSelectedClinic(clinic);
        map.flyTo({ center: [clinic.longitude, clinic.latitude], zoom: 14.5 });
      });

      const marker = new mapboxgl.Marker(el)
        .setLngLat([clinic.longitude, clinic.latitude])
        .addTo(map);

      markersRef.current.push(marker);
    });
  }, [clinics, selectedClinic, filterType, searchQuery, userLocation, usingGps]);

  function handleRecenter() {
    if (mapRef.current) {
      mapRef.current.flyTo({ center: [userLocation.lng, userLocation.lat], zoom: 13.5 });
    }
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

  const activeClinic = selectedClinic || filteredClinicsList[0] || clinics[0] || {
    id: 'sample',
    name: 'SGBIT Companion Animal Wellness & Surgical Center',
    address: 'Shivbasav Nagar, Belagavi',
    rating: 4.9,
    distance_km: 1.2,
    open_now: true,
    is_emergency_24x7: false,
    opening_hours: '9:00 AM - 9:00 PM',
    phone: '+91 831 240 8821',
    latitude: 15.8510,
    longitude: 74.5200,
    google_maps_url: 'https://maps.google.com/?q=15.8510,74.5200',
    review_count: 184,
    services: ['Vaccinations & Wellness'],
  };

  return (
    <div className="max-w-md md:max-w-5xl lg:max-w-7xl mx-auto px-4 md:px-8 pt-4 pb-28 md:pb-12 flex flex-col gap-5">
      {/* Top Header */}
      <header className="flex items-center justify-between gap-3">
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
              Interactive vector map navigation with real-time GPS &amp; 24/7 emergency filtering
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="px-3 py-1 rounded-full bg-pastel-mint text-ink border border-ink font-headline text-xs font-bold">
            {usingGps ? 'Live GPS' : 'Belagavi'}
          </span>
        </div>
      </header>

      {/* Main Responsive Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Interactive Map View */}
        <div className="lg:col-span-7 flex flex-col gap-3">
          <div className="relative rounded-2xl border-2 border-ink border-b-4 overflow-hidden h-[360px] md:h-[550px] shadow-sm bg-light-surface-container">
            <div ref={mapContainerRef} className="w-full h-full" />

            <button
              type="button"
              onClick={handleRecenter}
              aria-label="Recenter map"
              className="absolute bottom-4 right-4 z-20 w-11 h-11 rounded-full bg-brand-orange text-on-brand-orange border-2 border-ink border-b-4 flex items-center justify-center shadow-lg transition-transform active:translate-y-0.5"
            >
              <span className="material-symbols-outlined text-xl">my_location</span>
            </button>
          </div>
        </div>

        {/* Right Column: Search, Filter, Selected Clinic Card & Directory */}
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
              placeholder="Search clinic name or address..."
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

          {/* Active Clinic Summary Card */}
          <article className="rounded-2xl bg-brand-orange text-on-brand-orange border-2 border-ink border-b-4 p-4 md:p-5 flex flex-col gap-3.5 shadow-md">
            <div className="flex items-start justify-between gap-2">
              <div className="flex flex-col gap-0.5">
                <h2 className="font-headline font-black text-lg md:text-xl text-ink leading-tight">
                  {activeClinic.name}
                </h2>
                <p className="font-body text-xs text-ink/90 flex items-center gap-1">
                  <span className="material-symbols-outlined text-sm">location_on</span>
                  {activeClinic.address} · {activeClinic.distance_km} km
                </p>
              </div>
              <span className="px-2.5 py-0.5 rounded-full bg-white text-ink border border-ink font-headline text-[10px] font-bold flex items-center gap-1 shrink-0">
                <span className="w-2 h-2 rounded-full bg-success" />
                {activeClinic.open_now ? 'Open Now' : 'Closed'}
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
                  {activeClinic.opening_hours || (activeClinic.is_emergency_24x7 ? 'Open 24 Hours' : '9 AM - 9 PM')}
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
              <a
                href={`tel:${activeClinic.phone}`}
                className="inline-flex items-center justify-center gap-1.5 py-2.5 px-3 rounded-full bg-white text-ink border-2 border-ink font-headline text-xs font-bold transition-transform active:translate-y-0.5 hover:bg-pastel-mint shadow-xs"
              >
                <span className="material-symbols-outlined text-base">call</span>
                <span>Call Clinic</span>
              </a>
            </div>
          </article>

          {/* Responsive Clinic Directory (Visible on Mobile & Desktop) */}
          <div className="flex flex-col gap-2 max-h-[260px] overflow-y-auto pr-1">
            <span className="font-headline text-xs font-bold text-ink">
              Nearby Clinics Directory ({filteredClinicsList.length})
            </span>
            {loading ? (
              <div className="p-4 text-center bg-white rounded-xl border-2 border-ink text-xs font-headline font-bold">
                Searching nearby clinics...
              </div>
            ) : filteredClinicsList.length === 0 ? (
              <div className="p-4 text-center bg-white rounded-xl border-2 border-ink text-xs font-body text-light-on-surface-variant">
                No clinics match your filter. Try clearing search or choosing &quot;All Vets&quot;.
              </div>
            ) : (
              filteredClinicsList.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => {
                    setSelectedClinic(c);
                    mapRef.current?.flyTo({ center: [c.longitude, c.latitude], zoom: 14.5 });
                  }}
                  className={`w-full text-left p-2.5 rounded-xl border-2 border-ink flex items-center justify-between cursor-pointer transition-all ${
                    selectedClinic?.id === c.id
                      ? 'bg-pastel-yellow border-b-4'
                      : 'bg-white hover:bg-light-surface-container-low'
                  }`}
                >
                  <div className="flex flex-col min-w-0">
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
