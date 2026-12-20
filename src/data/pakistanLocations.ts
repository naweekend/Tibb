export interface OfflineLocationEntry {
  id: string;
  label: string;
  district: string;
  tehsil: string;
  province: 'ICT' | 'Punjab' | 'Sindh' | 'KP' | 'Balochistan' | 'GB' | 'AJK';
  lat: number;
  lng: number;
  keywords?: string[];
}

export const PAKISTAN_BOUNDING_BOX = {
  minLat: 23.6,
  maxLat: 37.1,
  minLng: 60.8,
  maxLng: 77.6,
} as const;

export function mapGeoToRawPercent(lat: number, lng: number): { xPct: number; yPct: number } {
  const xNorm =
    (lng - PAKISTAN_BOUNDING_BOX.minLng) /
    (PAKISTAN_BOUNDING_BOX.maxLng - PAKISTAN_BOUNDING_BOX.minLng);
  const yNorm =
    1 -
    (lat - PAKISTAN_BOUNDING_BOX.minLat) /
      (PAKISTAN_BOUNDING_BOX.maxLat - PAKISTAN_BOUNDING_BOX.minLat);

  return {
    xPct: Math.round(xNorm * 1000) / 10,
    yPct: Math.round(yNorm * 1000) / 10,
  };
}

export function mapGeoToSvgPercent(lat: number, lng: number): { xPct: number; yPct: number } {
  const raw = mapGeoToRawPercent(lat, lng);
  return {
    xPct: Math.max(4, Math.min(96, raw.xPct)),
    yPct: Math.max(4, Math.min(96, raw.yPct)),
  };
}

export function mapSvgPercentToGeo(xPct: number, yPct: number): { lat: number; lng: number } {
  const xClamped = Math.max(0, Math.min(100, xPct)) / 100;
  const yClamped = Math.max(0, Math.min(100, yPct)) / 100;
  const lng =
    PAKISTAN_BOUNDING_BOX.minLng +
    xClamped * (PAKISTAN_BOUNDING_BOX.maxLng - PAKISTAN_BOUNDING_BOX.minLng);
  const lat =
    PAKISTAN_BOUNDING_BOX.maxLat -
    yClamped * (PAKISTAN_BOUNDING_BOX.maxLat - PAKISTAN_BOUNDING_BOX.minLat);

  return {
    lat: Math.round(lat * 10000) / 10000,
    lng: Math.round(lng * 10000) / 10000,
  };
}

export interface ProvincePolygonSpec {
  id: 'Balochistan' | 'Sindh' | 'Punjab' | 'KP' | 'GB' | 'AJK' | 'ICT';
  name_en: string;
  name_ur: string;
  labelLat: number;
  labelLng: number;
  coords: Array<[number, number]>;
}

/**
 * High-resolution multi-province vector polygons in [lat, lng] decimal degrees mapped using the
 * exact same bounding box as hospital markers and city pins for zero alignment drift.
 */
export const PAKISTAN_PROVINCE_POLYGONS: ProvincePolygonSpec[] = [
  {
    id: 'Balochistan',
    name_en: 'Balochistan',
    name_ur: 'بلوچستان',
    labelLat: 28.45,
    labelLng: 65.25,
    coords: [
      // Iran border (Koh-i-Malik Siah tripoint south to Jiwani Coast)
      [29.86, 60.88],
      [29.42, 61.12],
      [28.97, 61.58],
      [28.55, 62.12],
      [28.18, 62.65],
      [27.68, 63.18],
      [27.18, 63.26],
      [26.78, 62.72],
      [26.42, 62.15],
      [25.92, 61.82],
      [25.35, 61.62],
      [25.04, 61.74], // Jiwani
      // Makran Coast east toward Hub / Karachi border
      [25.18, 62.08],
      [25.12, 62.32], // Gwadar Peninsula
      [25.24, 62.38],
      [25.26, 63.47], // Pasni
      [25.21, 64.63], // Ormara
      [25.34, 65.58], // Hingol / Kund Malir
      [25.43, 66.58], // Sonmiani Bay
      [25.03, 66.88], // Hub River mouth
      // Kirthar Range north along Sindh border
      [25.55, 67.02],
      [26.18, 67.26],
      [26.82, 67.38],
      [27.45, 67.55],
      [27.95, 67.85],
      [28.45, 68.05], // Jacobabad / Jaffarabad
      [28.48, 69.05],
      [28.65, 69.48], // Kashmore / Dera Bugti
      // Suleiman Range north along Punjab & KP border
      [29.32, 69.72],
      [29.88, 69.92],
      [30.52, 70.05],
      [31.18, 70.14],
      [31.95, 69.88], // Sherani northern tip
      // Durand Line west via Zhob, Qilla Saifullah, Chaman, Chagai
      [31.65, 69.18],
      [31.38, 68.35],
      [31.12, 67.62],
      [30.92, 66.45], // Chaman / Spin Boldak
      [30.25, 66.32],
      [29.82, 66.15], // Nushki north
      [29.52, 64.85], // Dalbandin north
      [29.46, 63.45], // Nok Kundi north
      [29.68, 62.05],
    ],
  },
  {
    id: 'Sindh',
    name_en: 'Sindh',
    name_ur: 'سندھ',
    labelLat: 26.25,
    labelLng: 68.55,
    coords: [
      [25.03, 66.88], // Hub
      [24.84, 66.66], // Cape Monze
      [24.81, 67.02], // Clifton / Karachi Harbour
      [24.65, 67.22],
      [24.16, 67.45], // Keti Bunder / Indus Delta
      [23.72, 68.15], // Sir Creek / Shah Bandar
      [24.18, 68.62], // Badin south
      [24.28, 69.75], // Diplo / Rann edge
      [24.34, 70.82], // Nagarparkar south tip
      [24.72, 71.02], // Nagarparkar east
      [25.18, 70.72],
      [25.68, 70.35], // Umerkot east
      [26.28, 70.18], // Sanghar desert edge
      [27.18, 69.95], // Ghotki desert
      [27.95, 69.82],
      [28.48, 69.62], // Kashmore tripoint
      [28.45, 68.05], // Jacobabad west
      [27.45, 67.55], // Kirthar west
      [26.82, 67.38],
      [26.18, 67.26],
      [25.55, 67.02],
    ],
  },
  {
    id: 'Punjab',
    name_en: 'Punjab',
    name_ur: 'پنجاب',
    labelLat: 31.05,
    labelLng: 72.45,
    coords: [
      [28.48, 69.62], // Kashmore / RYK south-west
      [28.05, 69.85], // Sadiqabad south
      [27.72, 70.85], // Cholistan southern curve
      [28.12, 71.78],
      [28.62, 72.55],
      [29.18, 73.12], // Fort Abbas
      [29.72, 73.52], // Bahawalnagar
      [30.35, 73.92], // Sulemanki / Pakpattan
      [31.12, 74.56], // Kasur / Ganda Singh Wala
      [31.61, 74.59], // Wagah / Lahore east
      [32.15, 75.02], // Narowal
      [32.45, 75.34], // Shakargarh salient
      [32.66, 74.75], // Sialkot / Bajwat
      [32.82, 74.35],
      [32.98, 74.08], // Bhimber / Gujrat junction
      [33.15, 73.75], // Mangla / Jhelum
      [33.55, 73.56], // Kahuta
      [33.92, 73.45], // Murree northern tip
      [33.86, 72.65], // Margalla / Attock north
      [33.88, 72.24], // Attock Bridge
      [33.42, 71.75], // Makhad / Indus gorge
      [32.95, 71.55], // Kalabagh / Mianwali
      [32.45, 71.15], // Isa Khel / Chashma
      [31.82, 70.92], // Bhakkar west
      [31.22, 70.58], // Layyah / Taunsa
      [30.52, 70.24],
      [29.65, 69.95], // Rajanpur west
      [28.65, 69.48],
    ],
  },
  {
    id: 'KP',
    name_en: 'KP',
    name_ur: 'خیبر پختونخوا',
    labelLat: 34.4,
    labelLng: 71.85,
    coords: [
      [31.18, 70.14], // South Waziristan / Gomal south
      [31.88, 69.52], // Wana
      [32.38, 69.28], // Waziristan west curve
      [32.85, 69.62], // Miranshah
      [33.28, 69.92],
      [33.85, 69.85], // Parachinar / Kurram salient
      [33.98, 70.48], // Tirah / Khyber
      [34.12, 71.09], // Torkham Pass
      [34.58, 71.18], // Mohmand / Bajaur
      [35.12, 71.48], // Dir / Arandu
      [35.75, 71.35], // Lower Chitral west
      [36.32, 71.68], // Garam Chashma
      [36.88, 72.92], // Broghil Pass north KP tip
      [36.52, 73.12],
      [36.08, 72.55], // Shandur Pass
      [35.55, 73.45], // Upper Kohistan
      [34.95, 73.78], // Babusar / Naran east
      [34.35, 73.45], // Mansehra / Balakot
      [33.92, 73.45], // Abbottabad / Murree junction
      [33.86, 72.65], // Haripur
      [33.88, 72.24], // Attock Indus
      [33.42, 71.75], // Kohat / Karak
      [32.95, 71.55],
      [32.45, 71.15],
      [31.82, 70.92], // D.I. Khan
      [31.22, 70.58],
    ],
  },
  {
    id: 'AJK',
    name_en: 'AJK',
    name_ur: 'آزاد کشمیر',
    labelLat: 33.85,
    labelLng: 73.92,
    coords: [
      [32.98, 74.08], // Bhimber south
      [33.15, 73.75], // Mirpur / Mangla
      [33.55, 73.56],
      [33.92, 73.45], // Kohala / Muzaffarabad west
      [34.35, 73.45], // Muzaffarabad north
      [34.92, 74.32], // Neelum Valley Sharda / Kel
      [34.62, 74.76], // Kel / Taobat east
      [34.25, 74.28], // Chakothi LoC
      [33.88, 74.08], // Poonch / Hajira
      [33.52, 74.18], // Kotli LoC
    ],
  },
  {
    id: 'GB',
    name_en: 'Gilgit-Baltistan',
    name_ur: 'گلگت بلتستان',
    labelLat: 35.85,
    labelLng: 74.95,
    coords: [
      [35.55, 73.45], // Tangir / Darel
      [36.08, 72.55], // Shandur
      [36.52, 73.12], // Ghizer / Yasin north
      [36.88, 72.92], // Ishkoman / Wakhan border
      [37.06, 74.45], // Kilik / Mintaka
      [37.04, 75.02], // Khunjerab Pass northernmost tip
      [36.68, 75.78], // Shimshal
      [36.02, 76.52], // K2 / Baltoro
      [35.42, 77.22], // Siachen / Saltoro east
      [34.72, 76.25], // Ghanche / Kargil LoC
      [34.92, 74.88], // Astore / Deosai south
      [34.92, 74.32], // Minimarg
      [34.95, 73.78], // Babusar
    ],
  },
  {
    id: 'ICT',
    name_en: 'ICT',
    name_ur: 'اسلام آباد',
    labelLat: 33.7,
    labelLng: 73.06,
    coords: [
      [33.81, 72.86],
      [33.83, 73.31],
      [33.54, 73.23],
      [33.56, 72.85],
    ],
  },
];

export const INDUS_RIVER_COORDS: Array<[number, number]> = [
  [35.35, 75.65],
  [35.92, 74.35],
  [35.42, 74.1],
  [34.85, 72.9],
  [33.88, 72.24],
  [32.95, 71.55],
  [31.83, 70.92],
  [30.05, 70.72],
  [28.9, 70.3],
  [28.35, 69.55],
  [27.7, 68.85],
  [26.45, 67.95],
  [25.39, 68.35],
  [24.22, 67.55],
];

export const PAKISTAN_RIVERS: Array<{ id: string; name: string; coords: Array<[number, number]> }> = [
  { id: 'indus', name: 'Indus River', coords: INDUS_RIVER_COORDS },
  {
    id: 'jhelum',
    name: 'Jhelum River',
    coords: [
      [34.36, 73.47],
      [33.85, 73.58],
      [33.15, 73.75],
      [32.93, 73.72],
      [32.08, 72.62],
      [31.18, 72.18],
    ],
  },
  {
    id: 'chenab',
    name: 'Chenab River',
    coords: [
      [32.68, 74.52],
      [32.42, 74.12],
      [31.95, 73.45],
      [31.48, 72.85],
      [30.65, 71.95],
      [29.35, 71.05],
    ],
  },
  {
    id: 'ravi',
    name: 'Ravi River',
    coords: [
      [32.22, 75.15],
      [31.62, 74.32],
      [31.12, 73.68],
      [30.68, 72.95],
      [30.48, 72.02],
    ],
  },
  {
    id: 'sutlej',
    name: 'Sutlej River',
    coords: [
      [30.98, 74.42],
      [30.35, 73.82],
      [29.95, 72.95],
      [29.42, 71.75],
      [29.35, 71.05],
    ],
  },
  {
    id: 'kabul',
    name: 'Kabul River',
    coords: [
      [34.18, 71.35],
      [34.08, 71.65],
      [34.02, 71.98],
      [33.88, 72.24],
    ],
  },
];

export const PAKISTAN_HIGHWAYS: Array<{ id: string; name: string; coords: Array<[number, number]> }> = [
  {
    id: 'm1_m2_n5',
    name: 'M-1 / M-2 / N-5 Corridor',
    coords: [
      [34.01, 71.56], // Peshawar
      [33.70, 73.05], // Islamabad
      [32.94, 73.72], // Jhelum
      [32.18, 74.19], // Gujranwala
      [31.53, 74.34], // Lahore
      [30.15, 71.52], // Multan
      [29.39, 71.68], // Bahawalpur
      [28.42, 70.30], // RYK
      [27.71, 68.86], // Sukkur
      [25.39, 68.37], // Hyderabad
      [24.86, 67.03], // Karachi
    ],
  },
  {
    id: 'kkh',
    name: 'Karakoram Highway (N-35)',
    coords: [
      [33.70, 73.05], // Islamabad
      [34.17, 73.22], // Abbottabad
      [34.33, 73.20], // Mansehra
      [35.42, 74.10], // Chilas
      [35.92, 74.31], // Gilgit
      [36.32, 74.65], // Hunza
    ],
  },
  {
    id: 'makran_coastal',
    name: 'Makran Coastal / N-25',
    coords: [
      [24.86, 67.03], // Karachi
      [25.03, 66.89], // Hub
      [25.21, 64.63], // Ormara
      [25.26, 63.47], // Pasni
      [25.13, 62.32], // Gwadar
    ],
  },
  {
    id: 'n25_n65',
    name: 'Quetta — Sukkur / Chaman Route',
    coords: [
      [30.92, 66.46], // Chaman
      [30.18, 67.00], // Quetta
      [29.54, 67.88], // Sibi
      [27.71, 68.86], // Sukkur
    ],
  },
];

export interface PakistanRegionPreset {
  id: 'ALL' | 'NORTH' | 'PUNJAB' | 'SINDH' | 'WEST';
  label_en: string;
  label_ur: string;
  viewBox: string;
}

export const PAKISTAN_REGION_PRESETS: PakistanRegionPreset[] = [
  { id: 'ALL', label_en: 'All Pakistan', label_ur: 'پورا پاکستان', viewBox: '0 0 100 100' },
  { id: 'NORTH', label_en: 'North · ICT/KP/GB', label_ur: 'شمال (اسلام آباد/KP/GB)', viewBox: '55 2 38 35' },
  { id: 'PUNJAB', label_en: 'Central Punjab', label_ur: 'پنجاب', viewBox: '54 21 34 38' },
  { id: 'SINDH', label_en: 'Sindh & Coast', label_ur: 'سندھ و ساحل', viewBox: '34 62 32 37' },
  { id: 'WEST', label_en: 'Balochistan', label_ur: 'بلوچستان', viewBox: '1 36 55 58' },
];

export const PAKISTAN_PROVINCES_LIST = [
  'ALL',
  'ICT',
  'Punjab',
  'Sindh',
  'KP',
  'Balochistan',
  'GB',
  'AJK',
] as const;

export interface CityArterialRoad {
  id: string;
  city: string;
  name: string;
  coords: Array<[number, number]>;
}

/**
 * Offline arterial streets, expressways, and ring roads across major Pakistani cities
 * rendered dynamically when zooming into city/district detail levels.
 */
