

const CITY_PROVINCE: Record<string, string> = {
  surabaya: 'jawa timur',
  malang: 'jawa timur',
  sidoarjo: 'jawa timur',
  gresik: 'jawa timur',
  jakarta: 'dki jakarta',
  'jakarta selatan': 'dki jakarta',
  'jakarta pusat': 'dki jakarta',
  'jakarta barat': 'dki jakarta',
  'jakarta timur': 'dki jakarta',
  'jakarta utara': 'dki jakarta',
  bandung: 'jawa barat',
  bekasi: 'jawa barat',
  depok: 'jawa barat',
  bogor: 'jawa barat',
  semarang: 'jawa tengah',
  solo: 'jawa tengah',
  surakarta: 'jawa tengah',
  yogyakarta: 'di yogyakarta',
  jogja: 'di yogyakarta',
  medan: 'sumatera utara',
  palembang: 'sumatera selatan',
  makassar: 'sulawesi selatan',
  denpasar: 'bali',
  balikpapan: 'kalimantan timur',
  banjarmasin: 'kalimantan selatan',
  manado: 'sulawesi utara',
  padang: 'sumatera barat',
  pekanbaru: 'riau',
  lampung: 'lampung',
  bandar: 'lampung',
  pontianak: 'kalimantan barat',
  samarinda: 'kalimantan timur',
  mataram: 'nusa tenggara barat',
};

export interface ShippingEstimate {
  minDays: number;
  maxDays: number;
}

function normalizePlace(value: string): string {
  return value
    .toLowerCase()
    .replace(/[.,]/g, ' ')
    .replace(/\b(kota|kabupaten|kab|provinsi|prov)\b/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function provinceOf(city: string): string {
  if (CITY_PROVINCE[city]) return CITY_PROVINCE[city];
  const entry = Object.entries(CITY_PROVINCE).find(([key]) => city.includes(key));
  return entry?.[1] ?? '';
}

export function estimateShippingDays(input: {
  sellerCity: string | null | undefined;
  sellerProvince: string | null | undefined;
  destinationCity: string;
}): ShippingEstimate {
  const sellerCity = normalizePlace(input.sellerCity ?? '');
  const destination = normalizePlace(input.destinationCity);
  if (!sellerCity || !destination) {
    return { minDays: 4, maxDays: 7 };
  }
  if (destination === sellerCity || destination.includes(sellerCity) || sellerCity.includes(destination)) {
    return { minDays: 1, maxDays: 2 };
  }
  const sellerProvince = normalizePlace(input.sellerProvince || provinceOf(sellerCity));
  const destinationProvince = provinceOf(destination) || (sellerProvince && destination.includes(sellerProvince) ? sellerProvince : '');
  if (sellerProvince && destinationProvince && sellerProvince === destinationProvince) {
    return { minDays: 2, maxDays: 4 };
  }
  return { minDays: 4, maxDays: 7 };
}
