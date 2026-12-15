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
      sku_variants ( variant_label, cut, setting_style, specification, sell925, sell14k, sell18k )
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

  return res.status(200).json({
    brand: 'Lunico Amore',
    website: 'https://lunicoamore.net',
    currency: 'HKD',
    status_filter: statusFilter,
    count: data.length,
    skus: data
  });
}
