export const DEVICE_CATEGORY_SLUGS = new Set([
  'phones',
  'laptops-computers',
  'tablets',
  'desktops-all-in-ones',
  'gaming-pcs-laptops',
  'smartwatches',
  'feature-phones',
]);

export type DeviceKind = 'phone' | 'laptop' | 'tablet' | 'desktop' | 'smartwatch' | 'generic';

export function detectDeviceKind(input: {
  slug?: string | null;
  category?: string | null;
  subcategory?: string | null;
  title?: string | null;
}): DeviceKind {
  const slug = (input.slug || '').trim().toLowerCase();
  if (slug === 'phones' || slug === 'feature-phones') return 'phone';
  if (slug === 'laptops-computers' || slug === 'gaming-pcs-laptops') return 'laptop';
  if (slug === 'tablets') return 'tablet';
  if (slug === 'desktops-all-in-ones') return 'desktop';
  if (slug === 'smartwatches') return 'smartwatch';

  const text = `${input.subcategory || ''} ${input.category || ''} ${input.title || ''}`
    .trim()
    .toLowerCase();

  if (/\b(phone|smartphone|iphone|galaxy\s*[aszm]|tecno|infinix|redmi|pixel|itel)\b/.test(text)) {
    return 'phone';
  }
  if (
    /\b(laptop|macbook|notebook|thinkpad|elitebook|probook|chromebook|ultrabook|ideapad|vivobook|zenbook|pavilion|inspiron|latitude|xps)\b/.test(
      text,
    )
  ) {
    return 'laptop';
  }
  if (/\b(tablet|ipad|galaxy\s*tab|surface\s*pro)\b/.test(text)) {
    return 'tablet';
  }
  if (/\b(desktop|imac|mac\s*mini|all-in-one|gaming\s*pc|workstation)\b/.test(text)) {
    return 'desktop';
  }
  if (/\b(smartwatch|smart\s*watch|apple\s*watch|galaxy\s*watch)\b/.test(text)) {
    return 'smartwatch';
  }

  return 'generic';
}

export function isDeviceCategorySlug(slug?: string | null): boolean {
  return Boolean(slug && DEVICE_CATEGORY_SLUGS.has(slug.trim().toLowerCase()));
}

export interface SpecPresetOption {
  label: string;
  value: string;
}

export function getDeviceFieldPresets(key: string, kind: DeviceKind): SpecPresetOption[] {
  switch (key) {
    case 'ram_gb':
      if (kind === 'phone' || kind === 'tablet') {
        return [
          { label: '4 GB', value: '4' },
          { label: '6 GB', value: '6' },
          { label: '8 GB', value: '8' },
          { label: '12 GB', value: '12' },
          { label: '16 GB', value: '16' },
        ];
      }
      return [
        { label: '8 GB', value: '8' },
        { label: '16 GB', value: '16' },
        { label: '24 GB', value: '24' },
        { label: '32 GB', value: '32' },
        { label: '64 GB', value: '64' },
      ];

    case 'storage_gb':
      if (kind === 'phone' || kind === 'tablet') {
        return [
          { label: '64 GB', value: '64' },
          { label: '128 GB', value: '128' },
          { label: '256 GB', value: '256' },
          { label: '512 GB', value: '512' },
          { label: '1 TB', value: '1024' },
        ];
      }
      return [
        { label: '256 GB', value: '256' },
        { label: '512 GB', value: '512' },
        { label: '1 TB', value: '1024' },
        { label: '2 TB', value: '2048' },
      ];

    case 'screen_size':
      if (kind === 'phone') {
        return [
          { label: '6.1"', value: '6.1' },
          { label: '6.3"', value: '6.3' },
          { label: '6.5"', value: '6.5' },
          { label: '6.7"', value: '6.7' },
          { label: '6.8"', value: '6.8' },
          { label: '6.9"', value: '6.9' },
        ];
      }
      if (kind === 'tablet') {
        return [
          { label: '8.3"', value: '8.3' },
          { label: '10.9"', value: '10.9' },
          { label: '11"', value: '11' },
          { label: '12.9"', value: '12.9' },
          { label: '13"', value: '13' },
        ];
      }
      if (kind === 'laptop' || kind === 'desktop') {
        return [
          { label: '13.3"', value: '13.3' },
          { label: '14"', value: '14' },
          { label: '15.6"', value: '15.6' },
          { label: '16"', value: '16' },
          { label: '17.3"', value: '17.3' },
        ];
      }
      return [];

    case 'os':
      if (kind === 'phone') {
        return [
          { label: 'iOS', value: 'iOS' },
          { label: 'Android', value: 'Android' },
          { label: 'HarmonyOS', value: 'HarmonyOS' },
        ];
      }
      if (kind === 'tablet') {
        return [
          { label: 'iPadOS', value: 'iPadOS' },
          { label: 'Android', value: 'Android' },
          { label: 'Windows 11', value: 'Windows 11' },
        ];
      }
      if (kind === 'smartwatch') {
        return [
          { label: 'watchOS', value: 'watchOS' },
          { label: 'Wear OS', value: 'Wear OS' },
          { label: 'HarmonyOS', value: 'HarmonyOS' },
        ];
      }
      return [
        { label: 'Windows 11', value: 'Windows 11' },
        { label: 'Windows 10', value: 'Windows 10' },
        { label: 'macOS', value: 'macOS' },
        { label: 'ChromeOS', value: 'ChromeOS' },
        { label: 'Linux', value: 'Linux' },
      ];

    case 'battery_health_pct':
      return [
        { label: '100%', value: '100' },
        { label: '95%', value: '95' },
        { label: '90%', value: '90' },
        { label: '85%', value: '85' },
        { label: '80%', value: '80' },
      ];

    case 'battery_mah':
      if (kind === 'phone') {
        return [
          { label: '4000 mAh', value: '4000' },
          { label: '4500 mAh', value: '4500' },
          { label: '5000 mAh', value: '5000' },
          { label: '6000 mAh', value: '6000' },
        ];
      }
      return [];

    default:
      return [];
  }
}