export const PAKISTAN_CITY_ROADS: CityArterialRoad[] = [
  // Islamabad & Rawalpindi
  { id: 'isb_srinagar', city: 'Islamabad', name: 'Srinagar Hwy', coords: [[33.650, 72.905], [33.684, 73.012], [33.702, 73.065], [33.729, 73.135]] },
  { id: 'isb_jinnah', city: 'Islamabad', name: 'Jinnah Ave / Margalla Rd', coords: [[33.694, 72.985], [33.715, 73.054], [33.736, 73.095]] },
  { id: 'isb_expy', city: 'Islamabad', name: 'Islamabad Expy', coords: [[33.716, 73.076], [33.675, 73.066], [33.620, 73.098], [33.532, 73.150]] },
  { id: 'isb_ijp', city: 'Islamabad', name: 'I.J.P. Rd', coords: [[33.658, 72.985], [33.662, 73.045], [33.672, 73.084]] },
  { id: 'rwp_murree', city: 'Rawalpindi', name: 'Murree Rd', coords: [[33.588, 73.048], [33.625, 73.062], [33.669, 73.079]] },
  { id: 'rwp_gt', city: 'Rawalpindi', name: 'G.T. Rd / Mall Rd', coords: [[33.745, 72.798], [33.642, 72.978], [33.595, 73.052], [33.541, 73.124]] },
  // Lahore
  { id: 'lhr_canal', city: 'Lahore', name: 'Canal Bank Rd', coords: [[31.425, 74.198], [31.498, 74.294], [31.535, 74.345], [31.578, 74.415]] },
  { id: 'lhr_ring', city: 'Lahore', name: 'Lahore Ring Rd', coords: [[31.608, 74.285], [31.585, 74.415], [31.482, 74.432], [31.398, 74.325], [31.435, 74.195]] },
  { id: 'lhr_ferozepur', city: 'Lahore', name: 'Ferozepur Rd', coords: [[31.572, 74.316], [31.515, 74.332], [31.428, 74.355], [31.345, 74.365]] },
  { id: 'lhr_mall', city: 'Lahore', name: 'Mall Rd / Jail Rd', coords: [[31.568, 74.302], [31.552, 74.342], [31.535, 74.398]] },
  // Karachi
  { id: 'khi_shfaisal', city: 'Karachi', name: 'Shahrah-e-Faisal', coords: [[24.852, 67.024], [24.865, 67.068], [24.888, 67.142], [24.906, 67.198]] },
  { id: 'khi_univ', city: 'Karachi', name: 'University Rd / Lyari', coords: [[24.872, 67.032], [24.904, 67.078], [24.941, 67.121]] },
  { id: 'khi_clifton', city: 'Karachi', name: 'Clifton / Korangi Rd', coords: [[24.812, 67.022], [24.832, 67.064], [24.828, 67.145]] },
  { id: 'khi_hub_north', city: 'Karachi', name: 'Sher Shah Suri / Orangi', coords: [[24.882, 66.972], [24.922, 67.018], [24.958, 67.065]] },
  // Peshawar
  { id: 'psw_ring', city: 'Peshawar', name: 'Peshawar Ring Rd', coords: [[34.028, 71.472], [34.042, 71.565], [33.992, 71.595], [33.972, 71.478]] },
  { id: 'psw_jamrud', city: 'Peshawar', name: 'Jamrud / University Rd', coords: [[34.006, 71.572], [33.998, 71.495], [33.991, 71.432]] },
  // Quetta
  { id: 'qta_jinnah', city: 'Quetta', name: 'Jinnah / Zarghoon Rd', coords: [[30.154, 66.988], [30.184, 67.002], [30.214, 67.025]] },
  { id: 'qta_sariab', city: 'Quetta', name: 'Sariab / Samungli Rd', coords: [[30.118, 66.985], [30.183, 66.998], [30.228, 66.942]] },
  // Multan & Faisalabad
  { id: 'mux_bosan', city: 'Multan', name: 'Bosan / Nishtar Rd', coords: [[30.132, 71.482], [30.168, 71.518], [30.235, 71.525]] },
  { id: 'fsd_canal', city: 'Faisalabad', name: 'Canal Expy / Sargodha Rd', coords: [[31.385, 73.045], [31.425, 73.095], [31.468, 73.145]] },
  // Hyderabad, Sukkur, Abbottabad, Swat, Gilgit, Gwadar
  { id: 'hyd_auto', city: 'Hyderabad', name: 'Autobahn / Jamshoro Rd', coords: [[25.372, 68.328], [25.394, 68.368], [25.415, 68.405]] },
  { id: 'suk_barrage', city: 'Sukkur', name: 'Barrage / Rohri Rd', coords: [[27.685, 68.828], [27.706, 68.862], [27.692, 68.895]] },
  { id: 'atd_kkh', city: 'Abbottabad', name: 'Mansehra / Supply Rd', coords: [[34.128, 73.195], [34.168, 73.222], [34.212, 73.235]] },
  { id: 'swt_bypass', city: 'Swat', name: 'Mingora / Saidu Rd', coords: [[34.742, 72.352], [34.776, 72.360], [34.812, 72.375]] },
  { id: 'glt_river', city: 'Gilgit', name: 'River View / Airport Rd', coords: [[35.915, 74.265], [35.921, 74.312], [35.928, 74.365]] },
  { id: 'gwd_marine', city: 'Gwadar', name: 'Marine Dr / Coastal Hwy', coords: [[25.108, 62.295], [25.128, 62.326], [25.158, 62.365]] },
];

