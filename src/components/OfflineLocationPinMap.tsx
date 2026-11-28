import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Building2,
  ChevronDown,
  ChevronUp,
  Crosshair,
  Hand,
  Landmark,
  ListTree,
  Map as MapIcon,
  MapPin,
  Navigation,
  Plus,
  RotateCcw,
  Search,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import {
  ARABIAN_SEA_COAST_BAND,
  PAKISTAN_CITY_ROADS,
  PAKISTAN_HIGHWAYS,
  PAKISTAN_LOCATIONS,
  PAKISTAN_OUTER_BORDER_COORDS,
  PAKISTAN_PROVINCES_LIST,
  PAKISTAN_PROVINCE_POLYGONS,
  PAKISTAN_REGION_PRESETS,
  PAKISTAN_RIVERS,
  getCityAddressHierarchy,
  mapGeoToRawPercent,
  mapSvgPercentToGeo,
  searchAddressEntries,
  searchOfflineLocations,
  type CityAddressEntry,
  type FullAddressSearchHit,
  type OfflineLocationEntry,
  type PakistanRegionPreset,
} from '../data/pakistanLocations';
import { sortFacilities, type FacilityRecord } from '../engine/triageEngine';

interface OfflineLocationPinMapProps {
  lang: 'en' | 'ur';
  selectedDistrict: string;
  selectedCoords?: { lat: number; lng: number };
  onSelectPlace: (payload: {
    district: string;
    areaLabel: string;
    lat: number;
    lng: number;
  }) => void;
  onSaveNewPlace?: (payload: {
    label: string;
    district: string;
    areaLabel: string;
    lat: number;
    lng: number;
  }) => void;
  compact?: boolean;
  showHospitalPreview?: boolean;
}

const PROVINCE_FILLS: Record<string, string> = {
  Balochistan: 'rgba(139, 92, 246, 0.13)',
  Sindh: 'rgba(16, 185, 129, 0.14)',
  Punjab: 'rgba(74, 43, 122, 0.16)',
  KP: 'rgba(245, 158, 11, 0.14)',
  GB: 'rgba(56, 189, 248, 0.15)',
  AJK: 'rgba(236, 72, 153, 0.14)',
  ICT: 'rgba(44, 25, 77, 0.34)',
};

const MIN_ZOOM = 1;
const MAX_ZOOM = 12;

function clampCamera(zoomScale: number, centerX: number, centerY: number) {
  const z = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(zoomScale * 100) / 100));
  const halfSpan = 50 / z;
  const cx = z <= 1.01 ? 50 : Math.max(halfSpan, Math.min(100 - halfSpan, centerX));
  const cy = z <= 1.01 ? 50 : Math.max(halfSpan, Math.min(100 - halfSpan, centerY));
  return { zoomScale: z, centerX: cx, centerY: cy };
}

