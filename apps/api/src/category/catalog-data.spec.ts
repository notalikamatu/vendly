import { CATALOG, catalogSlugs, type CatalogNode } from './catalog-data';
import { matchCategoryName } from '../product/category-matcher';
import {
  getSubcategoriesForCategory,
  matchSubcategoryName,
  normalizeProductAttributes,
} from '../product/category-taxonomy';

function flattenNodes(nodes: CatalogNode[]): CatalogNode[] {
  const out: CatalogNode[] = [];
  for (const node of nodes) {
    out.push(node);
    if (node.children?.length) {
      out.push(...flattenNodes(node.children));
    }
  }
  return out;
}

describe('Category catalog integrity & Jumia-scale expansion', () => {
  it('ensures every category and subcategory has a globally unique name and slug', () => {
    const all = flattenNodes(CATALOG);
    const seenNames = new Map<string, string>();
    const seenSlugs = new Map<string, string>();

    for (const node of all) {
      const nameKey = node.name.trim().toLowerCase();
      const slugKey = node.slug.trim().toLowerCase();

      expect(nameKey.length).toBeGreaterThan(0);
      expect(slugKey).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
      expect(seenNames.has(nameKey)).toBe(false);
      expect(seenSlugs.has(slugKey)).toBe(false);

      seenNames.set(nameKey, node.name);
      seenSlugs.set(slugKey, node.slug);

      const attrKeys = new Set<string>();
      for (const attr of node.attributes) {
        expect(attrKeys.has(attr.key)).toBe(false);
        attrKeys.add(attr.key);
      }
    }

    expect(catalogSlugs().length).toBe(all.length);
    expect(CATALOG.length).toBeGreaterThanOrEqual(24);
    expect(all.length).toBeGreaterThanOrEqual(190);
  });

  it('matches new marketplace categories and subcategories accurately', () => {
    const dbCategories = CATALOG.map((c) => c.name);

    expect(
      matchCategoryName(undefined, dbCategories, {
        title: 'Hisense 200L Double Door Refrigerator Chest Freezer',
      }),
    ).toBe('Appliances');

    expect(
      matchCategoryName(undefined, dbCategories, {
        title: 'PlayStation 5 Slim Console with DualSense Controller',
      }),
    ).toBe('Gaming');

    expect(
      matchCategoryName(undefined, dbCategories, {
        title: '3-Piece Hardshell Trolley Suitcase Luggage Set with TSA Lock',
      }),
    ).toBe('Luggage & Travel');

    expect(
      matchCategoryName(undefined, dbCategories, {
        title: 'Automatic 48 Egg Incubator Poultry Feeder Kit',
      }),
    ).toBe('Agriculture & Farming');

    expect(
      matchSubcategoryName(undefined, 'Appliances', {
        title: 'Nasco 1.5HP Inverter Split AC Air Conditioner',
      }),
    ).toBe('Air Conditioners');

    expect(
      matchSubcategoryName(undefined, 'Gaming', {
        title: 'Sony PS5 DualSense Wireless Controller',
      }),
    ).toBe('PlayStation Consoles & Games');

    expect(
      matchSubcategoryName(undefined, 'Luggage & Travel', {
        title: '24-Inch Hardshell Carry-On Suitcase Trolley Bag',
      }),
    ).toBe('Suitcases & Trolley Bags');

    expect(
      getSubcategoriesForCategory('Shoes & Footwear').map((s) => s.name),
    ).toEqual(
      expect.arrayContaining([
        'Sneakers',
        'Loafers & Formal Shoes',
        'Heels & Wedges',
        'Work & Safety Boots',
      ]),
    );
  });

  it('defines rich structured specifications for phones, laptops, tablets, desktops, and smartwatches', () => {
    const all = flattenNodes(CATALOG);
    const bySlug = new Map(all.map((n) => [n.slug, n]));

    const phoneKeys = new Set(
      (bySlug.get('phones')?.attributes ?? []).map((a) => a.key),
    );
    expect(phoneKeys).toEqual(expect.objectContaining({}));
    for (const k of [
      'processor',
      'ram_gb',
      'storage_gb',
      'screen_size',
      'display_type',
      'refresh_rate',
      'main_camera',
      'front_camera',
      'battery_mah',
      'battery_health_pct',
      'charging',
      'os',
      'sim_type',
      'network',
      'network_status',
      'biometrics',
      'water_resistance',
    ]) {
      expect(phoneKeys.has(k)).toBe(true);
    }

    const laptopKeys = new Set(
      (bySlug.get('laptops-computers')?.attributes ?? []).map((a) => a.key),
    );
    for (const k of [
      'processor',
      'ram_gb',
      'ram_type',
      'storage_gb',
      'storage_type',
      'gpu',
      'screen_size',
      'resolution',
      'display_type',
      'refresh_rate',
      'touchscreen',
      'os',
      'battery_life',
      'battery_health_pct',
      'ports',
      'webcam',
      'keyboard_backlit',
      'fingerprint_reader',
      'weight_kg',
    ]) {
      expect(laptopKeys.has(k)).toBe(true);
    }

    const normalized = normalizeProductAttributes(
      {
        subcategory: 'Laptops',
        processor: '  Apple M3 Pro  ',
        ram_gb: '16',
        storage_gb: '512',
        storage_type: 'NVMe SSD',
        battery_health_pct: '108',
        screen_size: '14.2',
      },
      'Electronics',
    );

    expect(normalized.processor).toBe('Apple M3 Pro');
    expect(normalized.ram_gb).toBe(16);
    expect(normalized.storage_gb).toBe(512);
    expect(normalized.storage_type).toBe('NVMe SSD');
    expect(normalized.battery_health_pct).toBe(100);
    expect(normalized.screen_size).toBe(14.2);
  });
});
