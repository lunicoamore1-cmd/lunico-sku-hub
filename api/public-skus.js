import { createClient } from '@supabase/supabase-js';

export default async function handler(req, res) {
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  const token = req.query?.token;
  if (process.env.GROK_API_TOKEN && token !== process.env.GROK_API_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  const skuFilter = req.query?.sku;
  const statusFilter = req.query?.status || 'P';

  let query = supabase
    .from('skus')
    .select(`
      sku_code, onshelf, type, photo_filename, photo_url, name_zh, description,
      sku_variants ( variant_label, cut, setting_style, specification, enable_925, enable_14k, enable_18k, sell925, sell14k, sell18k )
    `)
    .order('sku_code');

  if (statusFilter !== 'all') {
    query = query.eq('onshelf', statusFilter);
  }

  if (skuFilter) {
    query = query.eq('sku_code', skuFilter);
  }

  const { data, error } = await query;
  if (error) {
    return res.status(500).json({ error: error.message });
  }

  const sanitized = (data || []).map((s) => ({
    sku_code: s.sku_code,
    onshelf: s.onshelf,
    type: s.type,
    photo_filename: s.photo_filename,
    photo_url: s.photo_url,
    name_zh: s.name_zh,
    description: s.description,
    sku_variants: (s.sku_variants || []).map((v) => {
      const selling_prices_hkd = {};
      const metal_options = [];
      if (v.enable_925 !== false) {
        const p = Number(v.sell925) || 0;
        selling_prices_hkd.silver_925 = p;
        metal_options.push({ metal: '925純銀', code: '925', price_hkd: p });
      }
      if (v.enable_14k !== false) {
        const p = Number(v.sell14k) || 0;
        selling_prices_hkd.gold_14k = p;
        metal_options.push({ metal: '14K金', code: '14', price_hkd: p });
      }
      if (v.enable_18k !== false) {
        const p = Number(v.sell18k) || 0;
        selling_prices_hkd.gold_18k = p;
        metal_options.push({ metal: '18K金', code: '18', price_hkd: p });
      }
      return {
        variant_label: v.variant_label,
        cut: v.cut,
        setting_style: v.setting_style,
        specification: v.specification,
        metal_options,
        selling_prices_hkd
      };
    })
  }));

  return res.status(200).json({
    brand: 'Lunico Amore',
    website: 'https://lunicoamore.net',
    currency: 'HKD',
    status_filter: statusFilter,
    count: sanitized.length,
    skus: sanitized
  });
}
