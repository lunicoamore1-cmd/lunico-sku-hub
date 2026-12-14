import { createClient } from '@supabase/supabase-js';

export async function handler(event) {
  if (event.httpMethod !== 'POST') {
    return { statusCode: 405, body: JSON.stringify({ error: 'Method Not Allowed' }) };
  }

  const secret = event.headers['x-webhook-secret'] || event.queryStringParameters?.secret;
  if (process.env.GEMINI_WEBHOOK_SECRET && secret !== process.env.GEMINI_WEBHOOK_SECRET) {
    return { statusCode: 401, body: JSON.stringify({ error: 'Unauthorized' }) };
  }

  let p;
  try {
    p = JSON.parse(event.body || '{}');
  } catch {
    return { statusCode: 400, body: JSON.stringify({ error: 'Invalid JSON body' }) };
  }

  if (!p.skuCode || !p.nameZh) {
    return { statusCode: 400, body: JSON.stringify({ error: 'skuCode and nameZh are required' }) };
  }

  const supabase = createClient(
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY
  );

  const { data: sku, error: skuErr } = await supabase
    .from('skus')
    .upsert({
      sku_code: p.skuCode,
      onshelf: p.onshelf || 'N',
      type: p.type || 'Ring',
      photo_filename: p.photoFilename || `${p.skuCode}-1.jpg`,
      photo_url: p.photoUrl || '',
      name_zh: p.nameZh,
      description: p.description || '',
      remarks: p.remarks || 'Auto-imported from Gemini (@lunico-amore-sku)',
      updated_at: new Date().toISOString()
    }, { onConflict: 'sku_code' })
    .select()
    .single();

  if (skuErr) {
    return { statusCode: 500, body: JSON.stringify({ error: skuErr.message }) };
  }

  const { data: existingVars } = await supabase
    .from('sku_variants')
    .select('id')
    .eq('sku_id', sku.id);

  if (!existingVars || existingVars.length === 0) {
    await supabase.from('sku_variants').insert({
      sku_id: sku.id,
      variant_label: p.variantLabel || '1.00ct',
      cut: p.cut || '圓形明亮式切割 (Round Brilliant Cut)',
      setting_style: p.settingStyle || '',
      stones: p.stones || [{ role: '主鑽', qty: 1, caratEach: 1.0, pricePerCt: 686 }],
      setting_fee: p.settingFee || 80,
      craft_fee: p.craftFee || 250,
      w925: p.w925 || 2.0,
      w14k: p.w14k || 2.5,
      w18k: p.w18k || 3.0,
      sell925: p.sell925 || 0,
      sell14k: p.sell14k || 0,
      sell18k: p.sell18k || 0,
      specification: p.specification || ''
    });
  }

  return {
    statusCode: 200,
    headers: { 'Content-Type': 'application/json; charset=utf-8' },
    body: JSON.stringify({ ok: true, skuCode: sku.sku_code, id: sku.id })
  };
}