export function getDeviceFieldPlaceholder(key: string, kind: DeviceKind): string | undefined {
  switch (key) {
    case 'model':
      if (kind === 'phone') return 'e.g. iPhone 15 Pro Max, Galaxy S24 Ultra';
      if (kind === 'laptop') return 'e.g. MacBook Pro 14 M3, ThinkPad X1 Carbon';
      if (kind === 'tablet') return 'e.g. iPad Air M2, Galaxy Tab S9';
      return 'e.g. Model number or name';
    case 'processor':
      if (kind === 'phone') return 'e.g. Apple A17 Pro, Snapdragon 8 Gen 3';
      if (kind === 'tablet') return 'e.g. Apple M2, Snapdragon 8 Gen 2';
      return 'e.g. Apple M3 Pro, Intel Core i7 13th Gen';
    case 'gpu':
      return 'e.g. NVIDIA RTX 4060 8GB, Apple 14-Core GPU';
    case 'main_camera':
      return 'e.g. 48MP + 12MP + 12MP Triple';
    case 'front_camera':
      return 'e.g. 12MP TrueDepth';
    case 'charging':
      return 'e.g. USB-C · 45W Fast Charge, MagSafe';
    case 'ports':
      return 'e.g. 2× Thunderbolt 4, HDMI, USB-A, SD Card';
    case 'os':
      if (kind === 'phone') return 'e.g. iOS 18, Android 15';
      if (kind === 'tablet') return 'e.g. iPadOS 18, Android 14';
      return 'e.g. Windows 11 Pro, macOS Sequoia';
    case 'ram_gb':
      return kind === 'phone' ? 'e.g. 8' : 'e.g. 16';
    case 'storage_gb':
      return kind === 'phone' ? 'e.g. 256' : 'e.g. 512';
    case 'screen_size':
      return kind === 'phone' ? 'e.g. 6.7' : 'e.g. 14';
    case 'battery_mah':
      return 'e.g. 5000';
    case 'battery_health_pct':
      return 'e.g. 94';
    case 'battery_life':
      return 'e.g. 14';
    case 'weight_kg':
      return 'e.g. 1.55';
    default:
      return undefined;
  }
}

export type DeviceSpecGroupId =
  | 'performance'
  | 'display_camera'
  | 'battery_connectivity'
  | 'build_features';