export const PAKISTAN_LOCATIONS: OfflineLocationEntry[] = [
  // Islamabad Capital Territory (7)
  { id: 'loc_isb_g8', label: 'Islamabad — G-8 / F-8 / PIMS Area', district: 'Islamabad', tehsil: 'G-8/3 ICT', province: 'ICT', lat: 33.7026, lng: 73.0531, keywords: ['f8', 'g8', 'pims', 'centaurus'] },
  { id: 'loc_isb_f6', label: 'Islamabad — F-6 / G-6 / Blue Area', district: 'Islamabad', tehsil: 'G-6/2 ICT', province: 'ICT', lat: 33.7215, lng: 73.0764, keywords: ['f6', 'g6', 'polyclinic', 'blue area'] },
  { id: 'loc_isb_h8', label: 'Islamabad — H-8 / Faizabad / I-8 / Shifa', district: 'Islamabad', tehsil: 'H-8/4 ICT', province: 'ICT', lat: 33.6756, lng: 73.0659, keywords: ['h8', 'shifa', 'faizabad', 'i8'] },
  { id: 'loc_isb_g11', label: 'Islamabad — G-11 / F-10 / F-11 / E-11', district: 'Islamabad', tehsil: 'G-11 / F-10', province: 'ICT', lat: 33.6798, lng: 72.9998, keywords: ['f10', 'f11', 'g10', 'g11', 'e11', 'd12'] },
  { id: 'loc_isb_bk', label: 'Islamabad — Bhara Kahu / Bani Gala', district: 'Islamabad', tehsil: 'Bhara Kahu', province: 'ICT', lat: 33.7436, lng: 73.1753, keywords: ['barakahu', 'bani gala'] },
  { id: 'loc_isb_tarnol', label: 'Islamabad — Tarnol / G-13 / D-17', district: 'Islamabad', tehsil: 'Tarnol', province: 'ICT', lat: 33.6498, lng: 72.9052, keywords: ['tarnol', 'g13', 'g15', 'd17'] },
  { id: 'loc_isb_dha', label: 'Islamabad — DHA / Bahria / PWD / Sihala', district: 'Islamabad', tehsil: 'Sihala / DHA', province: 'ICT', lat: 33.5322, lng: 73.1495, keywords: ['dha', 'bahria', 'pwd', 'rawat', 'sihala'] },

  // Punjab (Rawalpindi & All Districts)
  { id: 'loc_rwp_sat', label: 'Rawalpindi — Satellite Town (Blocks A–F / 6th Rd)', district: 'Rawalpindi', tehsil: 'Satellite Town', province: 'Punjab', lat: 33.6415, lng: 73.0738, keywords: ['satellite town', '6th road', 'commercial market', 'holy family', 'chandni chowk'] },
  { id: 'loc_rwp_saddar', label: 'Rawalpindi — Saddar / Mall Road / Cantt / CMH', district: 'Rawalpindi', tehsil: 'Rawalpindi Cantt', province: 'Punjab', lat: 33.5952, lng: 73.0518, keywords: ['saddar', 'mall road', 'cmh', 'cantt', 'mh', 'kashmir road'] },
  { id: 'loc_rwp_raja', label: 'Rawalpindi — Raja Bazaar / Dhoke Hassu / Pirwadhai', district: 'Rawalpindi', tehsil: 'Rawalpindi City', province: 'Punjab', lat: 33.6148, lng: 73.0492, keywords: ['raja bazaar', 'dhoke hassu', 'pirwadhai', 'committee chowk', 'dhq'] },
  { id: 'loc_rwp_westridge', label: 'Rawalpindi — Peshawar Rd / Westridge / Chohr / Tench', district: 'Rawalpindi', tehsil: 'Westridge / Cantt', province: 'Punjab', lat: 33.6068, lng: 73.0124, keywords: ['westridge', 'peshawar road', 'chohr', 'tench bhatta', 'misrial'] },
  { id: 'loc_rwp_chaklala', label: 'Rawalpindi — Chaklala Scheme 3 / Gulraiz / Airport Rd', district: 'Rawalpindi', tehsil: 'Chaklala Cantt', province: 'Punjab', lat: 33.5754, lng: 73.0956, keywords: ['chaklala', 'scheme 3', 'gulraiz', 'airport road', 'lalkurti'] },
  { id: 'loc_rwp_bahria', label: 'Rawalpindi — Bahria Town (Phase 1–8) / DHA', district: 'Rawalpindi', tehsil: 'Bahria / DHA', province: 'Punjab', lat: 33.5162, lng: 73.1185, keywords: ['bahria', 'dha', 'phase 7', 'phase 8', 'sawan'] },
  { id: 'loc_rwp_adiala', label: 'Rawalpindi — Adiala Road / Morgah / Kotha Kalan', district: 'Rawalpindi', tehsil: 'Morgah / Adiala', province: 'Punjab', lat: 33.5562, lng: 73.0684, keywords: ['adiala', 'morgah', 'kotha kalan', 'jarahi'] },
  { id: 'loc_rwp_rawat', label: 'Rawalpindi — Rawat / Chakri / Kahuta / Kallar Syedan', district: 'Rawalpindi', tehsil: 'Kahuta / Kallar Syedan', province: 'Punjab', lat: 33.4892, lng: 73.2184, keywords: ['rawat', 'chakri', 'kahuta', 'kallar syedan', 'chontra'] },
  { id: 'loc_rwp_taxila', label: 'Rawalpindi — Taxila / Wah Cantt / Hassan Abdal', district: 'Rawalpindi', tehsil: 'Taxila / Wah', province: 'Punjab', lat: 33.7458, lng: 72.7989, keywords: ['wah cantt', 'taxila', 'basti', 'lalarukh', 'pof'] },
  { id: 'loc_rwp_gk', label: 'Rawalpindi — Gujar Khan / Mandra / Bewal / Daultala', district: 'Rawalpindi', tehsil: 'Gujar Khan', province: 'Punjab', lat: 33.2614, lng: 73.3052, keywords: ['gujar khan', 'mandra', 'bewal', 'daultala'] },
  { id: 'loc_murree_kotli', label: 'Murree — Kotli Sattian / Patriata / Dewal', district: 'Murree', tehsil: 'Kotli Sattian', province: 'Punjab', lat: 33.7924, lng: 73.5248, keywords: ['kotli sattian', 'patriata', 'dewal'] },
  { id: 'loc_murree', label: 'Murree — Mall Road / Bhurban / Lower Topa', district: 'Murree', tehsil: 'Murree', province: 'Punjab', lat: 33.9062, lng: 73.3941 },
  { id: 'loc_attock', label: 'Attock — Attock City / Hasan Abdal / Kamra', district: 'Attock', tehsil: 'Attock City', province: 'Punjab', lat: 33.7681, lng: 72.3607, keywords: ['fateh jang', 'hasan abdal', 'kamra'] },
  { id: 'loc_chakwal', label: 'Chakwal — Chakwal City / Talagang / Kallar Kahar', district: 'Chakwal', tehsil: 'Chakwal City', province: 'Punjab', lat: 32.9316, lng: 72.8529, keywords: ['talagang', 'kallar kahar'] },
  { id: 'loc_jhelum', label: 'Jhelum — Jhelum City / Dina / Sohawa', district: 'Jhelum', tehsil: 'Jhelum', province: 'Punjab', lat: 32.9425, lng: 73.7257 },
  { id: 'loc_lhr_gulberg', label: 'Lahore — Gulberg / Mall Road / Shadman / Mayo', district: 'Lahore', tehsil: 'Gulberg / Jail Rd', province: 'Punjab', lat: 31.5297, lng: 74.3436, keywords: ['gulberg', 'shadman', 'mayo', 'services', 'anarkali'] },
  { id: 'loc_lhr_johar', label: 'Lahore — Johar Town / Model Town / Faisal Town', district: 'Lahore', tehsil: 'Johar Town / Model Town', province: 'Punjab', lat: 31.4697, lng: 74.2728, keywords: ['johar town', 'model town', 'shaukat khanum', 'jinnah'] },
  { id: 'loc_lhr_dha', label: 'Lahore — DHA / Cantt / Cavalry Ground', district: 'Lahore', tehsil: 'DHA / Cantt', province: 'Punjab', lat: 31.4805, lng: 74.3976, keywords: ['dha lahore', 'cantt', 'askari'] },
  { id: 'loc_lhr_bahria', label: 'Lahore — Bahria Town / Raiwind / Thokar', district: 'Lahore', tehsil: 'Raiwind / Bahria', province: 'Punjab', lat: 31.3688, lng: 74.1806, keywords: ['raiwind', 'thokar', 'bahria lahore'] },
  { id: 'loc_lhr_shahdara', label: 'Lahore — Shahdara / Badami Bagh / Ravi Rd', district: 'Lahore', tehsil: 'Shahdara Town', province: 'Punjab', lat: 31.6163, lng: 74.2874, keywords: ['shahdara', 'badami bagh'] },
  { id: 'loc_sheikhupura', label: 'Sheikhupura — Civil Lines / Muridke / Sharaqpur', district: 'Sheikhupura', tehsil: 'Sheikhupura City', province: 'Punjab', lat: 31.7131, lng: 73.9783, keywords: ['muridke', 'nankana'] },
  { id: 'loc_kasur', label: 'Kasur — Kasur City / Pattoki / Chunian', district: 'Kasur', tehsil: 'Kasur City', province: 'Punjab', lat: 31.1179, lng: 74.4408, keywords: ['pattoki', 'chunian'] },
  { id: 'loc_okara', label: 'Okara — Okara City / Renala Khurd / Depalpur', district: 'Okara', tehsil: 'Okara City', province: 'Punjab', lat: 30.8081, lng: 73.4458, keywords: ['renala', 'depalpur'] },
  { id: 'loc_pakpattan', label: 'Pakpattan — Pakpattan City / Arifwala', district: 'Pakpattan', tehsil: 'Pakpattan', province: 'Punjab', lat: 30.3431, lng: 73.3894, keywords: ['arifwala'] },
  { id: 'loc_gjw', label: 'Gujranwala — Civil Lines / Satellite Town / Kamoke', district: 'Gujranwala', tehsil: 'Gujranwala City', province: 'Punjab', lat: 32.1877, lng: 74.1945, keywords: ['kamoke', 'wazirabad'] },
  { id: 'loc_skt', label: 'Sialkot — Cantt / Daska / Sambrial / Pasrur', district: 'Sialkot', tehsil: 'Sialkot Cantt', province: 'Punjab', lat: 32.4951, lng: 74.5313, keywords: ['daska', 'pasrur', 'sambrial'] },
  { id: 'loc_narowal', label: 'Narowal — Narowal City / Shakargarh', district: 'Narowal', tehsil: 'Narowal', province: 'Punjab', lat: 32.102, lng: 74.8732, keywords: ['shakargarh', 'zafarwal'] },
  { id: 'loc_gujrat', label: 'Gujrat — Gujrat City / Kharian / Lalamusa', district: 'Gujrat', tehsil: 'Gujrat', province: 'Punjab', lat: 32.5731, lng: 74.075, keywords: ['kharian', 'lalamusa'] },
  { id: 'loc_mandi_bahauddin', label: 'Mandi Bahauddin — Phalia / Malakwal', district: 'Mandi Bahauddin', tehsil: 'Mandi Bahauddin', province: 'Punjab', lat: 32.5861, lng: 73.4917 },
  { id: 'loc_hafizabad', label: 'Hafizabad — Hafizabad City / Pindi Bhattian', district: 'Hafizabad', tehsil: 'Hafizabad', province: 'Punjab', lat: 32.0709, lng: 73.688 },
  { id: 'loc_fsd', label: 'Faisalabad — Peoples Colony / Civil Lines / Madina Town', district: 'Faisalabad', tehsil: 'Civil Lines', province: 'Punjab', lat: 31.418, lng: 73.079, keywords: ['allied', 'jhang bazaar'] },
  { id: 'loc_tts', label: 'Toba Tek Singh — Gojra / Kamalia / Pir Mahal', district: 'Toba Tek Singh', tehsil: 'Toba Tek Singh', province: 'Punjab', lat: 30.9743, lng: 72.4827, keywords: ['gojra', 'kamalia'] },
  { id: 'loc_jhang', label: 'Jhang — Jhang Sadar / Shorkot / Chiniot', district: 'Jhang', tehsil: 'Jhang Sadar', province: 'Punjab', lat: 31.2681, lng: 72.3181, keywords: ['chiniot', 'shorkot'] },
  { id: 'loc_sargodha', label: 'Sargodha — Satellite Town / University Rd / Bhalwal', district: 'Sargodha', tehsil: 'Sargodha City', province: 'Punjab', lat: 32.0837, lng: 72.6711, keywords: ['bhalwal'] },
  { id: 'loc_mianwali', label: 'Mianwali — Mianwali City / Isa Khel / Kalabagh', district: 'Mianwali', tehsil: 'Mianwali', province: 'Punjab', lat: 32.5741, lng: 71.5264, keywords: ['kalabagh', 'piplan'] },
  { id: 'loc_khushab', label: 'Khushab — Jauharabad / Noorpur Thal', district: 'Khushab', tehsil: 'Jauharabad', province: 'Punjab', lat: 32.2967, lng: 72.3525, keywords: ['jauharabad'] },
  { id: 'loc_bhakkar', label: 'Bhakkar — Bhakkar City / Darya Khan / Mankera', district: 'Bhakkar', tehsil: 'Bhakkar', province: 'Punjab', lat: 31.6253, lng: 71.0657 },
  { id: 'loc_mux', label: 'Multan — Nishtar Rd / Cantt / Bosan Rd / Shah Rukn-e-Alam', district: 'Multan', tehsil: 'Nishtar / Cantt', province: 'Punjab', lat: 30.1575, lng: 71.5249, keywords: ['nishtar', 'bosan'] },
  { id: 'loc_khanewal', label: 'Khanewal — Khanewal City / Mian Channu / Kabirwala', district: 'Khanewal', tehsil: 'Khanewal', province: 'Punjab', lat: 30.3017, lng: 71.9321, keywords: ['mian channu', 'kabirwala'] },
  { id: 'loc_vehari', label: 'Vehari — Vehari City / Burewala / Mailsi', district: 'Vehari', tehsil: 'Vehari', province: 'Punjab', lat: 30.0442, lng: 72.3441, keywords: ['burewala', 'mailsi'] },
  { id: 'loc_lodhran', label: 'Lodhran — Lodhran City / Dunyapur / Kahror Pacca', district: 'Lodhran', tehsil: 'Lodhran', province: 'Punjab', lat: 29.5339, lng: 71.6324 },
  { id: 'loc_sahiwal', label: 'Sahiwal — Farid Town / Chichawatni', district: 'Sahiwal', tehsil: 'Sahiwal City', province: 'Punjab', lat: 30.6682, lng: 73.1114, keywords: ['chichawatni'] },
  { id: 'loc_bwp', label: 'Bahawalpur — Model Town / Circular Rd / Yazman', district: 'Bahawalpur', tehsil: 'Bahawalpur City', province: 'Punjab', lat: 29.3941, lng: 71.6789, keywords: ['yazman', 'ahmadpur'] },
  { id: 'loc_bahawalnagar', label: 'Bahawalnagar — Chishtian / Haroonabad / Fort Abbas', district: 'Bahawalnagar', tehsil: 'Bahawalnagar', province: 'Punjab', lat: 29.9987, lng: 73.2536, keywords: ['chishtian', 'haroonabad'] },
  { id: 'loc_ryk', label: 'Rahim Yar Khan — Khanpur / Sadiqabad / Liaquatpur', district: 'Rahim Yar Khan', tehsil: 'RYK City', province: 'Punjab', lat: 28.4212, lng: 70.2989, keywords: ['sadiqabad', 'khanpur'] },
  { id: 'loc_dgk', label: 'Dera Ghazi Khan — D.G. Khan / Taunsa / Kot Chutta', district: 'Dera Ghazi Khan', tehsil: 'D.G. Khan City', province: 'Punjab', lat: 30.0489, lng: 70.6455, keywords: ['taunsa', 'rajanpur'] },
  { id: 'loc_muzaffargarh', label: 'Muzaffargarh — Kot Addu / Alipur / Layyah', district: 'Muzaffargarh', tehsil: 'Muzaffargarh', province: 'Punjab', lat: 30.0703, lng: 71.1933, keywords: ['kot addu', 'layyah'] },

  // Sindh (22)
  { id: 'loc_khi_saddar', label: 'Karachi — Saddar / Civil / Clifton / Defence', district: 'Karachi', tehsil: 'South / Clifton / DHA', province: 'Sindh', lat: 24.8415, lng: 67.0291, keywords: ['clifton', 'dha karachi', 'jpmc', 'saddar'] },
  { id: 'loc_khi_gulshan', label: 'Karachi — Stadium Rd / Gulshan / Bahadurabad / PECHS', district: 'Karachi', tehsil: 'East / Gulshan', province: 'Sindh', lat: 24.8919, lng: 67.0747, keywords: ['aku', 'aga khan', 'liaquat national', 'gulshan', 'johar'] },
  { id: 'loc_khi_nazim', label: 'Karachi — Nazimabad / North Nazimabad / Federal B Area', district: 'Karachi', tehsil: 'Central / Nazimabad', province: 'Sindh', lat: 24.9222, lng: 67.0342, keywords: ['nazimabad', 'ziauddin', 'abbasi'] },
  { id: 'loc_khi_korangi', label: 'Karachi — Korangi / Landhi / Malir / Shah Faisal', district: 'Karachi', tehsil: 'Korangi / Malir', province: 'Sindh', lat: 24.826, lng: 67.131, keywords: ['indus', 'korangi', 'landhi', 'malir'] },
  { id: 'loc_khi_orangi', label: 'Karachi — Orangi Town / Baldia / Kemari / SITE', district: 'Karachi', tehsil: 'West / Orangi', province: 'Sindh', lat: 24.9412, lng: 66.9895, keywords: ['orangi', 'baldia', 'site', 'kemari'] },
  { id: 'loc_hyd', label: 'Hyderabad — Saddar / Qasimabad / Latifabad / Jamshoro', district: 'Hyderabad', tehsil: 'City / Qasimabad', province: 'Sindh', lat: 25.3924, lng: 68.3688, keywords: ['jamshoro', 'latifabad', 'qasimabad'] },
  { id: 'loc_sukkur', label: 'Sukkur — Barrage Rd / Rohri / Pano Akil', district: 'Sukkur', tehsil: 'Sukkur City', province: 'Sindh', lat: 27.7052, lng: 68.8574, keywords: ['rohri', 'pano akil'] },
  { id: 'loc_khairpur', label: 'Khairpur — Khairpur Mirs / Gambat / Ranipur', district: 'Khairpur', tehsil: 'Khairpur', province: 'Sindh', lat: 27.5295, lng: 68.7592, keywords: ['gambat', 'ranipur'] },
  { id: 'loc_ghotki', label: 'Ghotki — Mirpur Mathelo / Daharki / Ubauro', district: 'Ghotki', tehsil: 'Mirpur Mathelo', province: 'Sindh', lat: 28.006, lng: 69.3161 },
  { id: 'loc_larkana', label: 'Larkana — Chandka / Ratodero / Qambar Shahdadkot', district: 'Larkana', tehsil: 'Larkana City', province: 'Sindh', lat: 27.557, lng: 68.2028, keywords: ['chandka', 'qambar'] },
  { id: 'loc_shikarpur', label: 'Shikarpur — Shikarpur City / Garhi Yasin', district: 'Shikarpur', tehsil: 'Shikarpur', province: 'Sindh', lat: 27.9556, lng: 68.6382 },
  { id: 'loc_jacobabad', label: 'Jacobabad — Jacobabad City / Thul / Kandhkot', district: 'Jacobabad', tehsil: 'Jacobabad', province: 'Sindh', lat: 28.2819, lng: 68.4388, keywords: ['kandhkot', 'kashmore'] },
  { id: 'loc_dadu', label: 'Dadu — Dadu City / Sehwan / Mehar', district: 'Dadu', tehsil: 'Dadu', province: 'Sindh', lat: 26.7319, lng: 67.775, keywords: ['sehwan', 'johi'] },
  { id: 'loc_nawabshah', label: 'Nawabshah (Shaheed Benazirabad) / Sakrand', district: 'Nawabshah', tehsil: 'Nawabshah', province: 'Sindh', lat: 26.2483, lng: 68.4096, keywords: ['benazirabad', 'pmch'] },
  { id: 'loc_naushahro', label: 'Naushahro Feroze — Moro / Kandiaro / Mehrabpur', district: 'Naushahro Feroze', tehsil: 'Moro / Naushahro', province: 'Sindh', lat: 26.8401, lng: 68.1227, keywords: ['moro'] },
  { id: 'loc_sanghar', label: 'Sanghar — Tando Adam / Shahdadpur / Sinjhoro', district: 'Sanghar', tehsil: 'Sanghar', province: 'Sindh', lat: 26.0466, lng: 68.9481, keywords: ['tando adam', 'shahdadpur'] },
  { id: 'loc_mirpurkhas', label: 'Mirpurkhas — Satellite Town / Digri / Kot Ghulam M.', district: 'Mirpurkhas', tehsil: 'Mirpurkhas', province: 'Sindh', lat: 25.5251, lng: 69.0159 },
  { id: 'loc_umerkot', label: 'Umerkot — Umerkot City / Kunri / Samaro', district: 'Umerkot', tehsil: 'Umerkot', province: 'Sindh', lat: 25.3616, lng: 69.7361 },
  { id: 'loc_mithi', label: 'Tharparkar — Mithi / Islamkot / Nagarparkar', district: 'Tharparkar', tehsil: 'Mithi', province: 'Sindh', lat: 24.7429, lng: 69.8058, keywords: ['thar', 'mithi', 'nagarparkar'] },
  { id: 'loc_badin', label: 'Badin — Badin City / Matli / Tando Bago', district: 'Badin', tehsil: 'Badin', province: 'Sindh', lat: 24.6558, lng: 68.8383 },
  { id: 'loc_thatta', label: 'Thatta / Makli / Keti Bunder / Sujawal', district: 'Thatta', tehsil: 'Thatta City', province: 'Sindh', lat: 24.7475, lng: 67.9235, keywords: ['sujawal', 'keti bunder'] },
  { id: 'loc_tando_allahyar', label: 'Tando Allahyar / Tando Muhammad Khan', district: 'Tando Allahyar', tehsil: 'Tando Allahyar', province: 'Sindh', lat: 25.4608, lng: 68.7192 },

  // Khyber Pakhtunkhwa (22)
  { id: 'loc_psw_city', label: 'Peshawar — City / Saddar / Lady Reading Area', district: 'Peshawar', tehsil: 'Peshawar City', province: 'KP', lat: 34.0067, lng: 71.5681 },
  { id: 'loc_psw_hyb', label: 'Peshawar — Hayatabad / University Town / Peshawar Cantt', district: 'Peshawar', tehsil: 'Hayatabad / Univ Town', province: 'KP', lat: 33.9912, lng: 71.4481, keywords: ['rmi', 'rehman medical', 'hmc', 'kth'] },
  { id: 'loc_nowshera', label: 'Nowshera — Nowshera Cantt / Pabbi / Akora Khattak', district: 'Nowshera', tehsil: 'Nowshera', province: 'KP', lat: 34.0153, lng: 71.9747, keywords: ['pabbi', 'risalpur'] },
  { id: 'loc_charsadda', label: 'Charsadda — Charsadda City / Shabqadar / Tangi', district: 'Charsadda', tehsil: 'Charsadda', province: 'KP', lat: 34.1494, lng: 71.7308 },
  { id: 'loc_mardan', label: 'Mardan — Sheikh Maltoon / Takht Bhai / Katlang', district: 'Mardan', tehsil: 'Mardan City', province: 'KP', lat: 34.1986, lng: 72.0404 },
  { id: 'loc_swabi', label: 'Swabi — Swabi City / Topi / Zaida / GIKI', district: 'Swabi', tehsil: 'Swabi', province: 'KP', lat: 34.1202, lng: 72.4698, keywords: ['topi', 'giki'] },
  { id: 'loc_haripur', label: 'Haripur — Haripur City / Hattar / Khanpur / Ghazi', district: 'Haripur', tehsil: 'Haripur', province: 'KP', lat: 33.9942, lng: 72.9333, keywords: ['hattar', 'tarbela'] },
  { id: 'loc_atd', label: 'Abbottabad — Mandian / Supply / Havelian / Nathiagali', district: 'Abbottabad', tehsil: 'Abbottabad', province: 'KP', lat: 34.1688, lng: 73.2215, keywords: ['ayub', 'havelian'] },
  { id: 'loc_mansehra', label: 'Mansehra — Mansehra City / Balakot / Shinkiari / Oghi', district: 'Mansehra', tehsil: 'Mansehra', province: 'KP', lat: 34.3313, lng: 73.198, keywords: ['balakot', 'naran'] },
  { id: 'loc_battagram', label: 'Battagram — Battagram / Allai / Thakot', district: 'Battagram', tehsil: 'Battagram', province: 'KP', lat: 34.6772, lng: 73.0233 },
  { id: 'loc_kohistan', label: 'Kohistan — Dasu / Pattan / Besham', district: 'Kohistan', tehsil: 'Dasu / Besham', province: 'KP', lat: 35.2917, lng: 73.2906 },
  { id: 'loc_swat', label: 'Swat — Mingora / Saidu Sharif / Matta / Kalam', district: 'Swat', tehsil: 'Mingora / Saidu', province: 'KP', lat: 34.7717, lng: 72.3602, keywords: ['kalam', 'bahrain', 'matta'] },
  { id: 'loc_shangla', label: 'Shangla — Alpuri / Besham / Puran', district: 'Shangla', tehsil: 'Alpuri', province: 'KP', lat: 34.8872, lng: 72.6003, keywords: ['alpuri'] },
  { id: 'loc_buner', label: 'Buner — Daggar / Totalai / Pir Baba', district: 'Buner', tehsil: 'Daggar', province: 'KP', lat: 34.4945, lng: 72.4841 },
  { id: 'loc_malakand', label: 'Malakand — Batkhela / Dargai / Chakdara', district: 'Malakand', tehsil: 'Batkhela', province: 'KP', lat: 34.6147, lng: 71.9708 },
  { id: 'loc_dir', label: 'Dir — Timergara (Lower Dir) / Dir Town (Upper Dir)', district: 'Lower Dir', tehsil: 'Timergara / Dir', province: 'KP', lat: 34.8278, lng: 71.8423, keywords: ['timergara', 'upper dir'] },
  { id: 'loc_chitral', label: 'Chitral — Lower Chitral / Upper Booni / Mastuj', district: 'Chitral', tehsil: 'Chitral Town', province: 'KP', lat: 35.8518, lng: 71.7864, keywords: ['booni', 'mastuj'] },
  { id: 'loc_kohat', label: 'Kohat — Kohat City / Hangu / Karak / Lachi', district: 'Kohat', tehsil: 'Kohat City', province: 'KP', lat: 33.5869, lng: 71.4414, keywords: ['hangu', 'karak'] },
  { id: 'loc_parachinar', label: 'Kurram — Parachinar / Sadda / Alizai', district: 'Kurram', tehsil: 'Parachinar', province: 'KP', lat: 33.8992, lng: 70.1008, keywords: ['kurram', 'parachinar'] },
  { id: 'loc_bannu', label: 'Bannu — Bannu City / Lakki Marwat / Miranshah Rd', district: 'Bannu', tehsil: 'Bannu City', province: 'KP', lat: 32.9861, lng: 70.6042, keywords: ['lakki marwat', 'miranshah'] },
  { id: 'loc_tank', label: 'Tank — Tank City / Wana (South Waziristan)', district: 'Tank', tehsil: 'Tank', province: 'KP', lat: 32.221, lng: 70.3793, keywords: ['wana', 'waziristan'] },
  { id: 'loc_dikhan', label: 'D.I. Khan — D.I. Khan City / Paharpur / Kulachi', district: 'Dera Ismail Khan', tehsil: 'D.I. Khan', province: 'KP', lat: 31.8326, lng: 70.9024 },

  // Balochistan (15)
  { id: 'loc_qta', label: 'Quetta — Jinnah Rd / Brewery Rd / Cantt / Samungli', district: 'Quetta', tehsil: 'Quetta City', province: 'Balochistan', lat: 30.183, lng: 66.9987 },
  { id: 'loc_chaman', label: 'Chaman / Qilla Abdullah / Pishin', district: 'Chaman', tehsil: 'Chaman', province: 'Balochistan', lat: 30.921, lng: 66.4597, keywords: ['pishin', 'qilla abdullah'] },
  { id: 'loc_ziarat', label: 'Ziarat / Harnai / Sanjavi', district: 'Ziarat', tehsil: 'Ziarat', province: 'Balochistan', lat: 30.3814, lng: 67.7256 },
  { id: 'loc_zhob', label: 'Zhob / Qilla Saifullah / Muslim Bagh', district: 'Zhob', tehsil: 'Zhob City', province: 'Balochistan', lat: 31.3417, lng: 69.4486, keywords: ['qilla saifullah'] },
  { id: 'loc_loralai', label: 'Loralai / Duki / Barkhan / Kohlu', district: 'Loralai', tehsil: 'Loralai', province: 'Balochistan', lat: 30.3705, lng: 68.5979, keywords: ['barkhan', 'kohlu'] },
  { id: 'loc_sibi', label: 'Sibi / Dera Murad Jamali / Jafarabad', district: 'Sibi', tehsil: 'Sibi', province: 'Balochistan', lat: 29.543, lng: 67.8773, keywords: ['nasirabad', 'jafarabad'] },
  { id: 'loc_nushki', label: 'Nushki / Dalbandin / Chagai / Taftan', district: 'Nushki', tehsil: 'Nushki / Chagai', province: 'Balochistan', lat: 29.5553, lng: 66.0215, keywords: ['chagai', 'dalbandin', 'taftan'] },
  { id: 'loc_kalat', label: 'Kalat / Mastung / Surab', district: 'Kalat', tehsil: 'Kalat', province: 'Balochistan', lat: 29.0266, lng: 66.5936, keywords: ['mastung'] },
  { id: 'loc_khuzdar', label: 'Khuzdar — Wadh / Nal / Zehri', district: 'Khuzdar', tehsil: 'Khuzdar', province: 'Balochistan', lat: 27.8119, lng: 66.6109 },
  { id: 'loc_hub', label: 'Hub / Lasbela / Uthal / Bela', district: 'Lasbela', tehsil: 'Hub / Uthal', province: 'Balochistan', lat: 25.0252, lng: 66.8904, keywords: ['hub', 'uthal', 'gadani', 'vindar'] },
  { id: 'loc_panjgur', label: 'Panjgur — Panjgur Town / Washuk / Awaran', district: 'Panjgur', tehsil: 'Panjgur', province: 'Balochistan', lat: 26.9719, lng: 64.0944, keywords: ['washuk', 'awaran'] },
  { id: 'loc_turbat', label: 'Turbat (Kech) / Tump / Mand / Hoshab', district: 'Turbat', tehsil: 'Kech / Turbat', province: 'Balochistan', lat: 26.0022, lng: 63.05, keywords: ['kech', 'mand'] },
  { id: 'loc_gwadar', label: 'Gwadar — Marine Drive / Pasni / Ormara / Jiwani', district: 'Gwadar', tehsil: 'Gwadar Coast', province: 'Balochistan', lat: 25.1264, lng: 62.3225, keywords: ['pasni', 'ormara', 'jiwani'] },
  { id: 'loc_dera_bugti', label: 'Dera Bugti / Sui / Kohlu', district: 'Dera Bugti', tehsil: 'Dera Bugti / Sui', province: 'Balochistan', lat: 29.0362, lng: 69.1585, keywords: ['sui'] },

  // Gilgit-Baltistan & AJK (12)
  { id: 'loc_gilgit', label: 'Gilgit — Hospital Rd / Jutial / Danyor', district: 'Gilgit', tehsil: 'Gilgit City', province: 'GB', lat: 35.9208, lng: 74.308, keywords: ['jutial', 'danyor'] },
  { id: 'loc_hunza', label: 'Hunza / Nagar — Karimabad / Aliabad / Sost', district: 'Hunza', tehsil: 'Karimabad / Aliabad', province: 'GB', lat: 36.3167, lng: 74.65, keywords: ['karimabad', 'nagar', 'passu'] },
  { id: 'loc_ghizer', label: 'Ghizer — Gahkuch / Punial / Yasin / Phander', district: 'Ghizer', tehsil: 'Gahkuch', province: 'GB', lat: 36.1769, lng: 73.7638, keywords: ['gahkuch'] },
  { id: 'loc_chilas', label: 'Diamer — Chilas / Karakoram Highway / Darel', district: 'Diamer', tehsil: 'Chilas', province: 'GB', lat: 35.4206, lng: 74.0967, keywords: ['chilas'] },
  { id: 'loc_astore', label: 'Astore — Eidgah / Gorikot / Rama', district: 'Astore', tehsil: 'Astore', province: 'GB', lat: 35.3667, lng: 74.85 },
  { id: 'loc_skardu', label: 'Skardu — Skardu City / Shigar / Kachura', district: 'Skardu', tehsil: 'Skardu / Baltistan', province: 'GB', lat: 35.2979, lng: 75.6337, keywords: ['shigar'] },
  { id: 'loc_khaplu', label: 'Ghanche — Khaplu / Masherbrum / Hushe', district: 'Ghanche', tehsil: 'Khaplu', province: 'GB', lat: 35.1611, lng: 76.3314, keywords: ['khaplu'] },
  { id: 'loc_mzd', label: 'Muzaffarabad — Ambore / Chattar / Hattian Bala', district: 'Muzaffarabad', tehsil: 'Muzaffarabad', province: 'AJK', lat: 34.3597, lng: 73.4714, keywords: ['hattian', 'chakothi'] },
  { id: 'loc_neelum', label: 'Neelum Valley — Athmuqam / Sharda / Kel', district: 'Neelum', tehsil: 'Athmuqam / Sharda', province: 'AJK', lat: 34.5886, lng: 73.9069, keywords: ['athmuqam', 'sharda', 'kel'] },
  { id: 'loc_bagh', label: 'Bagh — Bagh City / Dhirkot / Haveli Kahuta', district: 'Bagh', tehsil: 'Bagh AJK', province: 'AJK', lat: 33.9735, lng: 73.7918, keywords: ['dhirkot'] },
  { id: 'loc_rawalakot', label: 'Rawalakot (Poonch) / Hajira / Pallandri', district: 'Rawalakot', tehsil: 'Poonch / Sudhanoti', province: 'AJK', lat: 33.8584, lng: 73.7604, keywords: ['poonch', 'pallandri'] },
  { id: 'loc_kotli', label: 'Kotli — Kotli City / Sehnsa / Fatehpur Thakiala', district: 'Kotli', tehsil: 'Kotli AJK', province: 'AJK', lat: 33.5156, lng: 73.9019 },
  { id: 'loc_mirpur', label: 'Mirpur AJK — Sector F / Mangla / Bhimber', district: 'Mirpur', tehsil: 'Mirpur / Bhimber', province: 'AJK', lat: 33.1484, lng: 73.7518, keywords: ['bhimber', 'dadyal'] },

  // Remote & Regional Towns / Tehsils Across Pakistan
  { id: 'loc_shigar', label: 'Shigar — Shigar Valley / Askole', district: 'Skardu', tehsil: 'Shigar', province: 'GB', lat: 35.4258, lng: 75.7364, keywords: ['shigar', 'askole'] },
  { id: 'loc_gojal_sost', label: 'Gojal — Gulmit / Passu / Sost Border', district: 'Hunza', tehsil: 'Gojal', province: 'GB', lat: 36.6869, lng: 74.8235, keywords: ['gulmit', 'passu', 'sost'] },
  { id: 'loc_booni_chitral', label: 'Upper Chitral — Booni / Mastuj / Broghil', district: 'Chitral', tehsil: 'Mastuj / Booni', province: 'KP', lat: 36.2654, lng: 72.2571, keywords: ['booni', 'mastuj', 'kalash', 'bumburet'] },
  { id: 'loc_kalam_swat', label: 'Upper Swat — Kalam / Bahrain / Madyan / Matta', district: 'Swat', tehsil: 'Bahrain / Matta', province: 'KP', lat: 35.4892, lng: 72.5861, keywords: ['kalam', 'bahrain', 'madyan', 'matta'] },
  { id: 'loc_kumrat_dir', label: 'Upper Dir — Dir Town / Kumrat / Thal / Sheringal', district: 'Lower Dir', tehsil: 'Upper Dir / Kumrat', province: 'KP', lat: 35.2074, lng: 71.8768, keywords: ['kumrat', 'sheringal', 'upper dir'] },
  { id: 'loc_dasu_kohistan', label: 'Upper Kohistan — Dasu / Komila / Besham', district: 'Kohistan', tehsil: 'Dasu / Besham', province: 'KP', lat: 35.2917, lng: 73.2906, keywords: ['dasu', 'besham', 'patton'] },
  { id: 'loc_pasni_ormara', label: 'Gwadar Coast — Pasni / Ormara / Jiwani', district: 'Gwadar', tehsil: 'Pasni / Ormara', province: 'Balochistan', lat: 25.2631, lng: 63.4710, keywords: ['pasni', 'ormara', 'jiwani'] },
  { id: 'loc_mashkel_washuk', label: 'Washuk / Mashkel / Besima / Nag', district: 'Khuzdar', tehsil: 'Washuk / Besima', province: 'Balochistan', lat: 27.7219, lng: 64.7825, keywords: ['washuk', 'mashkel', 'besima'] },
  { id: 'loc_islamkot_thar', label: 'Tharparkar — Islamkot / Chachro / Nagarparkar', district: 'Tharparkar', tehsil: 'Islamkot / Nagarparkar', province: 'Sindh', lat: 24.7003, lng: 70.1786, keywords: ['islamkot', 'chachro', 'nagarparkar'] },
  { id: 'loc_yazman_cholistan', label: 'Bahawalpur — Yazman / Cholistan / Derawar', district: 'Bahawalpur', tehsil: 'Yazman', province: 'Punjab', lat: 29.1212, lng: 71.7458, keywords: ['yazman', 'cholistan', 'derawar'] },
  { id: 'loc_taunsa_dgk', label: 'Dera Ghazi Khan — Taunsa Sharif / Fort Munro', district: 'Dera Ghazi Khan', tehsil: 'Taunsa / Koh-e-Suleman', province: 'Punjab', lat: 30.7094, lng: 70.6508, keywords: ['taunsa', 'fort munro'] },
  { id: 'loc_kel_taobat', label: 'Neelum Upper — Kel / Arang Kel / Taobat', district: 'Neelum', tehsil: 'Sharda / Kel', province: 'AJK', lat: 34.8256, lng: 74.3458, keywords: ['kel', 'arang kel', 'taobat'] },
  { id: 'loc_fix_mastung', label: 'Mastung — Mastung City', district: 'Mastung', tehsil: 'Mastung City', province: 'Balochistan', lat: 29.7997, lng: 66.8455, keywords: ["mastung"] },
  { id: 'loc_fix_kharan', label: 'Kharan — Kharan City', district: 'Kharan', tehsil: 'Kharan City', province: 'Balochistan', lat: 28.5833, lng: 65.4167, keywords: ["kharan"] },
  { id: 'loc_fix_layyah', label: 'Layyah — Layyah City', district: 'Layyah', tehsil: 'Layyah City', province: 'Punjab', lat: 30.9613, lng: 70.939, keywords: ["layyah"] },
  { id: 'loc_fix_rajanpur', label: 'Rajanpur — Rajanpur City', district: 'Rajanpur', tehsil: 'Rajanpur City', province: 'Punjab', lat: 29.1041, lng: 70.3297, keywords: ["rajanpur"] },
  { id: 'loc_fix_jamshoro', label: 'Jamshoro — Jamshoro', district: 'Jamshoro', tehsil: 'Jamshoro', province: 'Sindh', lat: 25.4326, lng: 68.2683, keywords: ["jamshoro"] },
];

