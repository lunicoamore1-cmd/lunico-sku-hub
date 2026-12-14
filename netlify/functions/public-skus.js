import { createClient } from '@supabase/supabase-js';

export async function handler(event) {
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Access-Control-Allow-Methods': 'GET, OPTIONS'
      }
    };
  }

  const token = event.queryStringParameters?.token;
  if (process.env.GROK_API_TOKEN && token !== process.env.GROK_API_TOKEN) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };
  }

  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  const skuFilter = event.queryStringParameters?.sku;
  let query = supabase
    .from('skus')
    .select(`
      sku_code, onshelf, type, photo_filename, photo_url, name_zh, description,
      sku_variants ( variant_label, cut, setting_style, specification, sell925, sell14k, sell18k )
    `)
    .eq('onshelf', 'Y')
    .order('sku_code');

  if (skuFilter) {
    query = query.eq('sku_code', skuFilter);
  }

  const { data, error } = await query;
  if (error) {
    return { statusCode: 500, body: JSON.stringify({ error: error.message }) };
  }

  return {
    statusCode: 200,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Access-Control-Allow-Origin': '*'
    },
    body: JSON.stringify({
      brand: 'Lunico Amore',
      website: 'https://lunicoamore.net',
      currency: 'HKD',
      count: data.length,
      skus: data
    })
  };
}