export const DEVICE_SPEC_GROUPS: Array<{
  id: DeviceSpecGroupId;
  title: string;
  keys: string[];
}> = [
  {
    id: 'performance',
    title: 'Performance & Storage',
    keys: ['model', 'processor', 'ram_gb', 'ram_type', 'storage_gb', 'storage_type', 'gpu', 'os'],
  },
  {
    id: 'display_camera',
    title: 'Display & Camera',
    keys: [
      'screen_size',
      'display_type',
      'resolution',
      'refresh_rate',
      'touchscreen',
      'main_camera',
      'front_camera',
      'webcam',
    ],
  },
  {
    id: 'battery_connectivity',
    title: 'Battery & Connectivity',
    keys: [
      'battery_mah',
      'battery_health_pct',
      'battery_life',
      'charging',
      'sim_type',
      'network',
      'network_status',
      'connectivity',
      'ports',
    ],
  },
  {
    id: 'build_features',
    title: 'Build & Features',
    keys: [
      'biometrics',
      'water_resistance',
      'water_resistant',
      'keyboard_backlit',
      'fingerprint_reader',
      'stylus_support',
      'keyboard_support',
      'case_size_mm',
      'compatibility',
      'weight_kg',
      'colour',
      'color',
      'warranty',
    ],
  },
];

const ALL_DEVICE_SPEC_KEYS = new Set(DEVICE_SPEC_GROUPS.flatMap((g) => g.keys));

export function isDeviceSpecKey(key: string): boolean {
  return ALL_DEVICE_SPEC_KEYS.has(key);
}

const SPEC_LABEL_MAP: Record<string, string> = {
  model: 'Model',
  processor: 'Processor',
  ram_gb: 'RAM',
  ram_type: 'RAM Type',
  storage_gb: 'Storage',
  storage_type: 'Storage Type',
  gpu: 'Graphics (GPU)',
  os: 'Operating System',
  screen_size: 'Screen Size',
  display_type: 'Display',
  resolution: 'Resolution',
  refresh_rate: 'Refresh Rate',
  touchscreen: 'Touchscreen',
  main_camera: 'Rear Camera',
  front_camera: 'Front Camera',
  webcam: 'Webcam',
  battery_mah: 'Battery Capacity',
  battery_health_pct: 'Battery Health',
  battery_life: 'Battery Life',
  charging: 'Charging',
  sim_type: 'SIM Type',
  network: 'Network',
  network_status: 'SIM Lock Status',
  connectivity: 'Connectivity',
  ports: 'Ports & Connectivity',
  biometrics: 'Security / Biometrics',
  water_resistance: 'Water Resistance',
  water_resistant: 'Water Resistant',
  keyboard_backlit: 'Backlit Keyboard',
  fingerprint_reader: 'Fingerprint Reader',
  stylus_support: 'Stylus Support',
  keyboard_support: 'Keyboard Support',
  case_size_mm: 'Case Size',
  compatibility: 'Compatibility',
  weight_kg: 'Weight',
  sku: 'SKU',
  subcategory: 'Subcategory',
  warranty: 'Warranty',
  colour: 'Colour',
  color: 'Colour',
};

export function formatSpecLabel(key: string): string {
  const mapped = SPEC_LABEL_MAP[key];
  if (mapped) return mapped;
  return key
    .replace(/_/g, ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase())
    .replace(/\bGb\b/g, 'GB')
    .replace(/\bMah\b/g, 'mAh')
    .replace(/\bOs\b/g, 'OS')
    .replace(/\bGpu\b/g, 'GPU')
    .replace(/\bCpu\b/g, 'CPU')
    .replace(/\bSim\b/g, 'SIM')
    .replace(/\bHz\b/g, 'Hz');
}

export function formatStorageDisplay(raw: number | string): string {
  const num = typeof raw === 'number' ? raw : Number.parseFloat(String(raw));
  if (!Number.isFinite(num) || num <= 0) return String(raw);
  if (num >= 1024 && num % 1024 === 0) {
    return `${num / 1024} TB`;
  }
  return `${num} GB`;
}