export function searchOfflineLocations(query: string, limit?: number): OfflineLocationEntry[] {
  const q = query.trim().toLowerCase();
  const matched = !q
    ? PAKISTAN_LOCATIONS
    : PAKISTAN_LOCATIONS.filter(
        (loc) =>
          loc.label.toLowerCase().includes(q) ||
          loc.district.toLowerCase().includes(q) ||
          loc.tehsil.toLowerCase().includes(q) ||
          loc.province.toLowerCase().includes(q) ||
          (loc.keywords ?? []).some((kw) => kw.includes(q))
      );
  return typeof limit === 'number' && limit > 0 ? matched.slice(0, limit) : matched;
}

/**
 * Clean outer silhouette outline of Pakistan [lat, lng] clockwise from Koh-i-Malik Siah
 * for accurate, unmistakable national border rendering with zero aspect distortion.
 */
export const PAKISTAN_OUTER_BORDER_COORDS: Array<[number, number]> = [
  [29.86, 60.88],
  [29.68, 62.05],
  [29.46, 63.45],
  [29.52, 64.85],
  [29.82, 66.15],
  [30.25, 66.32],
  [30.92, 66.45],
  [31.12, 67.62],
  [31.38, 68.35],
  [31.65, 69.18],
  [31.95, 69.88],
  [31.88, 69.52],
  [32.38, 69.28],
  [32.85, 69.62],
  [33.28, 69.92],
  [33.85, 69.85],
  [33.98, 70.48],
  [34.12, 71.09],
  [34.58, 71.18],
  [35.12, 71.48],
  [35.75, 71.35],
  [36.32, 71.68],
  [36.88, 72.92],
  [37.06, 74.45],
  [37.04, 75.02],
  [36.68, 75.78],
  [36.02, 76.52],
  [35.42, 77.22],
  [34.72, 76.25],
  [34.92, 74.88],
  [34.62, 74.76],
  [34.25, 74.28],
  [33.88, 74.08],
  [33.52, 74.18],
  [32.98, 74.08],
  [32.82, 74.35],
  [32.66, 74.75],
  [32.45, 75.34],
  [32.15, 75.02],
  [31.61, 74.59],
  [31.12, 74.56],
  [30.35, 73.92],
  [29.72, 73.52],
  [29.18, 73.12],
  [28.62, 72.55],
  [28.12, 71.78],
  [27.72, 70.85],
  [28.05, 69.85],
  [27.95, 69.82],
  [27.18, 69.95],
  [26.28, 70.18],
  [25.68, 70.35],
  [25.18, 70.72],
  [24.72, 71.02],
  [24.34, 70.82],
  [24.28, 69.75],
  [24.18, 68.62],
  [23.72, 68.15],
  [24.16, 67.45],
  [24.65, 67.22],
  [24.81, 67.02],
  [24.84, 66.66],
  [25.03, 66.88],
  [25.43, 66.58],
  [25.34, 65.58],
  [25.21, 64.63],
  [25.26, 63.47],
  [25.24, 62.38],
  [25.12, 62.32],
  [25.18, 62.08],
  [25.04, 61.74],
  [25.35, 61.62],
  [25.92, 61.82],
  [26.42, 62.15],
  [26.78, 62.72],
  [27.18, 63.26],
  [27.68, 63.18],
  [28.18, 62.65],
  [28.55, 62.12],
  [28.97, 61.58],
  [29.42, 61.12],
];

export const ARABIAN_SEA_COAST_BAND: Array<[number, number]> = [
  [25.04, 61.74],
  [25.12, 62.32],
  [25.26, 63.47],
  [25.21, 64.63],
  [25.34, 65.58],
  [25.43, 66.58],
  [24.84, 66.66],
  [24.81, 67.02],
  [24.16, 67.45],
  [23.72, 68.15],
];

export interface AddressStreetEntry {
  id: string;
  name: string;
  name_ur?: string;
  lat: number;
  lng: number;
}

export interface AddressTownEntry {
  id: string;
  name: string;
  name_ur?: string;
  lat: number;
  lng: number;
  streets: AddressStreetEntry[];
}

export interface CityAddressEntry {
  district: string;
  province: OfflineLocationEntry['province'];
  lat: number;
  lng: number;
  towns: AddressTownEntry[];
}

