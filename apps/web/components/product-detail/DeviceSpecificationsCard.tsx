'use client';

import React from 'react';
import Link from 'next/link';
import {
  BatteryCharging,
  Camera,
  Cpu,
  HardDrive,
  Laptop,
  MemoryStick,
  Monitor,
  ShieldCheck,
  Smartphone,
  Wifi,
} from 'lucide-react';
import {
  DEVICE_SPEC_GROUPS,
  buildDeviceSpecHighlights,
  detectDeviceKind,
  formatSpecLabel,
  formatSpecValue,
  type KeySpecHighlight,
} from '@/lib/device-specs';

interface DeviceSpecificationsCardProps {
  category?: string | null;
  subcategory?: string | null;
  title?: string | null;
  attributes: Record<string, unknown>;
  /** Extra non-device attributes (e.g. dimensions, weight, sku, custom fields) to include neatly */
  extraEntries?: Array<[string, string]>;
}

function HighlightIcon({ icon }: { icon: KeySpecHighlight['icon'] }) {
  const cls = 'h-4 w-4 text-[var(--color-accent)] shrink-0';
  switch (icon) {
    case 'cpu':
    case 'gpu':
      return <Cpu className={cls} />;
    case 'ram':
      return <MemoryStick className={cls} />;
    case 'storage':
      return <HardDrive className={cls} />;
    case 'screen':
      return <Monitor className={cls} />;
    case 'camera':
      return <Camera className={cls} />;
    case 'battery':
      return <BatteryCharging className={cls} />;
    case 'network':
      return <Wifi className={cls} />;
  }
}

function GroupIcon({ id }: { id: string }) {
  const cls = 'h-3.5 w-3.5 text-[var(--color-muted)]';
  switch (id) {
    case 'performance':
      return <Cpu className={cls} />;
    case 'display_camera':
      return <Monitor className={cls} />;
    case 'battery_connectivity':
      return <BatteryCharging className={cls} />;
    default:
      return <ShieldCheck className={cls} />;
  }
}

export default function DeviceSpecificationsCard({
  category,
  subcategory,
  title,
  attributes,
  extraEntries = [],
}: DeviceSpecificationsCardProps) {
  const kind = detectDeviceKind({ category, subcategory, title });
  const highlights = buildDeviceSpecHighlights(attributes);

  const groupedSections = DEVICE_SPEC_GROUPS.map((group) => {
    const rows: Array<{ key: string; label: string; value: string }> = [];
    for (const key of group.keys) {
      if (!(key in attributes)) continue;
      const formatted = formatSpecValue(key, attributes[key]);
      if (!formatted) continue;
      rows.push({
        key,
        label: formatSpecLabel(key),
        value: formatted,
      });
    }
    return { ...group, rows };
  }).filter((section) => section.rows.length > 0);

  const handledKeys = new Set(DEVICE_SPEC_GROUPS.flatMap((g) => g.keys));
  const remainingExtra = extraEntries.filter(([k]) => !handledKeys.has(k));

  if (highlights.length === 0 && groupedSections.length === 0 && remainingExtra.length === 0) {
    return null;
  }

  const HeaderIcon = kind === 'phone' ? Smartphone : Laptop;

  return (
    <div className="space-y-5">
      <div className="text-muted flex items-center gap-2 text-[10px] font-medium uppercase tracking-wider">
        <HeaderIcon className="h-4 w-4" />
        <span>Device Specifications</span>
      </div>

      {/* Quick-glance highlight tiles (Processor, RAM, Storage, Display, Battery, Camera) */}
      {highlights.length > 0 && (
        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3">
          {highlights.map((item) => (
            <div
              key={item.key}
              className="bg-surface/80 border-border/50 flex items-start gap-2.5 rounded-2xl border p-3"
            >
              <div className="bg-background mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl">
                <HighlightIcon icon={item.icon} />
              </div>
              <div className="min-w-0">
                <p className="text-muted text-[10px] font-medium uppercase tracking-wider">
                  {item.label}
                </p>
                <p
                  className="text-foreground mt-0.5 line-clamp-2 text-xs font-semibold leading-snug"
                  title={item.value}
                >
                  {item.value}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Categorized technical specification groups */}
      {groupedSections.length > 0 && (
        <div className="space-y-3">
          {groupedSections.map((section) => (
            <div
              key={section.id}
              className="bg-surface/50 border-border/50 overflow-hidden rounded-2xl border"
            >
              <div className="border-border/40 flex items-center gap-2 border-b px-4 py-2.5">
                <GroupIcon id={section.id} />
                <h3 className="text-foreground text-[11px] font-semibold uppercase tracking-wider">
                  {section.title}
                </h3>
              </div>
              <dl className="divide-border/30 divide-y">
                {section.rows.map((row) => (
                  <div
                    key={row.key}
                    className="flex flex-wrap items-baseline justify-between gap-2 px-4 py-2.5"
                  >
                    <dt className="text-muted text-xs">{row.label}</dt>
                    <dd className="text-foreground text-right text-xs font-medium sm:text-sm">
                      {row.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </div>
          ))}
        </div>
      )}

      {/* Remaining non-device metadata (e.g. Subcategory, Dimensions, SKU) */}
      {remainingExtra.length > 0 && (
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          {remainingExtra.map(([key, value]) => (
            <div
              key={key}
              className="bg-surface/50 border-border/50 flex flex-wrap items-baseline justify-between gap-2 rounded-xl border px-4 py-2"
            >
              <span className="text-muted text-[10px] font-normal uppercase tracking-wider">
                {formatSpecLabel(key)}
              </span>
              {key === 'subcategory' ? (
                <Link
                  href={`/products?${new URLSearchParams({
                    ...(category ? { category } : {}),
                    subcategory: value,
                  }).toString()}`}
                  className="text-foreground max-w-[60%] truncate text-sm font-medium underline-offset-2 hover:underline"
                >
                  {value}
                </Link>
              ) : (
                <span className="text-foreground max-w-[60%] truncate text-sm font-normal">
                  {value}
                </span>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