export function formatSpecValue(key: string, value: unknown): string {
  if (value == null) return '';
  if (typeof value === 'boolean') return value ? 'Yes' : 'No';
  if (Array.isArray(value)) return value.map(String).filter(Boolean).join(', ');

  const str = String(value).trim();
  if (!str) return '';

  const num = Number.parseFloat(str);
  const isPureNumber = /^-?\d+(?:\.\d+)?$/.test(str) && Number.isFinite(num);

  switch (key) {
    case 'ram_gb':
      return isPureNumber ? `${num} GB` : str;
    case 'storage_gb':
      return isPureNumber ? formatStorageDisplay(num) : str;
    case 'screen_size':
      return isPureNumber ? `${num}"` : str;
    case 'battery_mah':
      return isPureNumber ? `${Math.round(num).toLocaleString()} mAh` : str;
    case 'battery_health_pct':
      return isPureNumber ? `${Math.min(100, Math.round(num))}%` : str;
    case 'battery_life':
      return isPureNumber ? `${num} hrs` : str;
    case 'case_size_mm':
      return isPureNumber ? `${num} mm` : str;
    case 'weight_kg':
      return isPureNumber ? `${num} kg` : str;
    case 'refresh_rate':
      return isPureNumber ? `${num}Hz` : str;
    case 'wattage':
      return isPureNumber ? `${num}W` : str;
    default:
      return str;
  }
}

export interface KeySpecHighlight {
  key: string;
  label: string;
  value: string;
  icon: 'cpu' | 'ram' | 'storage' | 'screen' | 'battery' | 'camera' | 'gpu' | 'network';
}

export function buildDeviceSpecHighlights(
  attributes: Record<string, unknown> | null | undefined,
): KeySpecHighlight[] {
  if (!attributes) return [];
  const highlights: KeySpecHighlight[] = [];

  const strVal = (k: string) => {
    const v = attributes[k];
    if (v == null) return '';
    return String(v).trim();
  };

  if (strVal('processor')) {
    highlights.push({
      key: 'processor',
      label: 'Processor',
      value: strVal('processor'),
      icon: 'cpu',
    });
  }

  if (strVal('ram_gb')) {
    const ramFormatted = formatSpecValue('ram_gb', attributes.ram_gb);
    const ramType = strVal('ram_type');
    highlights.push({
      key: 'ram_gb',
      label: 'Memory',
      value: ramType ? `${ramFormatted} ${ramType}` : ramFormatted,
      icon: 'ram',
    });
  }

  if (strVal('storage_gb')) {
    const storageFormatted = formatSpecValue('storage_gb', attributes.storage_gb);
    const storageType = strVal('storage_type');
    highlights.push({
      key: 'storage_gb',
      label: 'Storage',
      value: storageType ? `${storageFormatted} ${storageType}` : storageFormatted,
      icon: 'storage',
    });
  }

  if (strVal('screen_size')) {
    const screenFormatted = formatSpecValue('screen_size', attributes.screen_size);
    const displayType = strVal('display_type');
    const refresh = strVal('refresh_rate');
    const extra = [displayType, refresh].filter(Boolean).join(' · ');
    highlights.push({
      key: 'screen_size',
      label: 'Display',
      value: extra ? `${screenFormatted} ${extra}` : screenFormatted,
      icon: 'screen',
    });
  }

  if (strVal('gpu')) {
    highlights.push({
      key: 'gpu',
      label: 'Graphics',
      value: strVal('gpu'),
      icon: 'gpu',
    });
  }

  if (strVal('main_camera')) {
    highlights.push({
      key: 'main_camera',
      label: 'Camera',
      value: strVal('main_camera'),
      icon: 'camera',
    });
  }

  if (strVal('battery_health_pct')) {
    highlights.push({
      key: 'battery_health_pct',
      label: 'Battery Health',
      value: formatSpecValue('battery_health_pct', attributes.battery_health_pct),
      icon: 'battery',
    });
  } else if (strVal('battery_mah')) {
    highlights.push({
      key: 'battery_mah',
      label: 'Battery',
      value: formatSpecValue('battery_mah', attributes.battery_mah),
      icon: 'battery',
    });
  } else if (strVal('battery_life')) {
    highlights.push({
      key: 'battery_life',
      label: 'Battery Life',
      value: formatSpecValue('battery_life', attributes.battery_life),
      icon: 'battery',
    });
  }

  if (strVal('network') && highlights.length < 6) {
    const status = strVal('network_status');
    highlights.push({
      key: 'network',
      label: 'Network',
      value: status ? `${strVal('network')} · ${status}` : strVal('network'),
      icon: 'network',
    });
  }

  return highlights.slice(0, 6);
}