const CURATED_CITY_ADDRESSES: CityAddressEntry[] = [
  // ===================== BALOCHISTAN =====================
  {
    district: 'Quetta',
    province: 'Balochistan',
    lat: 30.183,
    lng: 66.9987,
    towns: [
      {
        id: 'qta_chiltan_sariab',
        name: 'Chiltan Town / Sariab & Hazara',
        name_ur: 'چلتن ٹاؤن / سریاب و ہزارہ ٹاؤن',
        lat: 30.145,
        lng: 66.982,
        streets: [
          { id: 'qta_sariab_rd', name: 'Sariab Road (Main Corridor)', name_ur: 'سریاب روڈ', lat: 30.142, lng: 66.991 },
          { id: 'qta_brewery_rd', name: 'Brewery Road / BMC Hospital Zone', name_ur: 'بریوری روڈ / بی ایم سی ہسپتال', lat: 30.172, lng: 66.968 },
          { id: 'qta_hazara_town', name: 'Hazara Town / Kirani Road', name_ur: 'ہزارہ ٹاؤن / کرانی روڈ', lat: 30.161, lng: 66.948 },
          { id: 'qta_spinny_rd', name: 'Spinny Road', name_ur: 'سپنی روڈ', lat: 30.179, lng: 66.984 },
          { id: 'qta_shahbaz_town', name: 'Shahbaz Town Phase 1–4', name_ur: 'شہباز ٹاؤن', lat: 30.155, lng: 67.018 },
          { id: 'qta_sabzal_rd', name: 'Sabzal Road / Akhtarabad', name_ur: 'سبزل روڈ / اخترآباد', lat: 30.169, lng: 66.961 },
        ],
      },
      {
        id: 'qta_zarghoon_cantt',
        name: 'Zarghoon Town / Civil Lines & Cantt',
        name_ur: 'زرغون ٹاؤن / سول لائنز و کینٹ',
        lat: 30.191,
        lng: 67.011,
        streets: [
          { id: 'qta_jinnah_rd', name: 'Jinnah Road / Civil Hospital Zone', name_ur: 'جناح روڈ / سول ہسپتال', lat: 30.189, lng: 67.001 },
          { id: 'qta_zarghoon_rd', name: 'Zarghoon Road', name_ur: 'زرغون روڈ', lat: 30.186, lng: 67.016 },
          { id: 'qta_model_town', name: 'Model Town / Chiltan Housing', name_ur: 'ماڈل ٹاؤن', lat: 30.194, lng: 67.024 },
          { id: 'qta_anscomb_rd', name: 'Anscomb Road / Prince Road', name_ur: 'انسکومب روڈ / پرنس روڈ', lat: 30.184, lng: 67.004 },
          { id: 'qta_cantt_cmh', name: 'Cantt / CMH Road', name_ur: 'کینٹ / سی ایم ایچ روڈ', lat: 30.205, lng: 67.029 },
          { id: 'qta_liaquat_bazaar', name: 'Liaquat Bazaar / Toghi Road', name_ur: 'لیاقت بازار / توغی روڈ', lat: 30.181, lng: 66.999 },
        ],
      },
      {
        id: 'qta_satellite_samungli',
        name: 'Satellite Town / Samungli & Airport',
        name_ur: 'سیٹلائٹ ٹاؤن / سمنگلی و ایئرپورٹ',
        lat: 30.214,
        lng: 66.976,
        streets: [
          { id: 'qta_sat_blocks', name: 'Satellite Town Block 1–5', name_ur: 'سیٹلائٹ ٹاؤن بلاک 1 تا 5', lat: 30.172, lng: 67.019 },
          { id: 'qta_samungli_rd', name: 'Samungli Road', name_ur: 'سمنگلی روڈ', lat: 30.208, lng: 66.972 },
          { id: 'qta_airport_rd', name: 'Airport Road / Sheikh Manda', name_ur: 'ایئرپورٹ روڈ / شیخ ماندہ', lat: 30.236, lng: 66.948 },
          { id: 'qta_nawan_killi', name: 'Nawan Killi / Hanna Urak Road', name_ur: 'نواں کلی / ہنہ اوڑک روڈ', lat: 30.228, lng: 67.044 },
          { id: 'qta_kuchlak_rd', name: 'Western Bypass / Kuchlak Road', name_ur: 'ویسٹرن بائی پاس / کچلاک روڈ', lat: 30.241, lng: 66.968 },
        ],
      },
      {
        id: 'qta_pashtoonabad_killi',
        name: 'Pashtoonabad / Eastern Bypass & Killi Ismail',
        name_ur: 'پشتون آباد / ایسٹرن بائی پاس',
        lat: 30.167,
        lng: 67.032,
        streets: [
          { id: 'qta_pashtoonabad_rd', name: 'Pashtoonabad Main Road', name_ur: 'پشتون آباد مین روڈ', lat: 30.165, lng: 67.034 },
          { id: 'qta_eastern_bypass', name: 'Eastern Bypass / Hazarganji Rd', name_ur: 'ایسٹرن بائی پاس / ہزار گنجی', lat: 30.132, lng: 66.968 },
          { id: 'qta_saryab_milli', name: 'Killi Ismail / Jinnah Town', name_ur: 'کلی اسماعیل / جناح ٹاؤن', lat: 30.202, lng: 66.992 },
        ],
      },
    ],
  },
  {
    district: 'Gwadar',
    province: 'Balochistan',
    lat: 25.1264,
    lng: 62.3225,
    towns: [
      {
        id: 'gwd_city',
        name: 'Gwadar City / New Town / Sanghar',
        name_ur: 'گوادر سٹی / نیو ٹاؤن / سنگھار',
        lat: 25.126,
        lng: 62.322,
        streets: [
          { id: 'gwd_marine', name: 'Marine Drive / East Bay Expressway', name_ur: 'میرین ڈرائیو', lat: 25.129, lng: 62.332 },
          { id: 'gwd_jinnah', name: 'Jinnah Avenue / Gwadar Port Rd', name_ur: 'جناح ایونیو گوادر', lat: 25.138, lng: 62.318 },
          { id: 'gwd_airport_rd', name: 'Airport Road / Syed Hashmi Ave', name_ur: 'ایئرپورٹ روڈ / سید ہاشمی ایونیو', lat: 25.154, lng: 62.328 },
        ],
      },
      {
        id: 'gwd_pasni_jiwani',
        name: 'Pasni / Ormara / Jiwani',
        name_ur: 'پسنی / اورماڑہ / جیوانی',
        lat: 25.263,
        lng: 63.471,
        streets: [
          { id: 'gwd_coastal', name: 'Makran Coastal Highway (Pasni / Ormara)', name_ur: 'مکران کوسٹل ہائی وے', lat: 25.242, lng: 63.465 },
          { id: 'gwd_jiwani_rd', name: 'Jiwani Coast / Ganz Bazaar Road', name_ur: 'جیوانی بازار روڈ', lat: 25.052, lng: 61.745 },
        ],
      },
    ],
  },
  {
    district: 'Turbat',
    province: 'Balochistan',
    lat: 26.0022,
    lng: 63.05,
    towns: [
      {
        id: 'tbt_kech',
        name: 'Turbat City / Kech / Absar',
        name_ur: 'تربت سٹی / کیچ / آبسر',
        lat: 26.002,
        lng: 63.05,
        streets: [
          { id: 'tbt_airport_rd', name: 'Main Airport Road / Teaching Hospital Zone', name_ur: 'ایئرپورٹ روڈ / ٹیچنگ ہسپتال', lat: 25.991, lng: 63.038 },
          { id: 'tbt_cinema_rd', name: 'Main Bazaar / Commissioner Road', name_ur: 'مین بازار / کمشنر روڈ', lat: 26.008, lng: 63.056 },
          { id: 'tbt_tump_hoshab', name: 'Tump / Hoshab M-8 Link Road', name_ur: 'تمپ / ہوشاب ایم-8 روڈ', lat: 26.098, lng: 62.615 },
        ],
      },
    ],
  },
  {
    district: 'Khuzdar',
    province: 'Balochistan',
    lat: 27.8119,
    lng: 66.6109,
    towns: [
      {
        id: 'kzd_city',
        name: 'Khuzdar City / Baghbana / Wadh',
        name_ur: 'خضدار سٹی / باغبانہ / وڈھ',
        lat: 27.811,
        lng: 66.61,
        streets: [
          { id: 'kzd_rcd', name: 'RCD Highway (N-25) / Teaching Hospital Rd', name_ur: 'آر سی ڈی ہائی وے / ہسپتال روڈ', lat: 27.812, lng: 66.612 },
          { id: 'kzd_rabia', name: 'Rabia Khuzdari Road / Bazaar', name_ur: 'رابعہ خضداری روڈ', lat: 27.805, lng: 66.618 },
          { id: 'kzd_wadh', name: 'Wadh / Nal / Zehri Road', name_ur: 'وڈھ / نال روڈ', lat: 27.345, lng: 66.365 },
        ],
      },
    ],
  },
  {
    district: 'Chaman',
    province: 'Balochistan',
    lat: 30.921,
    lng: 66.4597,
    towns: [
      {
        id: 'chm_city',
        name: 'Chaman City / Qilla Abdullah / Pishin',
        name_ur: 'چمن سٹی / قلعہ عبداللہ / پشین',
        lat: 30.921,
        lng: 66.459,
        streets: [
          { id: 'chm_mall_rd', name: 'Mall Road / DHQ Hospital Chaman', name_ur: 'مال روڈ / ڈی ایچ کیو چمن', lat: 30.921, lng: 66.46 },
          { id: 'chm_bogh', name: 'Boghra Road / Bab-e-Dosti N-25', name_ur: 'بوغرا روڈ / باب دوستی', lat: 30.928, lng: 66.442 },
          { id: 'chm_pishin', name: 'Pishin Bazaar / Bund Khushdil Khan Rd', name_ur: 'پشین بازار روڈ', lat: 30.581, lng: 67.001 },
        ],
      },
    ],
  },
  {
    district: 'Lasbela',
    province: 'Balochistan',
    lat: 25.0252,
    lng: 66.8904,
    towns: [
      {
        id: 'lsb_hub',
        name: 'Hub Chowki / Gadani / Windar / Uthal',
        name_ur: 'حب چوکی / گڈانی / اوتھل',
        lat: 25.025,
        lng: 66.89,
        streets: [
          { id: 'lsb_hub_n25', name: 'Hub Chowki / Jam Ghulam Qadir Hospital Rd', name_ur: 'حب چوکی ہسپتال روڈ', lat: 25.024, lng: 66.891 },
          { id: 'lsb_gadani', name: 'Gadani / Sakran Industrial Road', name_ur: 'گڈانی / سکران روڈ', lat: 25.118, lng: 66.729 },
          { id: 'lsb_uthal_bela', name: 'Uthal / Bela RCD Highway', name_ur: 'اوتھل / بیلہ روڈ', lat: 25.807, lng: 66.622 },
        ],
      },
    ],
  },
  {
    district: 'Sibi',
    province: 'Balochistan',
    lat: 29.543,
    lng: 67.8773,
    towns: [
      {
        id: 'sbi_city',
        name: 'Sibi City / Dera Murad Jamali / Dhadar',
        name_ur: 'سبی / ڈیرہ مراد جمالی / ڈھاڈر',
        lat: 29.543,
        lng: 67.877,
        streets: [
          { id: 'sbi_jinnah', name: 'Jinnah Road / Civil Hospital Sibi', name_ur: 'جناح روڈ سبی', lat: 29.544, lng: 67.876 },
          { id: 'sbi_dmj', name: 'N-65 Highway / Dera Murad Jamali', name_ur: 'ڈیرہ مراد جمالی روڈ', lat: 28.546, lng: 68.218 },
        ],
      },
    ],
  },
  {
    district: 'Zhob',
    province: 'Balochistan',
    lat: 31.3417,
    lng: 69.4486,
    towns: [
      {
        id: 'zhb_city',
        name: 'Zhob City / Qilla Saifullah / Muslim Bagh',
        name_ur: 'ژوب / قلعہ سیف اللہ / مسلم باغ',
        lat: 31.341,
        lng: 69.448,
        streets: [
          { id: 'zhb_n50', name: 'Tehsil Road / DHQ Zhob (N-50)', name_ur: 'تحصیل روڈ ژوب', lat: 31.342, lng: 69.449 },
          { id: 'zhb_qsaif', name: 'Qilla Saifullah / Muslim Bagh Hwy', name_ur: 'قلعہ سیف اللہ روڈ', lat: 30.701, lng: 68.359 },
        ],
      },
    ],
  },
  {
    district: 'Loralai',
    province: 'Balochistan',
    lat: 30.3705,
    lng: 68.5979,
    towns: [
      {
        id: 'lri_city',
        name: 'Loralai City / Duki / Barkhan',
        name_ur: 'لورالائی / دکی / بارکھان',
        lat: 30.37,
        lng: 68.597,
        streets: [
          { id: 'lri_zhob_rd', name: 'Zhob Road / CMH & Teaching Hospital', name_ur: 'ژوب روڈ لورالائی', lat: 30.372, lng: 68.599 },
          { id: 'lri_duki', name: 'Duki / Sinjavi / Kohlu Link Rd', name_ur: 'دکی / کوہلو روڈ', lat: 30.153, lng: 68.573 },
        ],
      },
    ],
  },

  // ===================== ISLAMABAD (ICT) =====================
  {
    district: 'Islamabad',
    province: 'ICT',
    lat: 33.7026,
    lng: 73.0531,
    towns: [
      {
        id: 'isb_g8_f8',
        name: 'G-8 / F-8 / Blue Area (PIMS)',
        name_ur: 'جی 8 / ایف 8 / بلیو ایریا',
        lat: 33.704,
        lng: 73.053,
        streets: [
          { id: 'isb_jinnah_ave', name: 'Jinnah Avenue / Blue Area', name_ur: 'جناح ایونیو / بلیو ایریا', lat: 33.713, lng: 73.058 },
          { id: 'isb_ibn_sina', name: 'Ibn-e-Sina Road (G-8/3 PIMS)', name_ur: 'ابن سینا روڈ (پمز ہسپتال)', lat: 33.701, lng: 73.054 },
          { id: 'isb_f8_markaz', name: 'F-8 Markaz / Kaghan Road', name_ur: 'ایف 8 مرکز / کاغان روڈ', lat: 33.711, lng: 73.041 },
          { id: 'isb_f6_g6', name: 'F-6 / G-6 Polyclinic Service Rd', name_ur: 'ایف 6 / جی 6 پولی کلینک', lat: 33.722, lng: 73.076 },
          { id: 'isb_f7_markaz', name: 'F-7 Jinnah Super / Margalla Rd', name_ur: 'ایف 7 جناح سپر / مارگلہ روڈ', lat: 33.721, lng: 73.056 },
        ],
      },
      {
        id: 'isb_h8_i8',
        name: 'H-8 / I-8 / I-9 / Faizabad',
        name_ur: 'ایچ 8 / آئی 8 / فیض آباد',
        lat: 33.675,
        lng: 73.066,
        streets: [
          { id: 'isb_pitras_bukhari', name: 'Pitras Bukhari Rd (H-8/4 Shifa)', name_ur: 'پطرس بخاری روڈ (شفا)', lat: 33.675, lng: 73.066 },
          { id: 'isb_i8_markaz', name: 'I-8 Markaz / Allama Iqbal Rd', name_ur: 'آئی 8 مرکز', lat: 33.669, lng: 73.076 },
          { id: 'isb_srinagar', name: 'Srinagar Highway / Zero Point', name_ur: 'سری نگر ہائی وے', lat: 33.694, lng: 73.065 },
          { id: 'isb_i10_markaz', name: 'I-10 Markaz / IJP Service Rd', name_ur: 'آئی 10 مرکز', lat: 33.65, lng: 73.038 },
        ],
      },
      {
        id: 'isb_g11_f10',
        name: 'F-10 / F-11 / G-10 / G-11 / E-11 / G-13',
        name_ur: 'ایف 10 / ایف 11 / جی 11 / ای 11',
        lat: 33.681,
        lng: 72.999,
        streets: [
          { id: 'isb_nazimuddin', name: 'Nazim-ud-Din Rd (F-10 / F-11)', name_ur: 'ناظم الدین روڈ', lat: 33.689, lng: 72.994 },
          { id: 'isb_ibn_sina_11', name: 'G-11 Markaz / Khayaban-e-Iqbal', name_ur: 'جی 11 مرکز', lat: 33.672, lng: 72.998 },
          { id: 'isb_margalla_e11', name: 'Margalla Rd / E-11 Main Double Rd', name_ur: 'مارگلہ روڈ / ای 11', lat: 33.698, lng: 72.976 },
          { id: 'isb_g13_tarnol', name: 'G-13 Markaz / Tarnol GT Road', name_ur: 'جی 13 مرکز / ترنول', lat: 33.65, lng: 72.96 },
        ],
      },
      {
        id: 'isb_dha_bahria',
        name: 'DHA / Bahria / PWD / Bhara Kahu',
        name_ur: 'ڈی ایچ اے / بحریہ / پی ڈبلیو ڈی',
        lat: 33.545,
        lng: 73.149,
        streets: [
          { id: 'isb_expy_pwd', name: 'Islamabad Expressway / PWD Rd', name_ur: 'اسلام آباد ایکسپریس وے', lat: 33.575, lng: 73.142 },
          { id: 'isb_dha2', name: 'GT Road / DHA Phase 2 Central Blvd', name_ur: 'ڈی ایچ اے فیز 2', lat: 33.532, lng: 73.156 },
          { id: 'isb_murree_bk', name: 'Murree Road / Bhara Kahu Bazaar', name_ur: 'مری روڈ / بھارہ کہو', lat: 33.744, lng: 73.175 },
          { id: 'isb_bani_gala', name: 'Park Road / Chak Shahzad / Bani Gala', name_ur: 'پارک روڈ / چک شہزاد', lat: 33.688, lng: 73.154 },
        ],
      },
    ],
  },

  // ===================== PUNJAB =====================
  {
    district: 'Rawalpindi',
    province: 'Punjab',
    lat: 33.6194,
    lng: 73.0585,
    towns: [
      {
        id: 'rwp_saddar_cantt',
        name: 'Saddar / Mall Road / Cantt / CMH',
        name_ur: 'صدر / مال روڈ / کینٹ / سی ایم ایچ',
        lat: 33.595,
        lng: 73.052,
        streets: [
          { id: 'rwp_mall_rd', name: 'The Mall / Saddar / CMH & MH Rd', name_ur: 'مال روڈ / صدر / سی ایم ایچ', lat: 33.595, lng: 73.052 },
          { id: 'rwp_kashmir_rd', name: 'Kashmir Road / Bank Road / Haider Rd', name_ur: 'کشمیر روڈ / بینک روڈ', lat: 33.598, lng: 73.056 },
          { id: 'rwp_lalkurti', name: 'Lalkurti / Tulsa Road / Dhamial', name_ur: 'لال کڑتی / تلسہ روڈ', lat: 33.579, lng: 73.046 },
        ],
      },
      {
        id: 'rwp_satellite_town',
        name: 'Satellite Town / Murree Rd / 6th Rd / Shamsabad',
        name_ur: 'سیٹلائٹ ٹاؤن / مری روڈ / سکسٹھ روڈ',
        lat: 33.641,
        lng: 73.074,
        streets: [
          { id: 'rwp_murree_rd', name: 'Murree Road / Holy Family / BBH', name_ur: 'مری روڈ / ہولی فیملی', lat: 33.635, lng: 73.068 },
          { id: 'rwp_sat_6th', name: '6th Road / Commercial Market / Blocks A–F', name_ur: 'سکسٹھ روڈ / کمرشل مارکیٹ', lat: 33.642, lng: 73.074 },
          { id: 'rwp_shamsabad', name: 'Shamsabad / Faizabad / Sadiqabad', name_ur: 'شمس آباد / فیض آباد / صادق آباد', lat: 33.654, lng: 73.078 },
        ],
      },
      {
        id: 'rwp_city_raja',
        name: 'Raja Bazaar / Dhoke Hassu / Pirwadhai / Asghar Mall',
        name_ur: 'راجہ بازار / ڈھوک حسو / پیرودہائی',
        lat: 33.614,
        lng: 73.049,
        streets: [
          { id: 'rwp_raja_bazaar', name: 'Raja Bazaar / Fawara Chowk / DHQ', name_ur: 'راجہ بازار / ڈی ایچ کیو', lat: 33.614, lng: 73.052 },
          { id: 'rwp_pirwadhai', name: 'Pirwadhai / Khyaban-e-Sir Syed / Dhoke Hassu', name_ur: 'پیرودہائی / ڈھوک حسو', lat: 33.634, lng: 73.028 },
          { id: 'rwp_committee', name: 'Committee Chowk / Liaquat Bagh / Waris Khan', name_ur: 'کمیٹی چوک / لیاقت باغ', lat: 33.613, lng: 73.064 },
        ],
      },
      {
        id: 'rwp_westridge_peshawar',
        name: 'Peshawar Road / Westridge / Chohr / Tench Bhatta',
        name_ur: 'پشاور روڈ / ویسٹرج / ٹینچ بھٹہ',
        lat: 33.606,
        lng: 73.012,
        streets: [
          { id: 'rwp_peshawar_rd', name: 'Peshawar Road / Chohr Chowk / Range Rd', name_ur: 'پشاور روڈ / چوہر چوک', lat: 33.606, lng: 73.005 },
          { id: 'rwp_westridge_123', name: 'Westridge 1, 2 & 3 / Allahabad', name_ur: 'ویسٹرج 1، 2 اور 3', lat: 33.615, lng: 73.018 },
          { id: 'rwp_tench_misrial', name: 'Tench Bhatta / Misrial Road / Chakra', name_ur: 'ٹینچ بھٹہ / مصریال روڈ', lat: 33.588, lng: 73.016 },
        ],
      },
      {
        id: 'rwp_chaklala_bahria',
        name: 'Chaklala Scheme 3 / Bahria Town / DHA / Adiala',
        name_ur: 'چکلالہ اسکیم 3 / بحریہ ٹاؤن / ڈی ایچ اے',
        lat: 33.571,
        lng: 73.112,
        streets: [
          { id: 'rwp_airport_rd', name: 'Airport Road / Chaklala Scheme 3 / Gulraiz', name_ur: 'ایئرپورٹ روڈ / چکلالہ', lat: 33.576, lng: 73.095 },
          { id: 'rwp_bahria_ph7', name: 'Bahria Town Phase 1–8 / DHA Phase 1', name_ur: 'بحریہ فیز 1 تا 8 / ڈی ایچ اے', lat: 33.516, lng: 73.118 },
          { id: 'rwp_adiala_rd', name: 'Adiala Road / Morgah / Kotha Kalan', name_ur: 'اڈیالہ روڈ / مورگاہ', lat: 33.558, lng: 73.068 },
        ],
      },
      {
        id: 'rwp_rural_tehsils',
        name: 'Rawat / Kahuta / Kallar Syedan / Taxila / Wah / Gujar Khan',
        name_ur: 'روات / کہوٹہ / کلرسیداں / ٹیکسلا / گوجرخان',
        lat: 33.489,
        lng: 73.218,
        streets: [
          { id: 'rwp_wah_mall', name: 'POF Hospital Rd / The Mall Wah Cantt / Taxila', name_ur: 'واہ کینٹ / ٹیکسلا', lat: 33.769, lng: 72.752 },
          { id: 'rwp_gujar_khan', name: 'GT Road / Gujar Khan / Mandra / Bewal', name_ur: 'گوجرخان / مندرہ', lat: 33.261, lng: 73.305 },
          { id: 'rwp_kahuta_rawat', name: 'Rawat / Kahuta / Kallar Syedan / Chakri', name_ur: 'روات / کہوٹہ / کلرسیداں', lat: 33.588, lng: 73.385 },
        ],
      },
    ],
  },
  {
    district: 'Lahore',
    province: 'Punjab',
    lat: 31.5297,
    lng: 74.3436,
    towns: [
      {
        id: 'lhr_gulberg_mall',
        name: 'Gulberg / Mall Road / Shadman',
        name_ur: 'گلبرگ / مال روڈ / شادمان',
        lat: 31.529,
        lng: 74.343,
        streets: [
          { id: 'lhr_main_blvd', name: 'Main Boulevard Gulberg (1–3)', name_ur: 'مین بلیوارڈ گلبرگ', lat: 31.515, lng: 74.347 },
          { id: 'lhr_jail_rd', name: 'Jail Road / Services & PIC Zone', name_ur: 'جیل روڈ / سروسز ہسپتال', lat: 31.542, lng: 74.342 },
          { id: 'lhr_mall_mayo', name: 'The Mall / Anarkali / Mayo Hospital Rd', name_ur: 'مال روڈ / میو ہسپتال', lat: 31.568, lng: 74.312 },
          { id: 'lhr_mm_alam', name: 'MM Alam Road / Liberty', name_ur: 'ایم ایم عالم روڈ', lat: 31.511, lng: 74.351 },
        ],
      },
      {
        id: 'lhr_johar_model',
        name: 'Johar Town / Model Town / Faisal Town / Iqbal Town',
        name_ur: 'جوہر ٹاؤن / ماڈل ٹاؤن / اقبال ٹاؤن',
        lat: 31.469,
        lng: 74.273,
        streets: [
          { id: 'lhr_canal_jt', name: 'Canal Bank Rd / Doctors & Jinnah Hospital', name_ur: 'کینال روڈ / جناح ہسپتال', lat: 31.484, lng: 74.294 },
          { id: 'lhr_shaukat_rd', name: 'Khayaban-e-Firdousi (Shaukat Khanum)', name_ur: 'خیابان فردوسی / شوکت خانم', lat: 31.464, lng: 74.267 },
          { id: 'lhr_ferozepur', name: 'Ferozepur Road / Model Town Link Rd', name_ur: 'فیروزپور روڈ', lat: 31.483, lng: 74.331 },
          { id: 'lhr_wahdat_iqbal', name: 'Wahdat Road / Allama Iqbal Town Blvd', name_ur: 'وحدت روڈ / علامہ اقبال ٹاؤن', lat: 31.509, lng: 74.289 },
        ],
      },
      {
        id: 'lhr_dha_cantt',
        name: 'DHA Phase 1–8 / Lahore Cantt',
        name_ur: 'ڈی ایچ اے / لاہور کینٹ',
        lat: 31.48,
        lng: 74.398,
        streets: [
          { id: 'lhr_dha_main', name: 'DHA Main Boulevard / Ghazi Rd', name_ur: 'ڈی ایچ اے مین بلیوارڈ', lat: 31.472, lng: 74.384 },
          { id: 'lhr_cavalry', name: 'Cavalry Ground / Tufail Rd Cantt', name_ur: 'کیولری گراؤنڈ / طفیل روڈ', lat: 31.503, lng: 74.371 },
          { id: 'lhr_bedian', name: 'Bedian Road / DHA Phase 6–8', name_ur: 'بیدیاں روڈ / فیز 6', lat: 31.465, lng: 74.432 },
          { id: 'lhr_bahria_rwd', name: 'Canal / Bahria Town / Raiwind Rd', name_ur: 'بحریہ ٹاؤن / رائیونڈ روڈ', lat: 31.369, lng: 74.181 },
        ],
      },
      {
        id: 'lhr_north_walton',
        name: 'Shahdara / Mughalpura / Township',
        name_ur: 'شاہدرہ / مغل پورہ / ٹاؤن شپ',
        lat: 31.592,
        lng: 74.324,
        streets: [
          { id: 'lhr_gt_shahdara', name: 'GT Road Shahdara / Ravi Road', name_ur: 'جی ٹی روڈ شاہدرہ', lat: 31.616, lng: 74.287 },
          { id: 'lhr_shalimar_link', name: 'Shalimar Link Rd / Mughalpura / Baghbanpura', name_ur: 'شالیمار لنک روڈ', lat: 31.576, lng: 74.365 },
          { id: 'lhr_peco_rd', name: 'Peco Road / College Rd Township', name_ur: 'پیکو روڈ / کالج روڈ', lat: 31.448, lng: 74.308 },
        ],
      },
      {
        id: 'lhr_wapda_valencia',
        name: 'Wapda Town / Valencia / Lake City / Raiwind',
        name_ur: 'واپڈا ٹاؤن / ویلنشیا / رائیونڈ',
        lat: 31.432,
        lng: 74.262,
        streets: [
          { id: 'lhr_wapda_main', name: 'Wapda Town Roundabout / PIA Rd', name_ur: 'واپڈا ٹاؤن / پی آئی اے روڈ', lat: 31.435, lng: 74.265 },
          { id: 'lhr_valencia_main', name: 'Valencia Main Blvd / Khayaban-e-Jinnah', name_ur: 'ویلنشیا مین بلیوارڈ', lat: 31.404, lng: 74.252 },
          { id: 'lhr_raiwind_town', name: 'Raiwind City / Lake City / Adda Plot', name_ur: 'رائیونڈ سٹی / لیک سٹی', lat: 31.249, lng: 74.219 },
        ],
      },
    ],
  },
  {
    district: 'Multan',
    province: 'Punjab',
    lat: 30.1575,
    lng: 71.5249,
    towns: [
      {
        id: 'mux_cantt_nishtar',
        name: 'Multan Cantt / Nishtar & Gulgasht',
        name_ur: 'ملتان کینٹ / نشتر و گلگشت',
        lat: 30.178,
        lng: 71.495,
        streets: [
          { id: 'mux_nishtar_rd', name: 'Nishtar Road / Abdali Road', name_ur: 'نشتر روڈ / ابدالی روڈ', lat: 30.194, lng: 71.445 },
          { id: 'mux_bosan_rd', name: 'Bosan Road / Gulgasht Colony', name_ur: 'بوسن روڈ / گلگشت', lat: 30.228, lng: 71.481 },
          { id: 'mux_shah_rukn', name: 'Shah Rukn-e-Alam / Vehari Rd', name_ur: 'شاہ رکن عالم / وہاڑی روڈ', lat: 30.168, lng: 71.519 },
          { id: 'mux_cantt_mall', name: 'Mall Road / CMH Multan Cantt', name_ur: 'مال روڈ / سی ایم ایچ ملتان', lat: 30.196, lng: 71.441 },
        ],
      },
    ],
  },
  {
    district: 'Faisalabad',
    province: 'Punjab',
    lat: 31.418,
    lng: 73.079,
    towns: [
      {
        id: 'fsd_civil_peoples',
        name: 'Civil Lines / Peoples Colony / Madina Town',
        name_ur: 'سول لائنز / پیپلز کالونی / مدینہ ٹاؤن',
        lat: 31.418,
        lng: 73.079,
        streets: [
          { id: 'fsd_jail_allied', name: 'Jail Road / Allied Hospital Zone', name_ur: 'جیل روڈ / الائیڈ ہسپتال', lat: 31.438, lng: 73.073 },
          { id: 'fsd_satiana', name: 'Satiana Road / Peoples Colony', name_ur: 'ستیانہ روڈ / پیپلز کالونی', lat: 31.404, lng: 73.095 },
          { id: 'fsd_canal', name: 'Canal Expressway / Susan Road', name_ur: 'کینال روڈ / سوساں روڈ', lat: 31.425, lng: 73.112 },
          { id: 'fsd_sargodha_rd', name: 'Sargodha Road / Clock Tower Ghanta Ghar', name_ur: 'سرگودھا روڈ / گھنٹہ گھر', lat: 31.418, lng: 73.079 },
        ],
      },
    ],
  },
  {
    district: 'Gujranwala',
    province: 'Punjab',
    lat: 32.1877,
    lng: 74.1945,
    towns: [
      {
        id: 'gjw_city',
        name: 'Civil Lines / Satellite Town / Model Town',
        name_ur: 'سول لائنز / سیٹلائٹ ٹاؤن',
        lat: 32.187,
        lng: 74.194,
        streets: [
          { id: 'gjw_gt_rd', name: 'GT Road / DHQ Teaching Hospital', name_ur: 'جی ٹی روڈ / ڈی ایچ کیو', lat: 32.172, lng: 74.188 },
          { id: 'gjw_siyalkot_rd', name: 'Sialkot Road / Satellite Town', name_ur: 'سیالکوٹ روڈ / سیٹلائٹ ٹاؤن', lat: 32.192, lng: 74.205 },
          { id: 'gjw_wazirabad', name: 'Wazirabad / Kamoke Bypass', name_ur: 'وزیرآباد / کامونکی', lat: 32.441, lng: 74.119 },
        ],
      },
    ],
  },
  {
    district: 'Sialkot',
    province: 'Punjab',
    lat: 32.4951,
    lng: 74.5313,
    towns: [
      {
        id: 'skt_cantt',
        name: 'Sialkot Cantt / Model Town / Daska',
        name_ur: 'سیالکوٹ کینٹ / ماڈل ٹاؤن / ڈسکہ',
        lat: 32.495,
        lng: 74.531,
        streets: [
          { id: 'skt_paris_rd', name: 'Paris Road / Allama Iqbal Memorial Hosp.', name_ur: 'پیرس روڈ / علامہ اقبال ہسپتال', lat: 32.492, lng: 74.534 },
          { id: 'skt_kashmir_rd', name: 'Kashmir Road / Cantt / CMH', name_ur: 'کشمیر روڈ / کینٹ', lat: 32.512, lng: 74.552 },
          { id: 'skt_daska_rd', name: 'Daska / Sambrial Airport Road', name_ur: 'ڈسکہ / سمبڑیال روڈ', lat: 32.33, lng: 74.35 },
        ],
      },
    ],
  },
  {
    district: 'Gujrat',
    province: 'Punjab',
    lat: 32.5731,
    lng: 74.075,
    towns: [
      {
        id: 'gjr_city',
        name: 'Gujrat City / Kharian / Lalamusa',
        name_ur: 'گجرات سٹی / کھاریاں / لالہ موسیٰ',
        lat: 32.573,
        lng: 74.075,
        streets: [
          { id: 'gjr_bhimber_rd', name: 'Bhimber Road / Aziz Bhatti Shaheed Hosp.', name_ur: 'بھمبر روڈ / عزیز بھٹی ہسپتال', lat: 32.581, lng: 74.084 },
          { id: 'gjr_gt_kharian', name: 'GT Road / Kharian Cantt / Lalamusa', name_ur: 'کھاریاں کینٹ / لالہ موسیٰ', lat: 32.811, lng: 73.864 },
        ],
      },
    ],
  },
  {
    district: 'Sargodha',
    province: 'Punjab',
    lat: 32.0837,
    lng: 72.6711,
    towns: [
      {
        id: 'sgd_city',
        name: 'Satellite Town / University Rd / Civil Lines',
        name_ur: 'سیٹلائٹ ٹاؤن / یونیورسٹی روڈ',
        lat: 32.083,
        lng: 72.671,
        streets: [
          { id: 'sgd_univ_rd', name: 'University Road / DHQ Teaching Hospital', name_ur: 'یونیورسٹی روڈ / ڈی ایچ کیو', lat: 32.078, lng: 72.681 },
          { id: 'sgd_kutchery', name: 'Kutchery Road / Khushab Rd', name_ur: 'کچہری روڈ / خوشاب روڈ', lat: 32.083, lng: 72.665 },
        ],
      },
    ],
  },
  {
    district: 'Bahawalpur',
    province: 'Punjab',
    lat: 29.3941,
    lng: 71.6789,
    towns: [
      {
        id: 'bwp_city',
        name: 'Model Town / Circular Rd / Baghdad-ul-Jadid',
        name_ur: 'ماڈل ٹاؤن / سرکلر روڈ / بہاولپور',
        lat: 29.394,
        lng: 71.678,
        streets: [
          { id: 'bwp_circular', name: 'Circular Road / BVH Victoria Hospital', name_ur: 'سرکلر روڈ / وکٹوریہ ہسپتال', lat: 29.398, lng: 71.676 },
          { id: 'bwp_univ_chowk', name: 'University Chowk / Yazman Road', name_ur: 'یونیورسٹی چوک / یزمان روڈ', lat: 29.378, lng: 71.712 },
        ],
      },
    ],
  },
  {
    district: 'Rahim Yar Khan',
    province: 'Punjab',
    lat: 28.4212,
    lng: 70.2989,
    towns: [
      {
        id: 'ryk_city',
        name: 'RYK City / Model Town / Sadiqabad / Khanpur',
        name_ur: 'رحیم یار خان / صادق آباد / خانپور',
        lat: 28.421,
        lng: 70.298,
        streets: [
          { id: 'ryk_szh_rd', name: 'Hospital Road (Sheikh Zayed Medical Complex)', name_ur: 'شیخ زید ہسپتال روڈ', lat: 28.414, lng: 70.313 },
          { id: 'ryk_shahi_rd', name: 'Shahi Road / Sadiqabad KLP', name_ur: 'شاہی روڈ / صادق آباد', lat: 28.308, lng: 70.131 },
        ],
      },
    ],
  },
  {
    district: 'Sahiwal',
    province: 'Punjab',
    lat: 30.6682,
    lng: 73.1114,
    towns: [
      {
        id: 'swl_city',
        name: 'Farid Town / High Street / Chichawatni',
        name_ur: 'فرید ٹاؤن / ہائی اسٹریٹ / چیچہ وطنی',
        lat: 30.668,
        lng: 73.111,
        streets: [
          { id: 'swl_high_st', name: 'High Street / DHQ Teaching Hospital Rd', name_ur: 'ہائی اسٹریٹ / ڈی ایچ کیو', lat: 30.662, lng: 73.106 },
          { id: 'swl_gt_rd', name: 'GT Road / Farid Town / Chichawatni', name_ur: 'جی ٹی روڈ / فرید ٹاؤن', lat: 30.674, lng: 73.124 },
        ],
      },
    ],
  },
  {
    district: 'Jhelum',
    province: 'Punjab',
    lat: 32.9425,
    lng: 73.7257,
    towns: [
      {
        id: 'jhm_city',
        name: 'Jhelum Cantt / Civil Lines / Dina',
        name_ur: 'جہلم کینٹ / سول لائنز / دینہ',
        lat: 32.942,
        lng: 73.725,
        streets: [
          { id: 'jhm_gt_rd', name: 'GT Road / DHQ & CMH Jhelum', name_ur: 'جی ٹی روڈ / سی ایم ایچ جہلم', lat: 32.931, lng: 73.721 },
          { id: 'jhm_dina_sohawa', name: 'Dina / Mangla / Sohawa GT Road', name_ur: 'دینہ / منگلا روڈ', lat: 33.028, lng: 73.602 },
        ],
      },
    ],
  },
  {
    district: 'Dera Ghazi Khan',
    province: 'Punjab',
    lat: 30.0489,
    lng: 70.6455,
    towns: [
      {
        id: 'dgk_city',
        name: 'D.G. Khan City / Taunsa / Sakhi Sarwar',
        name_ur: 'ڈیرہ غازی خان / تونسہ / سخی سرور',
        lat: 30.048,
        lng: 70.645,
        streets: [
          { id: 'dgk_jampur_rd', name: 'Jampur Road / Ghazi Teaching Hospital', name_ur: 'جام پور روڈ / غازی ہسپتال', lat: 30.041, lng: 70.638 },
          { id: 'dgk_indus_hwy', name: 'Indus Highway (N-55) / Taunsa Sharif', name_ur: 'انڈس ہائی وے / تونسہ', lat: 30.703, lng: 70.652 },
        ],
      },
    ],
  },

  // ===================== SINDH =====================
  {
    district: 'Karachi',
    province: 'Sindh',
    lat: 24.8615,
    lng: 67.0491,
    towns: [
      {
        id: 'khi_south_clifton',
        name: 'Saddar / Clifton / DHA South',
        name_ur: 'صدر / کلفٹن / ڈی ایچ اے',
        lat: 24.832,
        lng: 67.032,
        streets: [
          { id: 'khi_clifton_rd', name: 'Clifton Block 2–9 / Boat Basin', name_ur: 'کلفٹن بلاک 2 تا 9', lat: 24.813, lng: 67.029 },
          { id: 'khi_rafiqui', name: 'Rafiqui Shaheed Rd (JPMC / Civil)', name_ur: 'رفیقی شہید روڈ (جناح ہسپتال)', lat: 24.852, lng: 67.044 },
          { id: 'khi_khayaban_it', name: 'Khayaban-e-Ittehad / DHA Phase 6', name_ur: 'خیابان اتحاد / ڈی ایچ اے', lat: 24.802, lng: 67.068 },
          { id: 'khi_iichundrigar', name: 'I.I. Chundrigar Rd / Burns Rd / Civil', name_ur: 'آئی آئی چندریگر روڈ', lat: 24.851, lng: 67.01 },
        ],
      },
      {
        id: 'khi_east_gulshan',
        name: 'Gulshan-e-Iqbal / PECHS / Bahadurabad / Johar',
        name_ur: 'گلشن اقبال / پی ای سی ایچ ایس / جوہر',
        lat: 24.892,
        lng: 67.075,
        streets: [
          { id: 'khi_stadium_rd', name: 'Stadium Road (AKU / Liaquat National)', name_ur: 'اسٹیڈیم روڈ (آغا خان)', lat: 24.892, lng: 67.074 },
          { id: 'khi_sh_faisal', name: 'Shahrah-e-Faisal / Nursery / PECHS', name_ur: 'شاہراہ فیصل', lat: 24.864, lng: 67.068 },
          { id: 'khi_univ_rd', name: 'University Road / Gulistan-e-Johar', name_ur: 'یونیورسٹی روڈ / گلستان جوہر', lat: 24.914, lng: 67.114 },
          { id: 'khi_rashid_minhas', name: 'Rashid Minhas Road / Jauhar Mor', name_ur: 'راشد منہاس روڈ', lat: 24.918, lng: 67.101 },
        ],
      },
      {
        id: 'khi_central_nazim',
        name: 'Nazimabad / North Nazimabad / FB Area',
        name_ur: 'ناظم آباد / نارتھ ناظم آباد',
        lat: 24.922,
        lng: 67.034,
        streets: [
          { id: 'khi_sher_shah', name: 'Shahrah-e-Sher Shah Suri / Sakhi Hasan', name_ur: 'شاہراہ شیر شاہ سوری', lat: 24.936, lng: 67.039 },
          { id: 'khi_shahrah_pak', name: 'Shahrah-e-Pakistan / Karimabad / Ayesha Manzil', name_ur: 'شاہراہ پاکستان / کریم آباد', lat: 24.918, lng: 67.054 },
          { id: 'khi_paposh', name: 'Paposh Nagar / Abbasi Shaheed Rd', name_ur: 'عباسی شہید روڈ', lat: 24.918, lng: 67.022 },
        ],
      },
      {
        id: 'khi_korangi_west',
        name: 'Korangi / Malir / Orangi / Kemari',
        name_ur: 'کورنگی / ملیر / اورنگی',
        lat: 24.835,
        lng: 67.131,
        streets: [
          { id: 'khi_korangi_crossing', name: 'Korangi Crossing (Indus Hospital)', name_ur: 'کورنگی کراسنگ', lat: 24.826, lng: 67.131 },
          { id: 'khi_malir_halt', name: 'National Highway / Malir Cantt Rd', name_ur: 'ملیر کینٹ / نیشنل ہائی وے', lat: 24.892, lng: 67.205 },
          { id: 'khi_orangi_rd', name: 'Orangi Town / Banaras / SITE Ave', name_ur: 'اورنگی ٹاؤن / سائٹ ایریا', lat: 24.941, lng: 66.989 },
        ],
      },
      {
        id: 'khi_scheme33_bahria',
        name: 'Scheme 33 / Saadi Town / Gadap / Bahria Karachi',
        name_ur: 'اسکیم 33 / سعدی ٹاؤن / بحریہ کراچی',
        lat: 24.962,
        lng: 67.168,
        streets: [
          { id: 'khi_scheme33_rd', name: 'Abul Hasan Ispahani Rd / Scheme 33', name_ur: 'اسکیم 33 / ابوالحسن اصفہانی روڈ', lat: 24.948, lng: 67.132 },
          { id: 'khi_gadap_m9', name: 'M-9 Superhighway / Gadap / Kathore', name_ur: 'گڈاپ / سپر ہائی وے', lat: 25.025, lng: 67.335 },
        ],
      },
    ],
  },
  {
    district: 'Hyderabad',
    province: 'Sindh',
    lat: 25.3924,
    lng: 68.3688,
    towns: [
      {
        id: 'hyd_city_qasim',
        name: 'Qasimabad / Latifabad / Saddar / Jamshoro',
        name_ur: 'قاسم آباد / لطیف آباد / صدر / جامشورو',
        lat: 25.392,
        lng: 68.368,
        streets: [
          { id: 'hyd_auto_rd', name: 'Autobahn Road / Latifabad Unit 1–12', name_ur: 'آٹوبان روڈ / لطیف آباد', lat: 25.374, lng: 68.352 },
          { id: 'hyd_wadhu_wah', name: 'Wadhu Wah / Qasimabad Main Rd', name_ur: 'قاسم آباد مین روڈ', lat: 25.398, lng: 68.332 },
          { id: 'hyd_thandi_sarak', name: 'Thandi Sarak / Civil Hospital LUMHS', name_ur: 'ٹھنڈی سڑک / سول ہسپتال', lat: 25.388, lng: 68.366 },
          { id: 'hyd_jamshoro', name: 'Jamshoro Kotri / LUMHS Medical City', name_ur: 'جامشورو کوٹری روڈ', lat: 25.43, lng: 68.264 },
        ],
      },
    ],
  },
  {
    district: 'Sukkur',
    province: 'Sindh',
    lat: 27.7052,
    lng: 68.8574,
    towns: [
      {
        id: 'suk_city',
        name: 'Sukkur City / Barrage / Rohri',
        name_ur: 'سکھر سٹی / بیراج / روہڑی',
        lat: 27.705,
        lng: 68.857,
        streets: [
          { id: 'suk_minara_rd', name: 'Minara Road / Civil Hospital Sukkur', name_ur: 'مینارہ روڈ / سول ہسپتال', lat: 27.702, lng: 68.858 },
          { id: 'suk_barrage_rd', name: 'Barrage Road / Military Rd / NICVD', name_ur: 'بیراج روڈ / این آئی سی وی ڈی', lat: 27.694, lng: 68.842 },
          { id: 'suk_rohri', name: 'Rohri Station Road / National Hwy N-5', name_ur: 'روہڑی نیشنل ہائی وے', lat: 27.692, lng: 68.895 },
        ],
      },
    ],
  },
  {
    district: 'Larkana',
    province: 'Sindh',
    lat: 27.557,
    lng: 68.2028,
    towns: [
      {
        id: 'lrk_city',
        name: 'Larkana City / Chandka / Ratodero',
        name_ur: 'لاڑکانہ / چانڈکا / رتوڈیرو',
        lat: 27.557,
        lng: 68.202,
        streets: [
          { id: 'lrk_vip_rd', name: 'VIP Road / Chandka Teaching Hospital', name_ur: 'وی آئی پی روڈ / چانڈکا ہسپتال', lat: 27.559, lng: 68.212 },
          { id: 'lrk_jinnah_bagh', name: 'Station Road / Jinnah Bagh', name_ur: 'اسٹیشن روڈ / جناح باغ', lat: 27.554, lng: 68.202 },
        ],
      },
    ],
  },
  {
    district: 'Nawabshah',
    province: 'Sindh',
    lat: 26.2483,
    lng: 68.4096,
    towns: [
      {
        id: 'nws_city',
        name: 'Nawabshah (SBA) / Sakrand / Qazi Ahmed',
        name_ur: 'نوابشاہ / سکرنڈ / قاضی احمد',
        lat: 26.248,
        lng: 68.409,
        streets: [
          { id: 'nws_hospital_rd', name: 'Hospital Road (Peoples Medical Univ. Hospital)', name_ur: 'پی ایم یو ہسپتال روڈ', lat: 26.246, lng: 68.414 },
          { id: 'nws_kutchery', name: 'Kutchery Road / Sakrand Rd', name_ur: 'کچہری روڈ / سکرنڈ روڈ', lat: 26.241, lng: 68.396 },
        ],
      },
    ],
  },
  {
    district: 'Mirpurkhas',
    province: 'Sindh',
    lat: 25.5251,
    lng: 69.0159,
    towns: [
      {
        id: 'mpk_city',
        name: 'Mirpurkhas City / Satellite Town / Digri',
        name_ur: 'میرپورخاص / سیٹلائٹ ٹاؤن / ڈگری',
        lat: 25.525,
        lng: 69.015,
        streets: [
          { id: 'mpk_umarkot_rd', name: 'Umerkot Road / Civil Hospital Mirpurkhas', name_ur: 'عمرکوٹ روڈ / سول ہسپتال', lat: 25.526, lng: 69.018 },
          { id: 'mpk_ma_jinnah', name: 'M.A. Jinnah Road / Hyderabad Naka', name_ur: 'ایم اے جناح روڈ', lat: 25.522, lng: 69.004 },
        ],
      },
    ],
  },

  // ===================== KHYBER PAKHTUNKHWA =====================
  {
    district: 'Peshawar',
    province: 'KP',
    lat: 34.0067,
    lng: 71.5481,
    towns: [
      {
        id: 'psw_hayatabad',
        name: 'Hayatabad Phase 1–7',
        name_ur: 'حیات آباد فیز 1 تا 7',
        lat: 33.979,
        lng: 71.439,
        streets: [
          { id: 'psw_phase4_h', name: 'Phase 4–5 / HMC & RMI Medical Zone', name_ur: 'فیز 4 / حیات آباد میڈیکل کمپلیکس', lat: 33.982, lng: 71.441 },
          { id: 'psw_ring_hyb', name: 'Jamrud Road / Karkhano Market Rd', name_ur: 'جمرود روڈ / کارخانوں', lat: 33.994, lng: 71.432 },
          { id: 'psw_tatara', name: 'Tatara Road / Phase 1–3 Bagh-e-Naran', name_ur: 'تاتارہ روڈ / باغ ناران', lat: 33.975, lng: 71.454 },
        ],
      },
      {
        id: 'psw_univ_saddar',
        name: 'University Town / Saddar / City / Warsak',
        name_ur: 'یونیورسٹی ٹاؤن / صدر / ورسک',
        lat: 34.004,
        lng: 71.535,
        streets: [
          { id: 'psw_univ_rd', name: 'University Road / KTH Hospital', name_ur: 'یونیورسٹی روڈ / خیبر ٹیچنگ', lat: 33.999, lng: 71.486 },
          { id: 'psw_saddar_rd', name: 'Saddar Road / Khyber Bazaar / LRH', name_ur: 'صدر روڈ / لیڈی ریڈنگ', lat: 34.007, lng: 71.568 },
          { id: 'psw_ring_rd', name: 'Peshawar Ring Road / Warsak Rd', name_ur: 'رنگ روڈ / ورسک روڈ', lat: 34.036, lng: 71.545 },
          { id: 'psw_kohat_rd', name: 'Kohat Road / Badaber', name_ur: 'کوہاٹ روڈ / بڈھ بیر', lat: 33.952, lng: 71.568 },
        ],
      },
      {
        id: 'psw_gt_chamkani',
        name: 'GT Road / Chamkani / Gulbahar / Regi Model Town',
        name_ur: 'جی ٹی روڈ / چمکنی / گل بہار / ریگی ماڈل ٹاؤن',
        lat: 34.018,
        lng: 71.618,
        streets: [
          { id: 'psw_gulbahar', name: 'Gulbahar / Hashtnagri / Dalazak Rd', name_ur: 'گل بہار / دلزاک روڈ', lat: 34.015, lng: 71.588 },
          { id: 'psw_chamkani', name: 'GT Road / Chamkani / Motorway M-1', name_ur: 'چمکنی / موٹروے ایم 1', lat: 34.011, lng: 71.662 },
        ],
      },
    ],
  },
  {
    district: 'Abbottabad',
    province: 'KP',
    lat: 34.1688,
    lng: 73.2215,
    towns: [
      {
        id: 'atd_city',
        name: 'Mandian / Supply / Jinnahabad / Havelian',
        name_ur: 'منڈیاں / سپلائی / جناح آباد / حویلیاں',
        lat: 34.168,
        lng: 73.221,
        streets: [
          { id: 'atd_mansehra_rd', name: 'Mansehra Road (Ayub Teaching Hospital)', name_ur: 'مانسہرہ روڈ / ایوب ٹیچنگ', lat: 34.201, lng: 73.235 },
          { id: 'atd_fawara_rd', name: 'Pine View / Fawara Chowk / CMH Abbottabad', name_ur: 'پائن ویو / سی ایم ایچ ایبٹ آباد', lat: 34.156, lng: 73.218 },
          { id: 'atd_havelian', name: 'KKH / Havelian / Nathiagali Galiyat Rd', name_ur: 'حویلیاں / نتھیا گلی روڈ', lat: 34.053, lng: 73.154 },
        ],
      },
    ],
  },
  {
    district: 'Swat',
    province: 'KP',
    lat: 34.7717,
    lng: 72.3602,
    towns: [
      {
        id: 'swt_mingora',
        name: 'Mingora / Saidu Sharif / Matta / Kalam',
        name_ur: 'مینگورہ / سیدو شریف / مٹہ / کالام',
        lat: 34.771,
        lng: 72.36,
        streets: [
          { id: 'swt_saidu_rd', name: 'Saidu Sharif Road (Saidu Teaching Hosp.)', name_ur: 'سیدو شریف ہسپتال روڈ', lat: 34.749, lng: 72.357 },
          { id: 'swt_green_chowk', name: 'Nishat Chowk / Green Chowk / GT Road', name_ur: 'نشاط چوک / گرین چوک مینگورہ', lat: 34.776, lng: 72.362 },
          { id: 'swt_bahrain_kalam', name: 'Bahrain / Madain / Kalam Swat Road', name_ur: 'بحرین / کالام روڈ', lat: 35.207, lng: 72.546 },
        ],
      },
    ],
  },
  {
    district: 'Mardan',
    province: 'KP',
    lat: 34.1986,
    lng: 72.0404,
    towns: [
      {
        id: 'mrd_city',
        name: 'Sheikh Maltoon Town / Par Hoti / Takht Bhai',
        name_ur: 'شیخ ملتون ٹاؤن / پار ہوتی / تخت بھائی',
        lat: 34.198,
        lng: 72.04,
        streets: [
          { id: 'mrd_nowshera_rd', name: 'Nowshera Road (MMC Mardan Medical Complex)', name_ur: 'نوشہرہ روڈ / ایم ایم سی', lat: 34.185, lng: 72.036 },
          { id: 'mrd_charsadda_rd', name: 'Charsadda Rd / Bank Rd / Takht Bhai', name_ur: 'چارسدہ روڈ / تخت بھائی', lat: 34.282, lng: 71.937 },
        ],
      },
    ],
  },
  {
    district: 'Mansehra',
    province: 'KP',
    lat: 34.3313,
    lng: 73.198,
    towns: [
      {
        id: 'mns_city',
        name: 'Mansehra City / Balakot / Shinkiari / Naran',
        name_ur: 'مانسہرہ سٹی / بالاکوٹ / شنکیاری',
        lat: 34.331,
        lng: 73.198,
        streets: [
          { id: 'mns_kkh', name: 'Karakoram Hwy / King Abdullah Hospital', name_ur: 'شاہراہ قراقرم / کنگ عبداللہ ہسپتال', lat: 34.333, lng: 73.198 },
          { id: 'mns_balakot', name: 'Balakot / Kaghan / Naran Highway', name_ur: 'بالاکوٹ / کاغان روڈ', lat: 34.547, lng: 73.352 },
        ],
      },
    ],
  },
  {
    district: 'Kohat',
    province: 'KP',
    lat: 33.5869,
    lng: 71.4414,
    towns: [
      {
        id: 'kht_city',
        name: 'Kohat City / KDA / Hangu / Karak',
        name_ur: 'کوہاٹ سٹی / کے ڈی اے / ہنگو',
        lat: 33.586,
        lng: 71.441,
        streets: [
          { id: 'kht_bannu_rd', name: 'Bannu Road / KDA Liaison & KIMS Hospital', name_ur: 'بنوں روڈ / کے ڈی اے ہسپتال', lat: 33.562, lng: 71.454 },
          { id: 'kht_hangu_rd', name: 'Hangu Road / Kohat Tunnel N-55', name_ur: 'ہنگو روڈ / کوہاٹ ٹنل', lat: 33.532, lng: 71.058 },
        ],
      },
    ],
  },
  {
    district: 'Bannu',
    province: 'KP',
    lat: 32.9861,
    lng: 70.6042,
    towns: [
      {
        id: 'bnu_city',
        name: 'Bannu City / Township / Lakki Marwat',
        name_ur: 'بنوں سٹی / ٹاؤن شپ / لکی مروت',
        lat: 32.986,
        lng: 70.604,
        streets: [
          { id: 'bnu_khalifa', name: 'Railway Road / Khalifa Gul Nawaz Teaching Hosp.', name_ur: 'خلیفہ گل نواز ہسپتال روڈ', lat: 32.986, lng: 70.608 },
          { id: 'bnu_miranshah', name: 'Miranshah Road / Lakki Marwat Indus Hwy', name_ur: 'میرانشاہ روڈ / لکی مروت', lat: 32.607, lng: 70.911 },
        ],
      },
    ],
  },
  {
    district: 'Dera Ismail Khan',
    province: 'KP',
    lat: 31.8326,
    lng: 70.9024,
    towns: [
      {
        id: 'dik_city',
        name: 'D.I. Khan City / Circular Rd / Paharpur',
        name_ur: 'ڈیرہ اسماعیل خان / سرکلر روڈ / پہاڑ پور',
        lat: 31.832,
        lng: 70.902,
        streets: [
          { id: 'dik_mufti', name: 'Circular Road / Mufti Mehmood Teaching Hosp.', name_ur: 'سرکلر روڈ / مفتی محمود ہسپتال', lat: 31.832, lng: 70.906 },
          { id: 'dik_tank_rd', name: 'Tank Road / Gomal University Rd', name_ur: 'ٹانک روڈ / گومل یونیورسٹی', lat: 31.812, lng: 70.858 },
        ],
      },
    ],
  },

  // ===================== GILGIT-BALTISTAN =====================
  {
    district: 'Gilgit',
    province: 'GB',
    lat: 35.9208,
    lng: 74.308,
    towns: [
      {
        id: 'glt_city_jutial',
        name: 'Gilgit City / Jutial / Danyor',
        name_ur: 'گلگت سٹی / جوتیال / دنیور',
        lat: 35.921,
        lng: 74.308,
        streets: [
          { id: 'glt_shahrah', name: 'Shahrah-e-Quaid-e-Azam / PHQ Hospital Rd', name_ur: 'شاہراہ قائداعظم گلگت', lat: 35.921, lng: 74.302 },
          { id: 'glt_jutial', name: 'Jutial Cantt / KIU University Rd', name_ur: 'جوتیال کینٹ روڈ', lat: 35.908, lng: 74.336 },
          { id: 'glt_danyor', name: 'KKH / Danyor Sultanabad Rd', name_ur: 'دنیور روڈ', lat: 35.924, lng: 74.374 },
        ],
      },
    ],
  },
  {
    district: 'Skardu',
    province: 'GB',
    lat: 35.2979,
    lng: 75.6337,
    towns: [
      {
        id: 'skd_city',
        name: 'Skardu City / Yadgar / Shigar / Khaplu Rd',
        name_ur: 'سکردو سٹی / یادگار چوک / شگر',
        lat: 35.297,
        lng: 75.633,
        streets: [
          { id: 'skd_yadgar', name: 'Yadgar Chowk / Regional Hospital Skardu', name_ur: 'یادگار چوک / ریجنل ہسپتال سکردو', lat: 35.299, lng: 75.636 },
          { id: 'skd_airport', name: 'Airport Road / Hussainabad / Shigar Rd', name_ur: 'ایئرپورٹ روڈ / شگر روڈ', lat: 35.335, lng: 75.536 },
        ],
      },
    ],
  },
  {
    district: 'Hunza',
    province: 'GB',
    lat: 36.3167,
    lng: 74.65,
    towns: [
      {
        id: 'hnz_karimabad',
        name: 'Karimabad / Aliabad / Nagar / Sost',
        name_ur: 'کریم آباد / علی آباد / نگر',
        lat: 36.316,
        lng: 74.65,
        streets: [
          { id: 'hnz_kkh_aliabad', name: 'KKH Aliabad Bazaar / DHQ Hunza', name_ur: 'علی آباد بازار / ڈی ایچ کیو ہنزہ', lat: 36.307, lng: 74.619 },
          { id: 'hnz_karimabad_rd', name: 'Zero Point / Karimabad Baltit Road', name_ur: 'کریم آباد بلتت روڈ', lat: 36.322, lng: 74.669 },
        ],
      },
    ],
  },

  // ===================== AZAD KASHMIR (AJK) =====================
  {
    district: 'Muzaffarabad',
    province: 'AJK',
    lat: 34.3597,
    lng: 73.4714,
    towns: [
      {
        id: 'mzd_city',
        name: 'Muzaffarabad City / Chattar / Ambore / Hattian',
        name_ur: 'مظفرآباد / چھتر / امبور / ہٹیاں بالا',
        lat: 34.359,
        lng: 73.471,
        streets: [
          { id: 'mzd_upper_adda', name: 'Bank Road / CMH & Abbas Institute (AIMS)', name_ur: 'بینک روڈ / ایمز ہسپتال', lat: 34.355, lng: 73.473 },
          { id: 'mzd_neelum_rd', name: 'Neelum Valley Rd / Chehla Bandi', name_ur: 'نیلم روڈ / چہلہ بانڈی', lat: 34.374, lng: 73.469 },
          { id: 'mzd_chattar', name: 'Chattar Domel / Kohala Road', name_ur: 'چھتر دومیل / کوہالہ روڈ', lat: 34.324, lng: 73.476 },
        ],
      },
    ],
  },
  {
    district: 'Mirpur',
    province: 'AJK',
    lat: 33.1484,
    lng: 73.7518,
    towns: [
      {
        id: 'mrp_city',
        name: 'Mirpur Sector F / Allama Iqbal Rd / Mangla / Bhimber',
        name_ur: 'میرپور سیکٹر ایف / منگلا / بھمبر',
        lat: 33.148,
        lng: 73.751,
        streets: [
          { id: 'mrp_iqbal_rd', name: 'Allama Iqbal Road / DHQ Teaching Hosp.', name_ur: 'علامہ اقبال روڈ / ڈی ایچ کیو میرپور', lat: 33.149, lng: 73.754 },
          { id: 'mrp_sector_f', name: 'Sector F-1 to F-4 / Kotli Road', name_ur: 'سیکٹر ایف / کوٹلی روڈ', lat: 33.162, lng: 73.748 },
        ],
      },
    ],
  },
  {
    district: 'Rawalakot',
    province: 'AJK',
    lat: 33.8584,
    lng: 73.7604,
    towns: [
      {
        id: 'rwk_city',
        name: 'Rawalakot City / Poonch / Hajira / Pallandri',
        name_ur: 'راولاکوٹ / پونچھ / ہجیرہ / پلندری',
        lat: 33.858,
        lng: 73.76,
        streets: [
          { id: 'rwk_cmh_rd', name: 'Kutchery Road / CMH Sheikh Khalifa Hospital', name_ur: 'کچہری روڈ / سی ایم ایچ راولاکوٹ', lat: 33.857, lng: 73.761 },
          { id: 'rwk_banjosa', name: 'Banjosa / Bagh / Hajira Road', name_ur: 'بنجوسہ / ہجیرہ روڈ', lat: 33.81, lng: 73.816 },
        ],
      },
    ],
  },
  {
    district: 'Kotli',
    province: 'AJK',
    lat: 33.5156,
    lng: 73.9019,
    towns: [
      {
        id: 'ktl_city',
        name: 'Kotli City / Sehnsa / Fatehpur Thakiala',
        name_ur: 'کوٹلی سٹی / سہنسہ / نکیال',
        lat: 33.515,
        lng: 73.901,
        streets: [
          { id: 'ktl_dhq_rd', name: 'Pindi Road / DHQ Hospital Kotli', name_ur: 'پنڈی روڈ / ڈی ایچ کیو کوٹلی', lat: 33.512, lng: 73.902 },
          { id: 'ktl_mirpur_rd', name: 'Mirpur Road / Gulpur / Khuiratta', name_ur: 'میرپور روڈ / گلپور', lat: 33.462, lng: 73.848 },
        ],
      },
    ],
  },
];