export const OfflineLocationPinMap: React.FC<OfflineLocationPinMapProps> = ({
  lang,
  selectedDistrict,
  selectedCoords,
  onSelectPlace,
  onSaveNewPlace,
  compact = false,
  showHospitalPreview = true,
}) => {
  const isUr = lang === 'ur';
  const svgRef = useRef<SVGSVGElement>(null);

  const addressHierarchy = useMemo<CityAddressEntry[]>(() => getCityAddressHierarchy(), []);

  const [viewMode, setViewMode] = useState<'ADDRESS' | 'MAP'>('ADDRESS');
  const [query, setQuery] = useState('');
  const [sectorFilter, setSectorFilter] = useState<'ALL' | 'PUBLIC' | 'PRIVATE'>('ALL');
  const [regionId, setRegionId] = useState<PakistanRegionPreset['id']>('ALL');
  const [interactionMode, setInteractionMode] = useState<'PIN' | 'PAN'>('PIN');
  const [camera, setCamera] = useState<{ zoomScale: number; centerX: number; centerY: number }>({
    zoomScale: 1,
    centerX: 50,
    centerY: 50,
  });
  const [dragging, setDragging] = useState(false);
  const panOriginRef = useRef<{ clientX: number; clientY: number; centerX: number; centerY: number } | null>(null);
  const [showAllCities, setShowAllCities] = useState(false);
  const [provinceFilter, setProvinceFilter] = useState<(typeof PAKISTAN_PROVINCES_LIST)[number]>('ALL');
  const [newPlaceLabel, setNewPlaceLabel] = useState('');
  const [customTownHint, setCustomTownHint] = useState('');
  const [houseDetail, setHouseDetail] = useState('');
  const [savedToast, setSavedToast] = useState(false);

  const filteredCities = useMemo(() => {
    if (provinceFilter === 'ALL') return addressHierarchy;
    return addressHierarchy.filter((c) => c.province === provinceFilter);
  }, [addressHierarchy, provinceFilter]);

  const initialCity = useMemo(() => {
    const matched = addressHierarchy.find(
      (c) => c.district.toLowerCase() === (selectedDistrict || '').trim().toLowerCase()
    );
    return matched ?? addressHierarchy.find((c) => c.district === 'Islamabad') ?? addressHierarchy[0];
  }, [addressHierarchy, selectedDistrict]);

  const [selectedCityName, setSelectedCityName] = useState<string>(initialCity.district);
  const [selectedTownId, setSelectedTownId] = useState<string>(initialCity.towns[0]?.id ?? '');
  const [selectedStreetId, setSelectedStreetId] = useState<string>(
    initialCity.towns[0]?.streets[0]?.id ?? ''
  );

  // Sync dropdown city when parent updates selectedDistrict externally
  useEffect(() => {
    if (!selectedDistrict) return;
    const hit = addressHierarchy.find(
      (c) => c.district.toLowerCase() === selectedDistrict.trim().toLowerCase()
    );
    if (hit && hit.district !== selectedCityName) {
      setSelectedCityName(hit.district);
      const firstTown = hit.towns[0];
      setSelectedTownId(firstTown?.id ?? '');
      setSelectedStreetId(firstTown?.streets[0]?.id ?? '');
    }
  }, [selectedDistrict, addressHierarchy, selectedCityName]);

  const currentCityEntry = useMemo(() => {
    return (
      addressHierarchy.find((c) => c.district === selectedCityName) ??
      filteredCities[0] ??
      addressHierarchy[0]
    );
  }, [addressHierarchy, filteredCities, selectedCityName]);

  const currentTownEntry = useMemo(() => {
    return (
      currentCityEntry.towns.find((t) => t.id === selectedTownId) ?? currentCityEntry.towns[0]
    );
  }, [currentCityEntry, selectedTownId]);

  const currentStreetEntry = useMemo(() => {
    return (
      currentTownEntry?.streets.find((s) => s.id === selectedStreetId) ??
      currentTownEntry?.streets[0]
    );
  }, [currentTownEntry, selectedStreetId]);

  const viewBoxString = useMemo(() => {
    const span = 100 / camera.zoomScale;
    const vx = Math.max(0, Math.min(100 - span, camera.centerX - span / 2));
    const vy = Math.max(0, Math.min(100 - span, camera.centerY - span / 2));
    return `${vx.toFixed(2)} ${vy.toFixed(2)} ${span.toFixed(2)} ${span.toFixed(2)}`;
  }, [camera]);

  const activeCoords = useMemo(() => {
    if (selectedCoords) return selectedCoords;
    if (currentStreetEntry) return { lat: currentStreetEntry.lat, lng: currentStreetEntry.lng };
    const hit = searchOfflineLocations(selectedDistrict || 'Islamabad', 1)[0];
    return hit ? { lat: hit.lat, lng: hit.lng } : { lat: 33.7026, lng: 73.0531 };
  }, [selectedCoords, selectedDistrict, currentStreetEntry]);

  const pinRaw = useMemo(
    () => mapGeoToRawPercent(activeCoords.lat, activeCoords.lng),
    [activeCoords.lat, activeCoords.lng]
  );

  const suggestions = useMemo<FullAddressSearchHit[]>(() => {
    return searchAddressEntries(query, 24);
  }, [query]);

  const directoryLocations = useMemo(() => {
    if (provinceFilter === 'ALL') return PAKISTAN_LOCATIONS;
    return PAKISTAN_LOCATIONS.filter((l) => l.province === provinceFilter);
  }, [provinceFilter]);

  const nearestHospitals = useMemo<FacilityRecord[]>(() => {
    return sortFacilities('RED', false, activeCoords, selectedDistrict || currentCityEntry.district, sectorFilter).facilities;
  }, [activeCoords, sectorFilter, selectedDistrict, currentCityEntry.district]);

  const visibleHospitalsOnMap = useMemo(() => {
    return nearestHospitals.slice(0, camera.zoomScale >= 2 ? 32 : 18);
  }, [nearestHospitals, camera.zoomScale]);

  const nearestTownLabel = useMemo(() => {
    let best = PAKISTAN_LOCATIONS[0];
    let bestDist = Number.POSITIVE_INFINITY;
    for (const loc of PAKISTAN_LOCATIONS) {
      const d = Math.hypot(loc.lat - activeCoords.lat, loc.lng - activeCoords.lng);
      if (d < bestDist) {
        bestDist = d;
        best = loc;
      }
    }
    return best;
  }, [activeCoords]);

  const outerBorderPoints = useMemo(() => {
    return PAKISTAN_OUTER_BORDER_COORDS.map(([lat, lng]) => {
      const p = mapGeoToRawPercent(lat, lng);
      return `${p.xPct},${p.yPct}`;
    }).join(' ');
  }, []);

  const seaCoastPath = useMemo(() => {
    return ARABIAN_SEA_COAST_BAND.map(([lat, lng], idx) => {
      const p = mapGeoToRawPercent(lat, lng);
      return `${idx === 0 ? 'M' : 'L'} ${p.xPct} ${p.yPct}`;
    }).join(' ');
  }, []);

  const provincePaths = useMemo(() => {
    return PAKISTAN_PROVINCE_POLYGONS.map((prov) => {
      const pts = prov.coords
        .map(([lat, lng]) => {
          const p = mapGeoToRawPercent(lat, lng);
          return `${p.xPct},${p.yPct}`;
        })
        .join(' ');
      const labelPt = mapGeoToRawPercent(prov.labelLat, prov.labelLng);
      return { ...prov, points: pts, labelPt };
    });
  }, []);

  const riverPaths = useMemo(() => {
    return PAKISTAN_RIVERS.map((river) => ({
      ...river,
      d: river.coords
        .map(([lat, lng], idx) => {
          const p = mapGeoToRawPercent(lat, lng);
          return `${idx === 0 ? 'M' : 'L'} ${p.xPct} ${p.yPct}`;
        })
        .join(' '),
    }));
  }, []);

  const highwayPaths = useMemo(() => {
    return PAKISTAN_HIGHWAYS.map((hw) => ({
      ...hw,
      d: hw.coords
        .map(([lat, lng], idx) => {
          const p = mapGeoToRawPercent(lat, lng);
          return `${idx === 0 ? 'M' : 'L'} ${p.xPct} ${p.yPct}`;
        })
        .join(' '),
    }));
  }, []);

  const cityRoadPaths = useMemo(() => {
    return PAKISTAN_CITY_ROADS.map((rd) => {
      const midIdx = Math.floor(rd.coords.length / 2);
      const midPt = mapGeoToRawPercent(rd.coords[midIdx][0], rd.coords[midIdx][1]);
      return {
        ...rd,
        midPt,
        d: rd.coords
          .map(([lat, lng], idx) => {
            const p = mapGeoToRawPercent(lat, lng);
            return `${idx === 0 ? 'M' : 'L'} ${p.xPct} ${p.yPct}`;
          })
          .join(' '),
      };
    });
  }, []);

  const focusOnCoords = (lat: number, lng: number, targetZoom = 3.2) => {
    const pt = mapGeoToRawPercent(lat, lng);
    setCamera((curr) =>
      clampCamera(Math.max(curr.zoomScale, targetZoom), pt.xPct, pt.yPct)
    );
  };

  const dispatchAddressSelection = (
    city: CityAddressEntry,
    townName: string,
    streetName: string,
    lat: number,
    lng: number,
    extraNote?: string
  ) => {
    const cleanNote = (extraNote ?? houseDetail).trim();
    const parts = [cleanNote, streetName, townName, city.district].filter(Boolean);
    setCustomTownHint(streetName || townName);
    onSelectPlace({
      district: city.district,
      areaLabel: parts.join(', '),
      lat,
      lng,
    });
    focusOnCoords(lat, lng, 3.8);
  };

  const handleCityDropdownChange = (districtName: string) => {
    const city = addressHierarchy.find((c) => c.district === districtName);
    if (!city) return;
    setSelectedCityName(city.district);
    const firstTown = city.towns[0];
    const firstStreet = firstTown?.streets[0];
    setSelectedTownId(firstTown?.id ?? '');
    setSelectedStreetId(firstStreet?.id ?? '');
    dispatchAddressSelection(
      city,
      firstTown?.name ?? '',
      firstStreet?.name ?? '',
      firstStreet?.lat ?? firstTown?.lat ?? city.lat,
      firstStreet?.lng ?? firstTown?.lng ?? city.lng
    );
  };

  const handleTownDropdownChange = (townId: string) => {
    const town = currentCityEntry.towns.find((t) => t.id === townId);
    if (!town) return;
    setSelectedTownId(town.id);
    const firstStreet = town.streets[0];
    setSelectedStreetId(firstStreet?.id ?? '');
    dispatchAddressSelection(
      currentCityEntry,
      town.name,
      firstStreet?.name ?? '',
      firstStreet?.lat ?? town.lat,
      firstStreet?.lng ?? town.lng
    );
  };

  const handleStreetDropdownChange = (streetId: string) => {
    const street = currentTownEntry?.streets.find((s) => s.id === streetId);
    if (!street || !currentTownEntry) return;
    setSelectedStreetId(street.id);
    dispatchAddressSelection(
      currentCityEntry,
      currentTownEntry.name,
      street.name,
      street.lat,
      street.lng
    );
  };

  const applyRegionPreset = (preset: PakistanRegionPreset) => {
    setRegionId(preset.id);
    const [vx, vy, vw, vh] = preset.viewBox.split(' ').map(Number);
    const zoomScale = Math.max(1, Math.min(MAX_ZOOM, 100 / Math.max(vw, vh)));
    setCamera(clampCamera(zoomScale, vx + vw / 2, vy + vh / 2));
  };

  const handleZoomBy = (factor: number, anchorX?: number, anchorY?: number) => {
    setRegionId('ALL');
    setCamera((curr) => {
      const nextZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, curr.zoomScale * factor));
      if (typeof anchorX === 'number' && typeof anchorY === 'number' && nextZoom > MIN_ZOOM) {
        const ratio = curr.zoomScale / nextZoom;
        const nextCx = anchorX + (curr.centerX - anchorX) * ratio;
        const nextCy = anchorY + (curr.centerY - anchorY) * ratio;
        return clampCamera(nextZoom, nextCx, nextCy);
      }
      return clampCamera(nextZoom, curr.centerX, curr.centerY);
    });
  };

  const clientToSvgCoord = (clientX: number, clientY: number) => {
    const svg = svgRef.current;
    if (!svg) return { xPct: 50, yPct: 50 };
    const ctm = svg.getScreenCTM?.();
    if (ctm) {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const svgCoord = pt.matrixTransform(ctm.inverse());
      return {
        xPct: Math.max(0.5, Math.min(99.5, svgCoord.x)),
        yPct: Math.max(0.5, Math.min(99.5, svgCoord.y)),
      };
    }
    const rect = svg.getBoundingClientRect();
    const [vx, vy, vw, vh] = viewBoxString.split(' ').map(Number);
    const rx = Math.max(0.01, Math.min(0.99, (clientX - rect.left) / rect.width));
    const ry = Math.max(0.01, Math.min(0.99, (clientY - rect.top) / rect.height));
    return { xPct: vx + rx * vw, yPct: vy + ry * vh };
  };

  const updatePinFromPointer = (clientX: number, clientY: number) => {
    const { xPct, yPct } = clientToSvgCoord(clientX, clientY);
    const { lat, lng } = mapSvgPercentToGeo(xPct, yPct);

    let closest = PAKISTAN_LOCATIONS[0];
    let bestDist = Number.POSITIVE_INFINITY;
    for (const loc of PAKISTAN_LOCATIONS) {
      const d = Math.hypot(loc.lat - lat, loc.lng - lng);
      if (d < bestDist) {
        bestDist = d;
        closest = loc;
      }
    }

    const customLabel = customTownHint.trim();
    onSelectPlace({
      district: closest.district,
      areaLabel: customLabel
        ? `${customLabel} (${closest.district} · ${lat.toFixed(2)}, ${lng.toFixed(2)})`
        : `${closest.tehsil}, ${closest.district} (${lat.toFixed(2)}, ${lng.toFixed(2)})`,
      lat,
      lng,
    });
  };

  const selectCityEntry = (loc: OfflineLocationEntry, zoomIn = true) => {
    setCustomTownHint('');
    setSelectedCityName(loc.district);
    const city = addressHierarchy.find((c) => c.district.toLowerCase() === loc.district.toLowerCase());
    const matchedTown =
      city?.towns.find((t) => t.name.toLowerCase().includes(loc.tehsil.toLowerCase())) ??
      city?.towns[0];
    setSelectedTownId(matchedTown?.id ?? '');
    setSelectedStreetId(matchedTown?.streets[0]?.id ?? '');
    onSelectPlace({
      district: loc.district,
      areaLabel: loc.label,
      lat: loc.lat,
      lng: loc.lng,
    });
    if (zoomIn) {
      focusOnCoords(loc.lat, loc.lng, 3.6);
    }
  };

  const selectAddressHit = (hit: FullAddressSearchHit) => {
    setCustomTownHint(hit.streetName || hit.townName || '');
    setSelectedCityName(hit.district);
    if (hit.townId) setSelectedTownId(hit.townId);
    if (hit.streetId) setSelectedStreetId(hit.streetId);
    onSelectPlace({
      district: hit.district,
      areaLabel: hit.label,
      lat: hit.lat,
      lng: hit.lng,
    });
    focusOnCoords(hit.lat, hit.lng, 4.0);
  };

  const markerScale = Math.max(0.14, 1 / Math.pow(camera.zoomScale, 0.78));

  return (
    <div className="space-y-3">
      {/* Mode Switcher: Structured City/Town/Street Menu vs Interactive Pakistan Map */}
      <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[var(--surface-muted)] border border-[var(--border)]">
        <button
          type="button"
          onClick={() => setViewMode('ADDRESS')}
          className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
            viewMode === 'ADDRESS'
              ? 'bg-[#2C194D] text-white shadow-sm'
              : 'text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          <ListTree className="w-4 h-4 shrink-0" />
          <span>{isUr ? 'شہر، ٹاؤن اور سڑک مینو' : 'City · Town · Street'}</span>
        </button>
        <button
          type="button"
          onClick={() => setViewMode('MAP')}
          className={`min-h-[44px] px-3 rounded-xl text-xs font-semibold inline-flex items-center justify-center gap-1.5 transition-all ${
            viewMode === 'MAP'
              ? 'bg-[#2C194D] text-white shadow-sm'
              : 'text-[var(--muted)] hover:text-[var(--ink)]'
          }`}
        >
          <MapIcon className="w-4 h-4 shrink-0" />
          <span>{isUr ? 'پاکستان نقشہ' : 'Pakistan Map'}</span>
        </button>
      </div>

      {/* Quick Offline City/Town/Street Search */}
      <div className="relative">
        <Search className="w-4 h-4 text-[var(--muted)] absolute left-3.5 top-3.5" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={
            isUr
              ? 'شہر یا علاقہ تلاش کریں (کوئٹہ، لاہور، کراچی، سوات، گوادر)...'
              : 'Quick search any Pakistan city or town (Quetta, Lahore, Swat, Gwadar)...'
          }
          className="ui-input w-full min-h-[44px] pl-10 pr-3 py-2 text-xs sm:text-sm"
        />
      </div>

      {query.trim().length > 0 && (
        <div className="max-h-48 overflow-y-auto rounded-2xl border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)] animate-dropdown-enter">
          {suggestions.length === 0 ? (
            <div className="p-3 text-xs text-[var(--muted)] space-y-2">
              <p>
                {isUr
                  ? 'یہ نام فہرست میں نہیں ملا — نیچے نئے مقام کے طور پر استعمال کریں:'
                  : 'Not in preset list — use this place name with your current city or map pin:'}
              </p>
              <button
                type="button"
                onClick={() => {
                  const custom = query.trim();
                  setCustomTownHint(custom);
                  setNewPlaceLabel(custom);
                  setHouseDetail(custom);
                  onSelectPlace({
                    district: nearestTownLabel.district,
                    areaLabel: `${custom}, ${nearestTownLabel.district}`,
                    lat: activeCoords.lat,
                    lng: activeCoords.lng,
                  });
                  setQuery('');
                }}
                className="min-h-[40px] px-3.5 rounded-xl bg-[#2C194D] text-white text-xs font-semibold"
              >
                {isUr ? `"${query.trim()}" منتخب کریں` : `Use "${query.trim()}" at pinned area`}
              </button>
            </div>
          ) : (
            suggestions.map((hit) => (
              <button
                key={hit.id}
                type="button"
                onClick={() => {
                  selectAddressHit(hit);
                  setQuery('');
                }}
                className="w-full min-h-[44px] text-left px-3.5 py-2 text-xs hover:bg-[var(--surface-muted)] flex items-center justify-between gap-2 transition-colors"
              >
                <span className="font-semibold text-[var(--ink)]">{hit.label}</span>
                <span className="text-[11px] font-medium text-[var(--muted)] shrink-0">
                  {hit.province}
                </span>
              </button>
            ))
          )}
        </div>
      )}

      {viewMode === 'ADDRESS' ? (
        /* STRUCTURED CASCADING CITY -> TOWN -> STREET MENU (OFFLINE PAKISTAN) */
        <div className="rounded-3xl border border-[var(--border)] bg-[var(--surface)] p-4 space-y-3.5">
          {/* Quick Province Filter Chips */}
          <div className="flex flex-wrap gap-1.5">
            {PAKISTAN_PROVINCES_LIST.map((prov) => (
              <button
                key={prov}
                type="button"
                onClick={() => {
                  setProvinceFilter(prov);
                  if (prov !== 'ALL') {
                    const firstInProv = addressHierarchy.find((c) => c.province === prov);
                    if (firstInProv) handleCityDropdownChange(firstInProv.district);
                  }
                }}
                className={`min-h-[34px] px-2.5 rounded-xl text-[11px] font-semibold border transition-colors ${
                  provinceFilter === prov
                    ? 'bg-[#2C194D] text-white border-[#2C194D]'
                    : 'bg-[var(--surface-muted)] text-[var(--muted)] border-[var(--border)] hover:text-[var(--ink)]'
                }`}
              >
                {prov === 'ALL' ? (isUr ? 'پورا پاکستان' : 'All Provinces') : prov}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            {/* Step 1: City / District */}
            <label className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                {isUr ? '1. شہر / ضلع' : '1. City / District'}
              </span>
              <select
                value={currentCityEntry.district}
                onChange={(e) => handleCityDropdownChange(e.target.value)}
                aria-label={isUr ? 'شہر منتخب کریں' : 'Select City or District'}
                className="ui-input w-full min-h-[44px] px-3 text-xs font-semibold"
              >
                {filteredCities.map((c) => (
                  <option key={c.district} value={c.district}>
                    {c.district} ({c.province})
                  </option>
                ))}
              </select>
            </label>

            {/* Step 2: Town / Area / Sector */}
            <label className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                {isUr ? '2. ٹاؤن / علاقہ' : '2. Town / Sector'}
              </span>
              <select
                value={currentTownEntry?.id ?? ''}
                onChange={(e) => handleTownDropdownChange(e.target.value)}
                aria-label={isUr ? 'ٹاؤن یا علاقہ منتخب کریں' : 'Select Town or Sector'}
                className="ui-input w-full min-h-[44px] px-3 text-xs font-semibold"
              >
                {currentCityEntry.towns.map((t) => (
                  <option key={t.id} value={t.id}>
                    {isUr && t.name_ur ? t.name_ur : t.name}
                  </option>
                ))}
              </select>
            </label>

            {/* Step 3: Street / Road / Hospital Zone */}
            <label className="space-y-1">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">
                {isUr ? '3. سڑک / گلی / زون' : '3. Street / Road'}
              </span>
              <select
                value={currentStreetEntry?.id ?? ''}
                onChange={(e) => handleStreetDropdownChange(e.target.value)}
                aria-label={isUr ? 'سڑک یا گلی منتخب کریں' : 'Select Street or Road'}
                className="ui-input w-full min-h-[44px] px-3 text-xs font-semibold"
              >
                {(currentTownEntry?.streets ?? []).map((st) => (
                  <option key={st.id} value={st.id}>
                    {isUr && st.name_ur ? st.name_ur : st.name}
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Optional exact House / Mohalla / Landmark + GPS Row */}
          <div className="flex flex-col sm:flex-row gap-2">
            <input
              type="text"
              value={houseDetail}
              onChange={(e) => {
                const val = e.target.value;
                setHouseDetail(val);
              }}
              onBlur={() => {
                if (houseDetail.trim() && currentTownEntry) {
                  dispatchAddressSelection(
                    currentCityEntry,
                    currentTownEntry.name,
                    currentStreetEntry?.name ?? '',
                    currentStreetEntry?.lat ?? currentTownEntry.lat,
                    currentStreetEntry?.lng ?? currentTownEntry.lng,
                    houseDetail
                  );
                }
              }}
              placeholder={
                isUr
                  ? 'اختیاری: گلی نمبر، محلہ یا قریبی مشہور جگہ لکھیں'
                  : 'Optional: Street #, Muhalla, or landmark (e.g., Street 4 near Civil Hospital)'
              }
              className="ui-input flex-1 min-h-[44px] px-3 text-xs"
            />
            <button
              type="button"
              onClick={() => {
                if ('geolocation' in navigator) {
                  navigator.geolocation.getCurrentPosition(
                    (pos) => {
                      const { latitude: lat, longitude: lng } = pos.coords;
                      let closest = PAKISTAN_LOCATIONS[0];
                      let bestDist = Number.POSITIVE_INFINITY;
                      for (const loc of PAKISTAN_LOCATIONS) {
                        const d = Math.hypot(loc.lat - lat, loc.lng - lng);
                        if (d < bestDist) {
                          bestDist = d;
                          closest = loc;
                        }
                      }
                      setSelectedCityName(closest.district);
                      onSelectPlace({
                        district: closest.district,
                        areaLabel: `GPS · ${closest.tehsil}, ${closest.district} (${lat.toFixed(3)}, ${lng.toFixed(3)})`,
                        lat,
                        lng,
                      });
                      focusOnCoords(lat, lng, 3.8);
                    },
                    () => {}
                  );
                }
              }}
              className="min-h-[44px] px-4 rounded-xl bg-[#2C194D] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 tactile-press"
            >
              <Navigation className="w-3.5 h-3.5" />
              <span>{isUr ? 'GPS لوکیشن' : 'Use GPS'}</span>
            </button>
          </div>

          <div className="rounded-2xl bg-[var(--surface-muted)] px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs">
            <span className="inline-flex items-center gap-1.5 font-medium text-[var(--ink)] truncate">
              <MapPin className="w-3.5 h-3.5 text-[#4A2B7A] shrink-0" />
              <span className="truncate">
                {[
                  houseDetail.trim(),
                  isUr && currentStreetEntry?.name_ur ? currentStreetEntry.name_ur : currentStreetEntry?.name,
                  isUr && currentTownEntry?.name_ur ? currentTownEntry.name_ur : currentTownEntry?.name,
                  currentCityEntry.district,
                ]
                  .filter(Boolean)
                  .join(' · ')}
              </span>
            </span>
            <span className="text-[11px] font-mono-tabular text-[var(--muted)] shrink-0">
              {activeCoords.lat.toFixed(2)}, {activeCoords.lng.toFixed(2)}
            </span>
          </div>
        </div>
      ) : (
        /* TRUE-ASPECT POLISHED PAKISTAN INTERACTIVE MAP */
        <div className="space-y-2.5">
          {/* Region Focus + Pin/Pan & Zoom Bar */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1.5">
              {PAKISTAN_REGION_PRESETS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => applyRegionPreset(preset)}
                  className={`min-h-[36px] px-2.5 py-1 rounded-xl text-[11px] font-semibold border transition-colors whitespace-nowrap ${
                    regionId === preset.id
                      ? 'bg-[#2C194D] text-white border-[#2C194D]'
                      : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--border)] hover:text-[var(--ink)]'
                  }`}
                >
                  {isUr ? preset.label_ur : preset.label_en}
                </button>
              ))}
            </div>

            <div className="flex items-center gap-1.5">
              <div className="inline-flex items-center p-0.5 rounded-xl bg-[var(--surface-muted)] border border-[var(--border)]">
                <button
                  type="button"
                  onClick={() => setInteractionMode('PIN')}
                  className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                    interactionMode === 'PIN' ? 'bg-[#2C194D] text-white' : 'text-[var(--muted)]'
                  }`}
                >
                  <MapPin className="w-3 h-3" />
                  {isUr ? 'پن لگائیں' : 'Drop Pin'}
                </button>
                <button
                  type="button"
                  onClick={() => setInteractionMode('PAN')}
                  className={`min-h-[34px] px-2.5 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 whitespace-nowrap ${
                    interactionMode === 'PAN' ? 'bg-[#2C194D] text-white' : 'text-[var(--muted)]'
                  }`}
                >
                  <Hand className="w-3 h-3" />
                  {isUr ? 'نقشہ گھمائیں' : 'Pan Map'}
                </button>
              </div>
              <button
                type="button"
                onClick={() => focusOnCoords(activeCoords.lat, activeCoords.lng, 4)}
                title={isUr ? 'پن پر زوم کریں' : 'Zoom to selected pin'}
                className="min-h-[36px] px-2.5 rounded-xl bg-[var(--surface)] border border-[var(--border)] text-[11px] font-semibold text-[var(--accent)] inline-flex items-center gap-1 whitespace-nowrap"
              >
                <Crosshair className="w-3 h-3" />
                {isUr ? 'شہر زوم' : 'Focus Pin'}
              </button>
            </div>
          </div>

          {/* True Geographic Ratio Container: (16.8 * cos(30 deg)) / 13.5 = 1.08:1 */}
          <div
            className={`relative w-full ${
              compact ? 'max-w-[390px]' : 'max-w-[440px]'
            } aspect-[1.08/1] mx-auto rounded-3xl border border-[var(--border)] bg-gradient-to-b from-[#F5F2FB] via-[#FAF8FF] to-[#DFEEFA] dark:from-[#21133B] dark:via-[#190F2D] dark:to-[#132136] overflow-hidden select-none touch-none ${
              interactionMode === 'PAN' ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-crosshair'
            } flex items-center justify-center`}
            aria-label={isUr ? 'پاکستان کا مکمل آف لائن نقشہ' : 'Complete offline Pakistan interactive map'}
          >
            <svg
              ref={svgRef}
              viewBox={viewBoxString}
              preserveAspectRatio="none"
              onWheel={(e) => {
                e.preventDefault();
                const pt = clientToSvgCoord(e.clientX, e.clientY);
                handleZoomBy(e.deltaY < 0 ? 1.35 : 0.74, pt.xPct, pt.yPct);
              }}
              onPointerDown={(e) => {
                setDragging(true);
                (e.currentTarget as SVGSVGElement).setPointerCapture(e.pointerId);
                if (interactionMode === 'PAN' || e.shiftKey) {
                  panOriginRef.current = {
                    clientX: e.clientX,
                    clientY: e.clientY,
                    centerX: camera.centerX,
                    centerY: camera.centerY,
                  };
                } else {
                  panOriginRef.current = null;
                  updatePinFromPointer(e.clientX, e.clientY);
                }
              }}
              onPointerMove={(e) => {
                if (!dragging) return;
                if (panOriginRef.current && svgRef.current) {
                  const rect = svgRef.current.getBoundingClientRect();
                  const span = 100 / camera.zoomScale;
                  const dxPct = ((e.clientX - panOriginRef.current.clientX) / Math.max(1, rect.width)) * span;
                  const dyPct = ((e.clientY - panOriginRef.current.clientY) / Math.max(1, rect.height)) * span;
                  setCamera(
                    clampCamera(
                      camera.zoomScale,
                      panOriginRef.current.centerX - dxPct,
                      panOriginRef.current.centerY - dyPct
                    )
                  );
                } else {
                  updatePinFromPointer(e.clientX, e.clientY);
                }
              }}
              onPointerUp={() => {
                setDragging(false);
                panOriginRef.current = null;
              }}
              className="w-full h-full"
            >
              {/* Subtle lat/lng grid */}
              {[10, 20, 30, 40, 50, 60, 70, 80, 90].map((g) => (
                <React.Fragment key={g}>
                  <line
                    x1={g}
                    y1="0"
                    x2={g}
                    y2="100"
                    stroke="currentColor"
                    className="text-[#4A2B7A]/10"
                    strokeWidth={0.14 * markerScale}
                  />
                  <line
                    x1="0"
                    y1={g}
                    x2="100"
                    y2={g}
                    stroke="currentColor"
                    className="text-[#4A2B7A]/10"
                    strokeWidth={0.14 * markerScale}
                  />
                </React.Fragment>
              ))}

              {/* Arabian Sea coastline glow */}
              <path
                d={seaCoastPath}
                fill="none"
                stroke="#0284C7"
                strokeOpacity="0.22"
                strokeWidth={2.1 * markerScale}
                strokeLinecap="round"
                strokeLinejoin="round"
              />

              {/* Multi-province shaded polygons */}
              {provincePaths.map((prov) => (
                <g key={prov.id}>
                  <polygon
                    points={prov.points}
                    fill={PROVINCE_FILLS[prov.id] ?? 'rgba(74, 43, 122, 0.14)'}
                    stroke="currentColor"
                    className="text-[#4A2B7A]/35 dark:text-[#C4B0EE]/35"
                    strokeWidth={0.28 * markerScale}
                    strokeDasharray={`${0.6 * markerScale} ${0.4 * markerScale}`}
                    strokeLinejoin="round"
                  />
                  {prov.id !== 'ICT' && camera.zoomScale < 4 && (
                    <text
                      x={prov.labelPt.xPct}
                      y={prov.labelPt.yPct}
                      textAnchor="middle"
                      fontSize={2.05 * markerScale}
                      fontWeight="700"
                      className="fill-[#4A2B7A]/60 dark:fill-[#D7CAF6]/65 font-sans uppercase tracking-wider pointer-events-none"
                    >
                      {prov.id}
                    </text>
                  )}
                </g>
              ))}

              {/* Crisp Outer National Border of Pakistan */}
              <polygon
                points={outerBorderPoints}
                fill="none"
                stroke="currentColor"
                className="text-[#2C194D] dark:text-[#D8C7FF]"
                strokeWidth={0.52 * markerScale}
                strokeLinejoin="round"
                strokeLinecap="round"
              />

              {/* National Highway Corridors */}
              {highwayPaths.map((hw) => (
                <path
                  key={hw.id}
                  d={hw.d}
                  fill="none"
                  stroke="#64748B"
                  strokeOpacity="0.4"
                  strokeDasharray={`${0.85 * markerScale} ${0.65 * markerScale}`}
                  strokeWidth={0.28 * markerScale}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}

              {/* City Arterial Streets (revealed at zoom >= 2x) */}
              {camera.zoomScale >= 2 &&
                cityRoadPaths.map((rd) => (
                  <g key={rd.id} className="pointer-events-none">
                    <path
                      d={rd.d}
                      fill="none"
                      stroke="#F59E0B"
                      strokeOpacity="0.72"
                      strokeWidth={0.34 * markerScale}
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                    {camera.zoomScale >= 3.2 && (
                      <text
                        x={rd.midPt.xPct}
                        y={rd.midPt.yPct - 0.35 * markerScale}
                        textAnchor="middle"
                        fontSize={1.15 * markerScale}
                        fontWeight="600"
                        className="fill-[#92400E] dark:fill-[#FDE68A] font-sans"
                      >
                        {rd.name}
                      </text>
                    )}
                  </g>
                ))}

              {/* Major Rivers */}
              {riverPaths.map((river) => (
                <path
                  key={river.id}
                  d={river.d}
                  fill="none"
                  stroke="#0EA5E9"
                  strokeOpacity={river.id === 'indus' ? '0.48' : '0.32'}
                  strokeWidth={(river.id === 'indus' ? 0.54 : 0.32) * markerScale}
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              ))}

              {/* City & District Nodes */}
              {PAKISTAN_LOCATIONS.map((loc, idx) => {
                const p = mapGeoToRawPercent(loc.lat, loc.lng);
                const isSelected = selectedDistrict.toLowerCase() === loc.district.toLowerCase();
                const showLabel =
                  isSelected ||
                  camera.zoomScale >= 2.1 ||
                  (camera.zoomScale >= 1.4 && idx % 3 === 0);
                return (
                  <g
                    key={loc.id}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                    }}
                    onClick={(e) => {
                      e.stopPropagation();
                      selectCityEntry(loc, true);
                    }}
                    className="cursor-pointer"
                  >
                    <circle cx={p.xPct} cy={p.yPct} r={1.8 * markerScale} fill="transparent" />
                    <circle
                      cx={p.xPct}
                      cy={p.yPct}
                      r={(isSelected ? 0.95 : 0.56) * markerScale}
                      className={
                        isSelected
                          ? 'fill-[#D92D45]'
                          : 'fill-[#4A2B7A]/70 dark:fill-[#C4B0EE]/80 hover:fill-[#2C194D]'
                      }
                    />
                    {showLabel && (
                      <text
                        x={p.xPct + 0.72 * markerScale}
                        y={p.yPct + 0.35 * markerScale}
                        fontSize={1.35 * markerScale}
                        className={`font-sans pointer-events-none ${
                          isSelected
                            ? 'fill-[#D92D45] font-bold'
                            : 'fill-[#2C194D]/85 dark:fill-white/85 font-semibold'
                        }`}
                      >
                        {loc.district}
                      </text>
                    )}
                  </g>
                );
              })}

              {/* Nearby Hospital Markers */}
              {visibleHospitalsOnMap.map((fac) => {
                const p = mapGeoToRawPercent(fac.lat, fac.lng);
                const isPriv = fac.sectorType === 'PRIVATE';
                return (
                  <circle
                    key={fac.id}
                    cx={p.xPct}
                    cy={p.yPct}
                    r={0.82 * markerScale}
                    fill={isPriv ? '#7C3AED' : '#059669'}
                    stroke="#FFFFFF"
                    strokeWidth={0.2 * markerScale}
                    className="pointer-events-none"
                  />
                );
              })}

              {/* Geo-Locked Active Pin */}
              <g transform={`translate(${pinRaw.xPct}, ${pinRaw.yPct}) scale(${markerScale})`} className="pointer-events-none">
                <circle cx="0" cy="0" r="3.4" fill="#2C194D" opacity="0.16" />
                <circle cx="0" cy="0" r="1.2" fill="#2C194D" />
                <path
                  d="M 0 -0.5 C -1.9 -2.5 -2.8 -3.9 -2.8 -5.4 A 2.8 2.8 0 1 1 2.8 -5.4 C 2.8 -3.9 1.9 -2.5 0 -0.5 Z"
                  fill="#2C194D"
                  stroke="#FFFFFF"
                  strokeWidth="0.45"
                />
                <circle cx="0" cy="-5.4" r="1.05" fill="#FFFFFF" />
              </g>
            </svg>

            {/* Top-Left Zoom & Reset HUD */}
            <div className="absolute top-2.5 left-2.5 flex items-center gap-1 bg-white/92 dark:bg-[#1F1338]/92 border border-[var(--border)] rounded-xl p-1 shadow-sm">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleZoomBy(1.45);
                }}
                aria-label="Zoom in map"
                className="w-8 h-8 rounded-lg hover:bg-[var(--surface-muted)] flex items-center justify-center text-[var(--ink)]"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
              <span className="px-1.5 text-[10px] font-mono-tabular font-bold text-[var(--ink)] min-w-[34px] text-center">
                {camera.zoomScale.toFixed(1)}x
              </span>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleZoomBy(0.68);
                }}
                aria-label="Zoom out map"
                className="w-8 h-8 rounded-lg hover:bg-[var(--surface-muted)] flex items-center justify-center text-[var(--ink)]"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              {camera.zoomScale > 1.05 && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    setRegionId('ALL');
                    setCamera({ zoomScale: 1, centerX: 50, centerY: 50 });
                  }}
                  aria-label="Reset map zoom"
                  className="w-8 h-8 rounded-lg hover:bg-[var(--surface-muted)] flex items-center justify-center text-[var(--accent)]"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            {/* Map Legend Top-Right */}
            <div className="absolute top-2.5 right-2.5 px-2.5 py-1 rounded-xl bg-white/92 dark:bg-[#1F1338]/92 border border-[var(--border)] text-[10px] font-semibold flex items-center gap-2.5 pointer-events-none">
              <span className="flex items-center gap-1 text-emerald-700 dark:text-emerald-300">
                <span className="w-2 h-2 rounded-full bg-emerald-600 inline-block" />
                {isUr ? 'سرکاری' : 'Public'}
              </span>
              <span className="flex items-center gap-1 text-[#4A2B7A] dark:text-[#B79CEF]">
                <span className="w-2 h-2 rounded-full bg-violet-600 inline-block" />
                {isUr ? 'نجی' : 'Private'}
              </span>
              {camera.zoomScale >= 2 ? (
                <span className="hidden sm:flex items-center gap-1 text-amber-600 dark:text-amber-300">
                  <span className="w-2.5 h-0.5 bg-amber-500 inline-block" />
                  {isUr ? 'شاہراہیں' : 'Streets'}
                </span>
              ) : (
                <span className="hidden sm:flex items-center gap-1 text-sky-600 dark:text-sky-400">
                  <span className="w-2.5 h-0.5 bg-sky-500 inline-block" />
                  {isUr ? 'دریا' : 'Rivers'}
                </span>
              )}
            </div>

            {/* Bottom Pin Coordinates + GPS */}
            <div className="absolute left-2.5 bottom-2.5 right-2.5 flex items-center justify-between gap-2 pointer-events-none">
              <div className="px-3 py-1.5 rounded-xl bg-white/95 dark:bg-[#1F1338]/95 border border-[var(--border)] shadow-sm text-[11px] font-semibold text-[var(--ink)] flex items-center gap-1.5 truncate">
                <Crosshair className="w-3.5 h-3.5 text-[var(--accent)] shrink-0" />
                <span className="truncate">
                  {customTownHint.trim() ? `${customTownHint.trim()} · ` : ''}
                  {nearestTownLabel.tehsil}, {nearestTownLabel.district} ({activeCoords.lat.toFixed(2)}, {activeCoords.lng.toFixed(2)})
                </span>
              </div>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  if ('geolocation' in navigator) {
                    navigator.geolocation.getCurrentPosition(
                      (pos) => {
                        setCustomTownHint('');
                        onSelectPlace({
                          district: nearestTownLabel.district,
                          areaLabel: `GPS (${pos.coords.latitude.toFixed(3)}, ${pos.coords.longitude.toFixed(3)})`,
                          lat: pos.coords.latitude,
                          lng: pos.coords.longitude,
                        });
                        focusOnCoords(pos.coords.latitude, pos.coords.longitude, 3.8);
                      },
                      () => {}
                    );
                  }
                }}
                className="pointer-events-auto min-h-[36px] px-3 rounded-xl bg-[#2C194D] text-white text-[11px] font-semibold shadow-sm flex items-center gap-1 shrink-0 tactile-press"
              >
                <Navigation className="w-3 h-3" />
                <span>{isUr ? 'موجودہ مقام' : 'Use GPS'}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Browse All 101+ Cities & Districts Offline Directory */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden">
        <button
          type="button"
          onClick={() => setShowAllCities((v) => !v)}
          className="w-full min-h-[44px] px-3.5 py-2.5 flex items-center justify-between text-xs font-semibold text-[var(--ink)] hover:bg-[var(--surface-muted)] transition-colors"
        >
          <span>
            {isUr
              ? `پاکستان کے تمام ${PAKISTAN_LOCATIONS.length} شہر اور اضلاع دیکھیں`
              : `Browse All ${PAKISTAN_LOCATIONS.length} Pakistan Cities & Districts (Offline)`}
          </span>
          {showAllCities ? <ChevronUp className="w-4 h-4 text-[var(--muted)]" /> : <ChevronDown className="w-4 h-4 text-[var(--muted)]" />}
        </button>

        {showAllCities && (
          <div className="border-t border-[var(--border)] p-3 space-y-2.5 bg-[var(--surface-muted)]/40">
            <div className="flex flex-wrap gap-1">
              {PAKISTAN_PROVINCES_LIST.map((prov) => (
                <button
                  key={prov}
                  type="button"
                  onClick={() => setProvinceFilter(prov)}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-semibold border transition-colors ${
                    provinceFilter === prov
                      ? 'bg-[#2C194D] text-white border-[#2C194D]'
                      : 'bg-[var(--surface)] text-[var(--muted)] border-[var(--border)]'
                  }`}
                >
                  {prov === 'ALL' ? (isUr ? 'سب' : `All (${PAKISTAN_LOCATIONS.length})`) : prov}
                </button>
              ))}
            </div>
            <div className="max-h-44 overflow-y-auto grid grid-cols-1 sm:grid-cols-2 gap-1.5 pr-1">
              {directoryLocations.map((loc) => {
                const active = selectedDistrict.toLowerCase() === loc.district.toLowerCase();
                return (
                  <button
                    key={loc.id}
                    type="button"
                    onClick={() => selectCityEntry(loc, true)}
                    className={`min-h-[44px] text-left px-3 py-2 rounded-xl border text-xs flex items-center justify-between gap-2 transition-colors ${
                      active
                        ? 'bg-[#2C194D] text-white border-[#2C194D]'
                        : 'bg-[var(--surface)] text-[var(--ink)] border-[var(--border)] hover:border-[var(--accent)]'
                    }`}
                  >
                    <span className="truncate font-medium">{loc.label}</span>
                    <span className={`text-[10px] shrink-0 ${active ? 'text-white/80' : 'text-[var(--muted)]'}`}>
                      {loc.province}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* Save Selected/Pinned Place to Profile Frequent Places */}
      {onSaveNewPlace && (
        <div className="flex flex-col sm:flex-row gap-2 items-stretch sm:items-center rounded-2xl bg-[var(--surface-muted)] p-2.5 border border-[var(--border)]">
          <input
            type="text"
            value={newPlaceLabel}
            onChange={(e) => setNewPlaceLabel(e.target.value)}
            placeholder={
              isUr
                ? 'نئے مقام کا نام لکھیں (مثلاً گھر / دفتر)'
                : 'Label to save place (e.g., Home / Grandma House)'
            }
            className="ui-input flex-1 min-h-[44px] px-3 py-2 text-xs"
          />
          <button
            type="button"
            onClick={() => {
              const label =
                newPlaceLabel.trim() ||
                currentStreetEntry?.name ||
                `${nearestTownLabel.tehsil} Pin`;
              const dist = currentCityEntry?.district || nearestTownLabel.district;
              const area = [
                houseDetail.trim(),
                currentStreetEntry?.name,
                currentTownEntry?.name,
                dist,
              ]
                .filter(Boolean)
                .join(', ');
              setCustomTownHint(label);
              onSaveNewPlace({
                label,
                district: dist,
                areaLabel: area || `${label} — ${nearestTownLabel.tehsil}, ${dist}`,
                lat: activeCoords.lat,
                lng: activeCoords.lng,
              });
              setNewPlaceLabel('');
              setSavedToast(true);
              setTimeout(() => setSavedToast(false), 2400);
            }}
            className="min-h-[44px] px-4 rounded-xl bg-[#2C194D] text-white text-xs font-semibold flex items-center justify-center gap-1.5 shrink-0 tactile-press"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>{savedToast ? (isUr ? 'محفوظ ہو گیا' : 'Saved!') : isUr ? 'نیا مقام محفوظ کریں' : 'Save Place'}</span>
          </button>
        </div>
      )}

      {/* Live Nearest Public & Private Hospitals */}
      {showHospitalPreview && (
        <div className="space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[var(--ink)]">
              {isUr ? 'اس مقام سے قریبی ہسپتال (آف لائن حساب)' : 'Nearest Hospitals from Location (Offline)'}
            </span>
            <div className="flex items-center gap-1 rounded-xl bg-[var(--surface-muted)] p-1 border border-[var(--border)]">
              {(['ALL', 'PUBLIC', 'PRIVATE'] as const).map((sec) => (
                <button
                  key={sec}
                  type="button"
                  onClick={() => setSectorFilter(sec)}
                  className={`min-h-[34px] px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                    sectorFilter === sec
                      ? 'bg-[#2C194D] text-white'
                      : 'text-[var(--muted)] hover:text-[var(--ink)]'
                  }`}
                >
                  {sec === 'ALL'
                    ? isUr ? 'سب' : 'All'
                    : sec === 'PUBLIC'
                      ? isUr ? 'سرکاری' : 'Public'
                      : isUr ? 'نجی' : 'Private'}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {nearestHospitals.slice(0, 4).map((fac) => {
              const isPrivate = fac.sectorType === 'PRIVATE';
              return (
                <div
                  key={fac.id}
                  className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2.5 flex items-start justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {isPrivate ? (
                        <Building2 className="w-3.5 h-3.5 text-[#4A2B7A] dark:text-[#B79CEF] shrink-0" />
                      ) : (
                        <Landmark className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                      )}
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">
                        {isPrivate ? (isUr ? 'نجی' : 'Private') : isUr ? 'سرکاری' : 'Public'}
                        {fac.emergency24x7 ? ' · 24/7' : ''}
                      </span>
                    </div>
                    <div className={`text-xs font-semibold text-[var(--ink)] truncate mt-0.5 ${isUr ? 'font-urdu text-right' : ''}`}>
                      {isUr ? fac.name_ur : fac.name_en}
                    </div>
                    <div className="text-[11px] text-[var(--muted)] truncate">
                      {fac.tehsil}, {fac.district} · {fac.phone}
                    </div>
                  </div>
                  {typeof fac.distanceKm === 'number' && (
                    <span className="shrink-0 text-xs font-bold font-mono-tabular text-[#4A2B7A] dark:text-[#B79CEF] bg-[var(--surface-muted)] px-2 py-1 rounded-lg">
                      {fac.distanceKm} km
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