let cachedHierarchy: CityAddressEntry[] | null = null;

/**
 * Complete cascading offline Pakistan address tree (City -> Town / Area -> Street / Road)
 * merging detailed urban street directories with all 100+ district & tehsil entries across Pakistan.
 */
export function getCityAddressHierarchy(): CityAddressEntry[] {
  if (cachedHierarchy) return cachedHierarchy;

  const mapByDistrict = new Map<string, CityAddressEntry>();

  for (const curated of CURATED_CITY_ADDRESSES) {
    mapByDistrict.set(curated.district.toLowerCase(), {
      ...curated,
      towns: curated.towns.map((t) => ({ ...t, streets: [...t.streets] })),
    });
  }

  for (const loc of PAKISTAN_LOCATIONS) {
    const key = loc.district.toLowerCase();
    let city = mapByDistrict.get(key);
    if (!city) {
      city = {
        district: loc.district,
        province: loc.province,
        lat: loc.lat,
        lng: loc.lng,
        towns: [],
      };
      mapByDistrict.set(key, city);
    }

    const townAlreadyExists = city.towns.some(
      (t) =>
        t.name.toLowerCase().includes(loc.tehsil.toLowerCase()) ||
        Math.hypot(t.lat - loc.lat, t.lng - loc.lng) < 0.02
    );

    if (!townAlreadyExists) {
      city.towns.push({
        id: `${loc.id}_town`,
        name: loc.tehsil,
        lat: loc.lat,
        lng: loc.lng,
        streets: [
          {
            id: `${loc.id}_main`,
            name: `${loc.tehsil} — Main Bazaar / Civil Hospital Road`,
            lat: loc.lat,
            lng: loc.lng,
          },
          {
            id: `${loc.id}_bypass`,
            name: `${loc.district} — Bypass / Highway Link Road`,
            lat: Number((loc.lat + 0.012).toFixed(4)),
            lng: Number((loc.lng + 0.014).toFixed(4)),
          },
          {
            id: `${loc.id}_residential`,
            name: `${loc.tehsil} — Model Colony / Station Road`,
            lat: Number((loc.lat - 0.01).toFixed(4)),
            lng: Number((loc.lng - 0.01).toFixed(4)),
          },
        ],
      });
    }
  }

  cachedHierarchy = Array.from(mapByDistrict.values()).sort((a, b) =>
    a.district.localeCompare(b.district)
  );
  return cachedHierarchy;
}

export interface FullAddressSearchHit {
  id: string;
  label: string;
  district: string;
  province: OfflineLocationEntry['province'];
  townId?: string;
  townName?: string;
  streetId?: string;
  streetName?: string;
  lat: number;
  lng: number;
}

/**
 * Unified offline search across ALL Pakistani cities, towns/tehsils, and street names.
 */
export function searchAddressEntries(query: string, limit = 18): FullAddressSearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];

  const hits: FullAddressSearchHit[] = [];
  const seen = new Set<string>();
  const hierarchy = getCityAddressHierarchy();

  // 1. Exact/substring matches on streets & towns first
  for (const city of hierarchy) {
    for (const town of city.towns) {
      for (const st of town.streets) {
        if (
          st.name.toLowerCase().includes(q) ||
          (st.name_ur && st.name_ur.includes(q))
        ) {
          const key = `st:${city.district}:${st.id}`;
          if (!seen.has(key)) {
            seen.add(key);
            hits.push({
              id: key,
              label: `${st.name} · ${town.name}, ${city.district}`,
              district: city.district,
              province: city.province,
              townId: town.id,
              townName: town.name,
              streetId: st.id,
              streetName: st.name,
              lat: st.lat,
              lng: st.lng,
            });
          }
        }
      }
      if (
        town.name.toLowerCase().includes(q) ||
        (town.name_ur && town.name_ur.includes(q))
      ) {
        const key = `tw:${city.district}:${town.id}`;
        if (!seen.has(key)) {
          seen.add(key);
          hits.push({
            id: key,
            label: `${town.name}, ${city.district}`,
            district: city.district,
            province: city.province,
            townId: town.id,
            townName: town.name,
            streetId: town.streets[0]?.id,
            streetName: town.streets[0]?.name,
            lat: town.lat,
            lng: town.lng,
          });
        }
      }
    }
  }

  // 2. Include all matching district/tehsil location entries
  for (const loc of searchOfflineLocations(q, limit)) {
    const city = hierarchy.find((c) => c.district.toLowerCase() === loc.district.toLowerCase());
    const town = city?.towns.find((t) =>
      t.name.toLowerCase().includes(loc.tehsil.toLowerCase())
    ) ?? city?.towns[0];
    const key = `loc:${loc.id}`;
    if (!seen.has(key)) {
      seen.add(key);
      hits.push({
        id: key,
        label: loc.label,
        district: loc.district,
        province: loc.province,
        townId: town?.id,
        townName: town?.name ?? loc.tehsil,
        streetId: town?.streets[0]?.id,
        streetName: town?.streets[0]?.name,
        lat: loc.lat,
        lng: loc.lng,
      });
    }
  }

  return hits.slice(0, limit);
}


