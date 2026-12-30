import React, { useEffect, useMemo, useState } from 'react';

import {

  Gem, Plus, Search, Upload, Save, Trash2, Sparkles,

  FileSpreadsheet, ShoppingBag, Bot, Coins, Wand2, Lock, CheckCircle2

} from 'lucide-react';

import { supabase, isSupabaseConfigured } from './lib/supabase';

import { INITIAL_RATES, INITIAL_SKUS } from './data/seedSkus';



const PASSCODE = import.meta.env.VITE_APP_PASSCODE || '';



const TYPE_META = {

  Ring: { prefix: 'LGR', zh: '戒指' },

  Earring: { prefix: 'LGE', zh: '耳環' },

  Pendant: { prefix: 'LGP', zh: '吊墜' },

  Necklace: { prefix: 'LGN', zh: '項鏈' },

  Bracelet: { prefix: 'LGB', zh: '手鏈' }

};



function getNextSkuForType(type, skuList, excludeId = null) {

  const prefix = (TYPE_META[type] || TYPE_META.Ring).prefix;

  let maxNum = 1000;

  const re = new RegExp('^' + prefix + '-(\\d+)$', 'i');

  skuList.forEach((item) => {

    if (excludeId && item.id === excludeId) return;

    const m = String(item.sku_code || '').trim().match(re);

    if (m) {

      const n = parseInt(m[1], 10);

      if (n > maxNum) maxNum = n;

    }

  });

  return `${prefix}-${maxNum + 1}`;

}



function extractDriveId(url) {

  const s = (url || '').trim();

  const m1 = s.match(/drive\.google\.com\/file\/d\/([a-zA-Z0-9_-]+)/);

  if (m1) return m1[1];

  const m2 = s.match(/drive\.google\.com\/(?:open|uc|thumbnail)\?.*id=([a-zA-Z0-9_-]+)/);

  if (m2) return m2[1];

  const m3 = s.match(/lh3\.googleusercontent\.com\/d\/([a-zA-Z0-9_-]+)/);

  if (m3) return m3[1];

  return null;

}



function normalizePhotoUrl(url) {

  const s = (url || '').trim();

  if (!s) return '';

  const id = extractDriveId(s);

  if (id) return `https://drive.google.com/thumbnail?id=${id}&sz=w1000`;

  return s;

}



function displayPhotoUrl(url) {

  const s = (url || '').trim();

  if (!s) return '';

  const id = extractDriveId(s);

  if (id) return `/api/drive-image?id=${id}`;

  return s;

}



function isMetalEnabled(v, key) {

  return v?.[key] !== false;

}



function statusMeta(v) {

  if (v === 'Y') return { label: '已上架', badge: 'bg-emerald-50 text-emerald-700' };

  if (v === 'P') return { label: '待上架', badge: 'bg-amber-100 text-amber-800' };

  return { label: '草稿', badge: 'bg-stone-100 text-stone-500' };

}



function getStoneRowTotalCts(s) {

  if (s && s.totalCarat !== undefined && s.totalCarat !== null && s.totalCarat !== '') {

    return Number(s.totalCarat) || 0;

  }

  return (Number(s?.qty) || 0) * (Number(s?.caratEach) || 0);

}



function selectOnZeroFocus(e) {

  if (e.target.value === '0') {

    e.target.select();

  }

}



function stripLeadingZeros(e) {

  const cleaned = e.target.value.replace(/^0+(?=\d)/, '');

  if (cleaned !== e.target.value) {

    e.target.value = cleaned;

  }

  return cleaned;

}



function formatCarat(val) {

  const n = Number(val) || 0;

  if (n > 0 && n < 0.01) {

    return n.toFixed(4).replace(/0+$/, '');

  }

  const s3 = n.toFixed(3).replace(/0+$/, '');

  const parts = s3.split('.');

  if (parts.length === 1) return `${s3}.00`;

  if (parts[1].length < 2) return `${s3}${'0'.repeat(2 - parts[1].length)}`;

  return s3;

}



function calcVariantMetrics(v, rates) {

  const stones = v.stones || [];

  let totalQty = 0;

  let totalCts = 0;

  let diamondVal = 0;

  const sizeParts = [];

  stones.forEach((s) => {

    const q = Number(s.qty) || 0;

    const c = Number(s.caratEach) || 0;

    const p = Number(s.pricePerCt) || 0;

    const rowCts = getStoneRowTotalCts(s);

    totalQty += q;

    totalCts += rowCts;

    diamondVal += rowCts * p;

    if (q > 0 && c > 0) sizeParts.push(stones.length === 1 ? `${formatCarat(c)}` : `${q}-${formatCarat(c)}`);

  });

  const sf925 = Math.round(Number(v.setting_fee_925 ?? v.setting_fee) || 0);

  const cf925 = Math.round(Number(v.craft_fee_925 ?? v.craft_fee) || 0);

  const sf14k = Math.round(Number(v.setting_fee_14k ?? v.setting_fee) || 0);

  const cf14k = Math.round(Number(v.craft_fee_14k ?? v.craft_fee) || 0);

  const sf18k = Math.round(Number(v.setting_fee_18k ?? v.setting_fee) || 0);

  const cf18k = Math.round(Number(v.craft_fee_18k ?? v.craft_fee) || 0);

  const labor925 = sf925 + cf925;

  const labor14k = sf14k + cf14k;

  const labor18k = sf18k + cf18k;

  const mc925 = Math.round((Number(v.w925) || 0) * rates.rate925);

  const mc14k = Math.round((Number(v.w14k) || 0) * rates.rate14k);

  const mc18k = Math.round((Number(v.w18k) || 0) * rates.rate18k);

  const roundedDiamondVal = Math.round(diamondVal);

  return {

    sizeStr: sizeParts.join('/') || '-',

    totalQty,

    totalCts: Number(totalCts.toFixed(2)),

    diamondVal: roundedDiamondVal,

    sf925, cf925, labor925,

    sf14k, cf14k, labor14k,

    sf18k, cf18k, labor18k,

    laborTotal: labor14k,

    mc925, mc14k, mc18k,

    tc925: Math.round(roundedDiamondVal + labor925 + mc925),

    tc14k: Math.round(roundedDiamondVal + labor14k + mc14k),

    tc18k: Math.round(roundedDiamondVal + labor18k + mc18k)

  };

}



function buildSpecTemplate(sku, v, rates) {

  const m = calcVariantMetrics(v, rates);

  const stones = v.stones || [];

  const singleLine = stones.length === 1

    ? `每顆約 ${formatCarat(stones[0].caratEach)} ct`

    : stones.map((s) => `${s.role || '鑽石'} ${s.qty} 顆每顆約 ${formatCarat(s.caratEach)} ct`).join('；');

  const metalLabel = sku.type === 'Ring' ? '戒環材質 Metal' : sku.type === 'Necklace' ? '鏈身材質 Metal' : '材質 Metal';

  return `${sku.sku_code}

【產品詳細規格 Specifications】

- 寶石類型 ： 培育鑽石 (Lab-Grown Diamonds)

- 選用高規格級別（D–E色 / VS2–VVS2淨度）實驗室培育鑽石（主鑽如高於80份附 IGI 證書）

- 切割形狀 Cut： ${v.cut || '圓形明亮式切割 (Round Brilliant Cut)'}

- 鑲嵌工藝 Setting： ${v.setting_style || '經典爪鑲工藝'}

- 單顆鑽石重量 Single Carat： ${singleLine}

- 鑽石總重 Total Weight： 約 ${m.totalCts.toFixed(2)} ctw (共 ${m.totalQty} 顆)

- ${metalLabel}： 可選 925純銀 / 14K金 / 18K金 (925 Sterling Silver / 14K / 18K Solid Gold)

- 隨附服務 Care & Package： 12個月免費電鍍保養服務乙次及終生產品專業清潔服務`;

}



function csvEscape(val) {

  const str = String(val ?? '');

  return /[",\n\r]/.test(str) ? `"${str.replace(/"/g, '""')}"` : str;

}



function downloadFile(filename, content, mime) {

  const blob = new Blob([content], { type: mime });

  const url = URL.createObjectURL(blob);

  const a = document.createElement('a');

  a.href = url;

  a.download = filename;

  document.body.appendChild(a);

  a.click();

  document.body.removeChild(a);

  URL.revokeObjectURL(url);

}



export default function App() {

  const [unlocked, setUnlocked] = useState(!PASSCODE);

  const [passInput, setPassInput] = useState('');

  const [rates, setRates] = useState(INITIAL_RATES);

  const [skus, setSkus] = useState([]);

  const [selectedId, setSelectedId] = useState(null);

  const [varIdx, setVarIdx] = useState(0);

  const [tab, setTab] = useState('editor');

  const [search, setSearch] = useState('');

  const [typeFilter, setTypeFilter] = useState('ALL');

  const [onshelfFilter, setOnshelfFilter] = useState('ALL');

  const [toast, setToast] = useState('');

  const [showGeminiModal, setShowGeminiModal] = useState(false);

  const [geminiJsonText, setGeminiJsonText] = useState('');

  const [grokStatusFilter, setGrokStatusFilter] = useState('P');



  const notify = (msg) => {

    setToast(msg);

    setTimeout(() => setToast(''), 3000);

  };



  useEffect(() => {

    async function load() {

      if (isSupabaseConfigured && supabase) {

        const { data: rData } = await supabase.from('metal_rates').select('*').eq('id', 1).maybeSingle();

        if (rData) setRates({ rate925: Number(rData.rate_925), rate14k: Number(rData.rate_14k), rate18k: Number(rData.rate_18k) });



        const { data: sData } = await supabase

          .from('skus')

          .select('*, sku_variants(*)')

          .order('sku_code');

        if (sData && sData.length > 0) {

          setSkus(sData);

          setSelectedId(sData[0].id);

          return;

        }

      }

      const localSeed = INITIAL_SKUS.map((s, idx) => ({

        id: `local-${idx}`,

        sku_code: s.skuCode,

        onshelf: s.onshelf,

        type: s.type,

        ad_number: s.adNumber,

        photo_filename: s.photoFilename,

        photo_url: s.photoUrl,

        name_zh: s.nameZh,

        description: s.description,

        remarks: s.remarks,

        sku_variants: s.variants.map((v, vi) => ({ ...v, id: `local-v-${idx}-${vi}` }))

      }));

      setSkus(localSeed);

      setSelectedId(localSeed[0]?.id || null);

    }

    load();

  }, []);



  const filteredSkus = useMemo(() => {

    const q = search.trim().toLowerCase();

    return skus.filter((s) => {

      if (typeFilter !== 'ALL' && s.type !== typeFilter) return false;

      if (onshelfFilter !== 'ALL' && s.onshelf !== onshelfFilter) return false;

      if (!q) return true;

      return (

        s.sku_code.toLowerCase().includes(q) ||

        s.name_zh.toLowerCase().includes(q) ||

        (s.ad_number || '').toLowerCase().includes(q)

      );

    });

  }, [skus, search, typeFilter, onshelfFilter]);



  const currentSku = useMemo(() => skus.find((s) => s.id === selectedId) || skus[0], [skus, selectedId]);

  const currentVar = currentSku?.sku_variants?.[varIdx] || currentSku?.sku_variants?.[0];



  const grokPayload = useMemo(() => ({

    brand: 'Lunico Amore',

    website: 'https://lunicoamore.net',

    currency: 'HKD',

    count: skus.filter((s) => grokStatusFilter === 'ALL' || s.onshelf === grokStatusFilter).length,

    skus: skus

      .filter((s) => grokStatusFilter === 'ALL' || s.onshelf === grokStatusFilter)

      .map((s) => ({

        sku: s.sku_code,

        onshelf: s.onshelf,

        type: s.type,

        photo_filename: s.photo_filename,

        photo_url: normalizePhotoUrl(s.photo_url) || null,

        name_zh: s.name_zh,

        description: s.description,

        variants: (s.sku_variants || []).map((v) => {

          const prices = {};

          const options = [];

          if (isMetalEnabled(v, 'enable_925')) {

            const p = Number(v.sell925) || 0;

            prices.silver_925 = p;

            options.push({ metal: '925純銀', code: '925', price_hkd: p });

          }

          if (isMetalEnabled(v, 'enable_14k')) {

            const p = Number(v.sell14k) || 0;

            prices.gold_14k = p;

            options.push({ metal: '14K金', code: '14', price_hkd: p });

          }

          if (isMetalEnabled(v, 'enable_18k')) {

            const p = Number(v.sell18k) || 0;

            prices.gold_18k = p;

            options.push({ metal: '18K金', code: '18', price_hkd: p });

          }

          return {

            variant_label: v.variant_label,

            cut: v.cut,

            setting_style: v.setting_style,

            total_carats: calcVariantMetrics(v, rates).totalCts,

            specification: v.specification || buildSpecTemplate(s, v, rates),

            metal_options: options,

            selling_prices_hkd: prices

          };

        })

      }))

  }), [skus, grokStatusFilter, rates]);



  if (!unlocked) {

    return (

      &lt;div className=&quot;min-h-screen flex items-center justify-center p-4 bg-[#FAF8F5]&quot;&gt;

        <form

          onSubmit={(e) => {

            e.preventDefault();

            if (passInput === PASSCODE) setUnlocked(true);

            else notify('密碼不正確');

          }}

          className="bg-white rounded-2xl border border-stone-200 p-6 max-w-xs w-full shadow-sm space-y-4 text-center"

        >

          &lt;div className=&quot;w-11 h-11 rounded-xl gold-gradient text-white flex items-center justify-center mx-auto&quot;&gt;

            &lt;Lock className=&quot;w-5 h-5&quot; /&gt;

          &lt;/div&gt;

          &lt;div&gt;

            &lt;h1 className=&quot;text-base font-bold&quot;&gt;Lunico Amore SKU Hub&lt;/h1&gt;

            &lt;p className=&quot;text-xs text-stone-500 mt-1&quot;&gt;請輸入後台存取密碼&lt;/p&gt;

          &lt;/div&gt;

          <input

            type="password"

            value={passInput}

            onChange={(e) => setPassInput(e.target.value)}

            placeholder="Passcode"

            className="w-full border border-stone-200 rounded-xl px-3 py-2 text-sm text-center focus:outline-none focus:border-amber-700"

          />

          &lt;button type=&quot;submit&quot; className=&quot;w-full py-2 rounded-xl bg-stone-900 text-white text-xs font-medium hover:bg-stone-800&quot;&gt;

            進入系統

          &lt;/button&gt;

        &lt;/form&gt;

      &lt;/div&gt;

    );

  }



  const updateCurrentSku = (patch) => {

    setSkus((prev) => prev.map((s) => (s.id === currentSku.id ? { ...s, ...patch } : s)));

  };



  const updateCurrentVar = (patch) => {

    setSkus((prev) =>

      prev.map((s) => {

        if (s.id !== currentSku.id) return s;

        const nextVars = s.sku_variants.map((v, i) => (i === varIdx ? { ...v, ...patch } : v));

        return { ...s, sku_variants: nextVars };

      })

    );

  };



  const updateStoneRow = (stoneIdx, field, val) => {

    const nextStones = (currentVar.stones || []).map((st, idx) => {

      if (idx !== stoneIdx) return st;

      if (field === 'role') return { ...st, role: val };

      if (field === 'totalCarat') {

        return { ...st, totalCarat: val === '' ? null : (Number(val) || 0) };

      }

      const updated = { ...st, [field]: Number(val) || 0 };

      if (field === 'qty' || field === 'caratEach') {

        updated.totalCarat = null;

      }

      return updated;

    });

    updateCurrentVar({ stones: nextStones });

  };



  const addStoneRow = () => {

    const nextStones = [...(currentVar.stones || []), { role: '副鑽', qty: 1, caratEach: 0.01, pricePerCt: 356 }];

    updateCurrentVar({ stones: nextStones });

  };



  const removeStoneRow = (stoneIdx) => {

    if ((currentVar.stones || []).length <= 1) {

      notify('至少保留一行鑽石明細');

      return;

    }

    updateCurrentVar({ stones: currentVar.stones.filter((_, i) => i !== stoneIdx) });

  };



  const deleteCurrentVariant = () => {

    if ((currentSku.sku_variants || []).length <= 1) {

      notify('每個 SKU 至少要有 1 個變體');

      return;

    }

    const nextVars = currentSku.sku_variants.filter((_, i) => i !== varIdx);

    updateCurrentSku({ sku_variants: nextVars });

    setVarIdx(0);

    notify('已移除變體（請按儲存變更同步資料庫）');

  };



  const deleteCurrentSku = async () => {

    if (skus.length <= 1) {

      notify('至少保留 1 個 SKU');

      return;

    }

    if (isSupabaseConfigured && supabase && !String(currentSku.id).startsWith('local-')) {

      const { error } = await supabase.from('skus').delete().eq('sku_code', currentSku.sku_code);

      if (error) {

        notify('刪除失敗: ' + error.message);

        return;

      }

    }

    const remaining = skus.filter((s) => s.id !== currentSku.id);

    setSkus(remaining);

    setSelectedId(remaining[0]?.id || null);

    setVarIdx(0);

    notify(`已刪除 ${currentSku.sku_code}`);

  };



  const saveCurrentSkuToDb = async () => {

    if (!currentSku) return;

    const hasInvalidVar = (currentSku.sku_variants || []).some(

      (v) => !isMetalEnabled(v, 'enable_925') && !isMetalEnabled(v, 'enable_14k') && !isMetalEnabled(v, 'enable_18k')

    );

    if (hasInvalidVar) {

      notify('每個變體至少需勾選 1 種上架材質');

      return;

    }

    if (isSupabaseConfigured && supabase) {

      const { data: savedSku, error } = await supabase

        .from('skus')

        .upsert({

          sku_code: currentSku.sku_code,

          onshelf: currentSku.onshelf,

          type: currentSku.type,

          ad_number: currentSku.ad_number || '',

          photo_filename: currentSku.photo_filename || '',

          photo_url: currentSku.photo_url || '',

          name_zh: currentSku.name_zh,

          description: currentSku.description || '',

          remarks: currentSku.remarks || '',

          updated_at: new Date().toISOString()

        }, { onConflict: 'sku_code' })

        .select()

        .single();

      if (error) {

        notify('儲存失敗: ' + error.message);

        return;

      }

      const { error: delErr } = await supabase.from('sku_variants').delete().eq('sku_id', savedSku.id);

      if (delErr) {

        notify('儲存變體失敗: ' + delErr.message);

        return;

      }

      const varPayload = currentSku.sku_variants.map((v, i) => ({

        sku_id: savedSku.id,

        variant_label: v.variant_label,

        cut: v.cut || '',

        setting_style: v.setting_style || '',

        stones: v.stones || [],

        setting_fee: Math.round(Number(v.setting_fee_14k ?? v.setting_fee) || 0),

        craft_fee: Math.round(Number(v.craft_fee_14k ?? v.craft_fee) || 0),

        setting_fee_925: Math.round(Number(v.setting_fee_925 ?? v.setting_fee) || 0),

        craft_fee_925: Math.round(Number(v.craft_fee_925 ?? v.craft_fee) || 0),

        setting_fee_14k: Math.round(Number(v.setting_fee_14k ?? v.setting_fee) || 0),

        craft_fee_14k: Math.round(Number(v.craft_fee_14k ?? v.craft_fee) || 0),

        setting_fee_18k: Math.round(Number(v.setting_fee_18k ?? v.setting_fee) || 0),

        craft_fee_18k: Math.round(Number(v.craft_fee_18k ?? v.craft_fee) || 0),

        enable_925: isMetalEnabled(v, 'enable_925'),

        enable_14k: isMetalEnabled(v, 'enable_14k'),

        enable_18k: isMetalEnabled(v, 'enable_18k'),

        w925: Number(v.w925) || 0,

        w14k: Number(v.w14k) || 0,

        w18k: Number(v.w18k) || 0,

        sell925: isMetalEnabled(v, 'enable_925') ? (Number(v.sell925) || 0) : null,

        sell14k: isMetalEnabled(v, 'enable_14k') ? (Number(v.sell14k) || 0) : null,

        sell18k: isMetalEnabled(v, 'enable_18k') ? (Number(v.sell18k) || 0) : null,

        specification: v.specification || '',

        sort_order: i

      }));

      const { error: insErr } = await supabase.from('sku_variants').insert(varPayload);

      if (insErr) {

        notify('寫入變體失敗: ' + insErr.message);

        return;

      }

    }

    notify(`已儲存 ${currentSku.sku_code}`);

  };



  const saveRatesToDb = async () => {

    if (isSupabaseConfigured && supabase) {

      const { error } = await supabase.from('metal_rates').upsert({

        id: 1,

        rate_925: rates.rate925,

        rate_14k: rates.rate14k,

        rate_18k: rates.rate18k,

        updated_at: new Date().toISOString()

      });

      if (error) {

        notify('儲存金價失敗: ' + error.message);

        return;

      }

    }

    notify('已更新今日金價');

  };



  const handleNewSku = () => {

    const code = getNextSkuForType('Ring', skus);

    const newItem = {

      id: `new-${Date.now()}`,

      sku_code: code,

      onshelf: 'N',

      type: 'Ring',

      ad_number: '',

      photo_filename: `${code}-1.jpg`,

      photo_url: '',

      name_zh: '「新品名稱」培育鑽石戒指',

      description: '',

      remarks: '',

      sku_variants: [{

        id: `nv-${Date.now()}`,

        variant_label: '1.00ct',

        cut: '圓形明亮式切割 (Round Brilliant Cut)',

        setting_style: '經典四爪鑲嵌',

        stones: [{ role: '主鑽', qty: 1, caratEach: 1.0, pricePerCt: 686 }],

        setting_fee: 80, craft_fee: 250, setting_fee_925: 80, craft_fee_925: 250, setting_fee_14k: 80, craft_fee_14k: 250, setting_fee_18k: 80, craft_fee_18k: 250,

        enable_925: true, enable_14k: true, enable_18k: true, w925: 2.0, w14k: 2.5, w18k: 3.0,

        sell925: 0, sell14k: 0, sell18k: 0,

        specification: ''

      }]

    };

    setSkus((prev) => [newItem, ...prev]);

    setSelectedId(newItem.id);

    setVarIdx(0);

    notify(`已建立 ${code}`);

  };



  const handleGeminiImport = () => {

    try {

      const p = JSON.parse(geminiJsonText.trim());

      if (!p.skuCode || !p.nameZh) throw new Error('必須包含 skuCode 與 nameZh');

      const newItem = {

        id: `gem-${Date.now()}`,

        sku_code: p.skuCode,

        onshelf: p.onshelf || 'N',

        type: p.type || 'Ring',

        ad_number: '',

        photo_filename: p.photoFilename || `${p.skuCode}-1.jpg`,

        photo_url: p.photoUrl || '',

        name_zh: p.nameZh,

        description: p.description || '',

        remarks: '從 Gemini (@lunico-amore-sku) 匯入',

        sku_variants: [{

          id: `gv-${Date.now()}`,

          variant_label: p.variantLabel || '1.00ct',

          cut: p.cut || '圓形明亮式切割 (Round Brilliant Cut)',

          setting_style: p.settingStyle || '',

          stones: [{ role: '主鑽', qty: 1, caratEach: 1.0, pricePerCt: 686 }],

          setting_fee: 80, craft_fee: 250, setting_fee_925: 80, craft_fee_925: 250, setting_fee_14k: 80, craft_fee_14k: 250, setting_fee_18k: 80, craft_fee_18k: 250,

          enable_925: true, enable_14k: true, enable_18k: true, w925: 2.0, w14k: 2.5, w18k: 3.0,

          sell925: 0, sell14k: 0, sell18k: 0,

          specification: p.specification || ''

        }]

      };

      setSkus((prev) => [newItem, ...prev]);

      setSelectedId(newItem.id);

      setVarIdx(0);

      setShowGeminiModal(false);

      setGeminiJsonText('');

      notify(`已匯入 ${p.skuCode}（記得按儲存變更）`);

    } catch (e) {

      notify('JSON 格式錯誤: ' + e.message);

    }

  };



  const metrics = currentVar ? calcVariantMetrics(currentVar, rates) : null;



  return (

    &lt;div className=&quot;min-h-screen flex flex-col&quot;&gt;

      &lt;header className=&quot;bg-white border-b border-stone-200 sticky top-0 z-30&quot;&gt;

        &lt;div className=&quot;max-w-[1440px] mx-auto px-4 sm:px-6 py-3 flex flex-wrap items-center justify-between gap-3&quot;&gt;

          &lt;div className=&quot;flex items-center gap-3&quot;&gt;

            &lt;div className=&quot;w-9 h-9 rounded-xl gold-gradient flex items-center justify-center text-white shadow-sm&quot;&gt;

              &lt;Gem className=&quot;w-5 h-5&quot; /&gt;

            &lt;/div&gt;

            &lt;div&gt;

              &lt;h1 className=&quot;text-base sm:text-lg font-bold tracking-tight&quot;&gt;Lunico Amore SKU Master Hub&lt;/h1&gt;

              &lt;p className=&quot;text-xs text-stone-500&quot;&gt;

                {isSupabaseConfigured ? 'Supabase 已連線' : '本地示範模式（未設定 Supabase Env）'}

              &lt;/p&gt;

            &lt;/div&gt;

          &lt;/div&gt;



          <nav className="flex items-center gap-1 bg-stone-100 p-1 rounded-xl">

            <button onClick={() => setTab('editor')} className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium ${tab === 'editor' ? 'bg-white shadow-sm' : 'text-stone-600'}`}>Catalog &amp; Editor</button>

            <button onClick={() => setTab('export')} className={`px-3 py-1.5 rounded-lg text-xs sm:text-sm font-medium ${tab === 'export' ? 'bg-white shadow-sm' : 'text-stone-600'}`}>Export &amp; Grok Feed</button>

          </nav>



          <div className="flex items-center gap-2">

            <button onClick={() => setShowGeminiModal(true)} className="px-2.5 py-1.5 rounded-lg border border-amber-300 bg-amber-50 text-xs font-medium text-amber-900 flex items-center gap-1">

              <Sparkles className="w-3.5 h-3.5 text-amber-700" /> Import Gemini

            </button>

            <button onClick={handleNewSku} className="px-3.5 py-1.5 rounded-lg gold-gradient text-white text-xs sm:text-sm font-medium flex items-center gap-1">

              <Plus className="w-4 h-4" /> New SKU

            </button>

          </div>

        </div>



        <div className="bg-stone-50 border-t border-stone-200/80">

          <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">

            <div className="flex flex-wrap items-center gap-3">

              <span className="font-semibold text-stone-700 flex items-center gap-1"><Coins className="w-3.5 h-3.5 text-amber-700" /> 今日金價 (HKD/g):</span>

              <label className="flex items-center gap-1.5 bg-white border border-stone-200 rounded-md px-2 py-1">

                <span className="text-stone-500">925</span>

                <input type="number" step="0.01" value={rates.rate925} onFocus={selectOnZeroFocus} onChange={(e) => setRates({ ...rates, rate925: Number(stripLeadingZeros(e)) || 0 })} className="w-16 font-semibold text-right focus:outline-none" />

              </label>

              <label className="flex items-center gap-1.5 bg-white border border-stone-200 rounded-md px-2 py-1">

                <span className="text-stone-500">14K</span>

                <input type="number" step="0.01" value={rates.rate14k} onFocus={selectOnZeroFocus} onChange={(e) => setRates({ ...rates, rate14k: Number(stripLeadingZeros(e)) || 0 })} className="w-16 font-semibold text-right focus:outline-none" />

              </label>

              <label className="flex items-center gap-1.5 bg-white border border-stone-200 rounded-md px-2 py-1">

                <span className="text-stone-500">18K</span>

                <input type="number" step="0.01" value={rates.rate18k} onFocus={selectOnZeroFocus} onChange={(e) => setRates({ ...rates, rate18k: Number(stripLeadingZeros(e)) || 0 })} className="w-16 font-semibold text-right focus:outline-none" />

              </label>

              <button onClick={saveRatesToDb} className="px-2.5 py-1 rounded-md bg-stone-800 text-white font-medium">儲存金價</button>

            </div>

            <span className="text-stone-500">共 {skus.length} 個 SKU</span>

          </div>

        </div>

      </header>



      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5">

        {tab === 'editor' && currentSku && currentVar && (

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">

            <aside className="lg:col-span-4 bg-white rounded-2xl border border-stone-200 shadow-sm overflow-hidden flex flex-col lg:max-h-[calc(100vh-170px)]">

              <div className="p-3.5 border-b border-stone-200 space-y-2.5 bg-stone-50/50">

                <div className="relative">

                  <Search className="w-4 h-4 text-stone-400 absolute left-3 top-2" />

                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="搜尋 SKU、品名..." className="w-full pl-9 pr-3 py-1.5 text-sm bg-white border border-stone-200 rounded-lg focus:outline-none" />

                </div>

                <div className="flex gap-2">

                  <select value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)} className="flex-1 text-xs bg-white border border-stone-200 rounded-lg px-2 py-1.5">

                    <option value="ALL">全部類別</option>

                    <option value="Ring">Ring</option>

                    <option value="Earring">Earring</option>

                    <option value="Pendant">Pendant</option>

                    <option value="Necklace">Necklace</option>

                    <option value="Bracelet">Bracelet</option>

                  </select>

                  <select value={onshelfFilter} onChange={(e) => setOnshelfFilter(e.target.value)} className="text-xs bg-white border border-stone-200 rounded-lg px-2 py-1.5">

                    <option value="ALL">全部狀態</option>

                    <option value="N">草稿 (N)</option>

                    <option value="P">待上架 (P)</option>

                    <option value="Y">已上架 (Y)</option>

                  </select>

                </div>

              </div>

              <div className="divide-y divide-stone-100 overflow-y-auto flex-1">

                {filteredSkus.map((s) => (

                  <button

                    key={s.id}

                    onClick={() => { setSelectedId(s.id); setVarIdx(0); }}

                    className={`w-full text-left p-3 flex items-center gap-3 ${s.id === currentSku.id ? 'bg-amber-50/80 border-l-4 border-l-amber-700' : 'hover:bg-stone-50'}`}

                  >

                    {s.photo_url ? (

                      <img src={displayPhotoUrl(s.photo_url)} alt={s.sku_code} referrerPolicy="no-referrer" onError={(e) => { const id = extractDriveId(s.photo_url); if (id && !e.currentTarget.dataset.fb) { e.currentTarget.dataset.fb = "1"; e.currentTarget.src = `https://lh3.googleusercontent.com/d/${id}=w1000`; } }} className="w-12 h-12 rounded-lg object-cover border border-stone-200 shrink-0" />

                    ) : (

                      <div className="w-12 h-12 rounded-lg bg-stone-100 border border-stone-200 flex items-center justify-center text-amber-800/60 shrink-0"><Gem className="w-5 h-5" /></div>

                    )}

                    <div className="min-w-0 flex-1">

                      <div className="flex items-center justify-between">

                        <span className="text-xs font-bold">{s.sku_code}</span>

                        <span className={`text-[10px] px-1.5 py-0.5 rounded font-medium ${statusMeta(s.onshelf).badge}`}>{statusMeta(s.onshelf).label}</span>

                      </div>

                      <p className="text-xs text-stone-700 truncate mt-0.5">{s.name_zh}</p>

                      <div className="text-[11px] text-stone-400 mt-1 flex justify-between">

                        <span>{s.type}</span>

                        <span className="font-medium text-stone-600">{(() => {

                          const v0 = s.sku_variants?.[0];

                          if (!v0) return '—';

                          if (isMetalEnabled(v0, 'enable_14k')) return `14K $${Number(v0.sell14k || 0).toLocaleString()}`;

                          if (isMetalEnabled(v0, 'enable_18k')) return `18K $${Number(v0.sell18k || 0).toLocaleString()}`;

                          if (isMetalEnabled(v0, 'enable_925')) return `925 $${Number(v0.sell925 || 0).toLocaleString()}`;

                          return '未啟用材質';

                        })()}</span>

                      </div>

                    </div>

                  </button>

                ))}

              </div>

            </aside>



            <div className="lg:col-span-8 space-y-5">

              <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-5">

                <div className="flex flex-wrap items-center justify-between gap-2 pb-4 mb-4 border-b border-stone-100">

                  <div className="flex items-center gap-2">

                    <span className="px-2.5 py-1 rounded-lg bg-stone-900 text-white text-xs font-bold">{currentSku.sku_code}</span>

                    <span className={`px-2 py-0.5 rounded-full text-xs font-medium ${statusMeta(currentSku.onshelf).badge}`}>{statusMeta(currentSku.onshelf).label} ({currentSku.onshelf})</span>

                  </div>

                  <div className="flex gap-2">

                    <button onClick={deleteCurrentSku} className="px-3 py-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 text-xs font-medium flex items-center gap-1">

                      <Trash2 className="w-3.5 h-3.5" /> 刪除 SKU

                    </button>

                    <button onClick={saveCurrentSkuToDb} className="px-4 py-1.5 rounded-lg bg-stone-900 text-white text-xs font-medium flex items-center gap-1.5">

                      <Save className="w-3.5 h-3.5" /> 儲存變更

                    </button>

                  </div>

                </div>



                <div className="grid grid-cols-1 md:grid-cols-12 gap-5">

                  <div className="md:col-span-4 space-y-2.5">

                    <div className="aspect-square rounded-xl border-2 border-dashed border-stone-200 bg-stone-50 overflow-hidden relative flex items-center justify-center">

                      {currentSku.photo_url ? (

                        <img src={displayPhotoUrl(currentSku.photo_url)} alt={currentSku.sku_code} referrerPolicy="no-referrer" onError={(e) => { const id = extractDriveId(currentSku.photo_url); if (id && !e.currentTarget.dataset.fb) { e.currentTarget.dataset.fb = "1"; e.currentTarget.src = `https://lh3.googleusercontent.com/d/${id}=w1000`; } }} className="w-full h-full object-cover" />

                      ) : (

                        <div className="text-center p-4 text-stone-400">

                          <Gem className="w-10 h-10 mx-auto mb-2 text-amber-700/50" />

                          <p className="text-xs font-medium text-stone-600">{currentSku.photo_filename}</p>

                        </div>

                      )}

                      <label className="absolute inset-x-2 bottom-2 bg-white/90 border border-stone-200 rounded-lg py-1.5 px-2 text-xs font-medium text-center cursor-pointer flex items-center justify-center gap-1">

                        <Upload className="w-3.5 h-3.5" /> 上載相片

                        <input

                          type="file"

                          accept="image/*"

                          className="hidden"

                          onChange={(e) => {

                            const f = e.target.files?.[0];

                            if (!f) return;

                            const r = new FileReader();

                            r.onload = (ev) => updateCurrentSku({ photo_url: ev.target.result, photo_filename: currentSku.photo_filename || f.name });

                            r.readAsDataURL(f);

                          }}

                        />

                      </label>

                    </div>

                    <input value={currentSku.photo_filename || ''} onChange={(e) => updateCurrentSku({ photo_filename: e.target.value })} placeholder="Photo Filename" className="w-full text-xs border border-stone-200 rounded-lg px-2.5 py-1.5" />

                    <input value={currentSku.photo_url || ''} onChange={(e) => updateCurrentSku({ photo_url: normalizePhotoUrl(e.target.value) })} placeholder="Photo URL (https://...)" className="w-full text-xs border border-stone-200 rounded-lg px-2.5 py-1.5" />

                  </div>



                  <div className="md:col-span-8 space-y-3">

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">

                      <select value={currentSku.onshelf} onChange={(e) => updateCurrentSku({ onshelf: e.target.value })} className="text-xs border border-stone-200 rounded-lg px-2.5 py-1.5">

                        <option value="N">草稿 (N)</option>

                        <option value="P">待上架 (P)</option>

                        <option value="Y">已上架 (Y)</option>

                      </select>

                      <select

                        value={currentSku.type}

                        onChange={(e) => {

                          const nextType = e.target.value;

                          const patch = { type: nextType };

                          if (String(currentSku.id).startsWith('new-')) {

                            const nextCode = getNextSkuForType(nextType, skus, currentSku.id);

                            patch.sku_code = nextCode;

                            patch.photo_filename = `${nextCode}-1.jpg`;

                            if (String(currentSku.name_zh || '').startsWith('「新品名稱」')) {

                              const zhLabel = (TYPE_META[nextType] || TYPE_META.Ring).zh;

                              patch.name_zh = `「新品名稱」培育鑽石${zhLabel}`;

                            }

                          }

                          updateCurrentSku(patch);

                        }}

                        className="text-xs border border-stone-200 rounded-lg px-2.5 py-1.5"

                      >

                        <option value="Ring">Ring</option>

                        <option value="Earring">Earring</option>

                        <option value="Pendant">Pendant</option>

                        <option value="Necklace">Necklace</option>

                        <option value="Bracelet">Bracelet</option>

                      </select>

                      <input value={currentSku.sku_code} onChange={(e) => updateCurrentSku({ sku_code: e.target.value })} className="text-xs font-semibold border border-stone-200 rounded-lg px-2.5 py-1.5" placeholder="LA SKU" />

                      <input value={currentSku.ad_number || ''} onChange={(e) => updateCurrentSku({ ad_number: e.target.value })} className="text-xs border border-stone-200 rounded-lg px-2.5 py-1.5" placeholder="AD Number" />

                    </div>

                    <input value={currentSku.name_zh} onChange={(e) => updateCurrentSku({ name_zh: e.target.value })} className="w-full text-sm font-medium border border-stone-200 rounded-lg px-3 py-1.5" placeholder="中文品名" />

                    <textarea rows={3} value={currentSku.description || ''} onChange={(e) => updateCurrentSku({ description: e.target.value })} className="w-full text-xs border border-stone-200 rounded-lg px-3 py-2" placeholder="商品描述" />

                    <input value={currentSku.remarks || ''} onChange={(e) => updateCurrentSku({ remarks: e.target.value })} className="w-full text-xs border border-stone-200 rounded-lg px-2.5 py-1.5 bg-stone-50" placeholder="Remarks" />

                  </div>

                </div>

              </div>



              <div className="bg-white rounded-2xl border border-stone-200 shadow-sm p-5 space-y-4">

                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-stone-100">

                  <div className="flex flex-wrap gap-1.5">

                    {currentSku.sku_variants.map((v, i) => (

                      <button key={v.id || i} onClick={() => setVarIdx(i)} className={`px-3 py-1 rounded-lg text-xs font-medium ${i === varIdx ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-600'}`}>

                        {v.variant_label}

                      </button>

                    ))}

                  </div>

                  <div className="flex items-center gap-2">

                    <button

                      onClick={() => {

                        const next = [...currentSku.sku_variants, { ...currentVar, id: `v-${Date.now()}`, variant_label: '新卡數' }];

                        updateCurrentSku({ sku_variants: next });

                        setVarIdx(next.length - 1);

                      }}

                      className="px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-xs font-medium"

                    >

                      + 新增變體

                    </button>

                    <button onClick={deleteCurrentVariant} className="px-2.5 py-1 rounded-lg border border-stone-200 text-stone-500 hover:text-rose-600 hover:border-rose-200 text-xs font-medium">

                      移除此變體

                    </button>

                  </div>

                </div>



                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">

                  <div>

                    <label className="block text-[11px] font-medium text-stone-500 mb-1">變體標籤 (修改此欄即改上方分頁名稱)</label>

                    <input value={currentVar.variant_label} onChange={(e) => updateCurrentVar({ variant_label: e.target.value })} className="w-full text-xs font-semibold border border-stone-200 rounded-lg px-2.5 py-1.5" placeholder="變體標籤" />

                  </div>

                  <div>

                    <label className="block text-[11px] font-medium text-stone-500 mb-1">切割形狀 (Cut)</label>

                    <input value={currentVar.cut || ''} onChange={(e) => updateCurrentVar({ cut: e.target.value })} className="w-full text-xs border border-stone-200 rounded-lg px-2.5 py-1.5" placeholder="切割形狀" />

                  </div>

                  <div>

                    <label className="block text-[11px] font-medium text-stone-500 mb-1">鑲嵌工藝 (Setting)</label>

                    <input value={currentVar.setting_style || ''} onChange={(e) => updateCurrentVar({ setting_style: e.target.value })} className="w-full text-xs border border-stone-200 rounded-lg px-2.5 py-1.5" placeholder="鑲嵌工藝" />

                  </div>

                </div>



                {/* 鑽石明細 */}

                <div className="bg-stone-50/80 rounded-xl border border-stone-200/80 p-3.5 space-y-3">

                  <div className="flex items-center justify-between">

                    <h3 className="text-xs font-bold text-stone-800 flex items-center gap-1.5">

                      <Sparkles className="w-3.5 h-3.5 text-amber-700" /> 鑽石明細 (免打斜線，自動計總鑽石價值)

                    </h3>

                    <button onClick={addStoneRow} className="px-2.5 py-1 rounded-md bg-white border border-stone-200 text-xs font-medium text-stone-700 hover:bg-stone-100">

                      + 加石種

                    </button>

                  </div>

                  <div className="overflow-x-auto">

                    <table className="w-full text-xs">

                      <thead>

                        <tr className="text-stone-500 border-b border-stone-200 text-left">

                          <th className="pb-1.5 font-medium">角色/備註</th>

                          <th className="pb-1.5 font-medium w-20">粒數</th>

                          <th className="pb-1.5 font-medium w-24">單顆卡重 (ct)</th>

                          <th className="pb-1.5 font-medium w-24">總重量 (ct)</th>

                          <th className="pb-1.5 font-medium w-28">每卡價錢 ($/ct)</th>

                          <th className="pb-1.5 font-medium text-right w-24">小計價值</th>

                          <th className="pb-1.5 w-8"></th>

                        </tr>

                      </thead>

                      <tbody className="divide-y divide-stone-200/60">

                        {(currentVar.stones || []).map((st, idx) => (

                          <tr key={idx}>

                            <td className="py-1.5 pr-2"><input value={st.role || ''} onChange={(e) => updateStoneRow(idx, 'role', e.target.value)} className="w-full bg-white border border-stone-200 rounded px-2 py-1 text-xs" placeholder="主鑽/副鑽" /></td>

                            <td className="py-1.5 pr-2"><input type="number" min="0" value={st.qty} onFocus={selectOnZeroFocus} onChange={(e) => updateStoneRow(idx, 'qty', stripLeadingZeros(e))} className="w-full bg-white border border-stone-200 rounded px-2 py-1 text-xs text-right" /></td>

                            <td className="py-1.5 pr-2"><input type="number" step="0.001" min="0" value={st.caratEach} onFocus={selectOnZeroFocus} onChange={(e) => updateStoneRow(idx, 'caratEach', stripLeadingZeros(e))} className="w-full bg-white border border-stone-200 rounded px-2 py-1 text-xs text-right" /></td>

                            <td className="py-1.5 pr-2">

                              <input

                                type="number"

                                step="0.001"

                                min="0"

                                title="預設為粒數×單顆卡重；直接輸入可手動覆寫總重量"

                                value={st.totalCarat !== undefined && st.totalCarat !== null && st.totalCarat !== '' ? st.totalCarat : Number(((Number(st.qty) || 0) * (Number(st.caratEach) || 0)).toFixed(3))}

                                onFocus={selectOnZeroFocus} onChange={(e) => updateStoneRow(idx, 'totalCarat', stripLeadingZeros(e))}

                                className={`w-full border rounded px-2 py-1 text-xs text-right font-medium ${st.totalCarat !== undefined && st.totalCarat !== null && st.totalCarat !== '' ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-white border-stone-200 text-stone-800'}`}

                              />

                            </td>

                            <td className="py-1.5 pr-2"><input type="number" step="1" min="0" value={st.pricePerCt} onFocus={selectOnZeroFocus} onChange={(e) => updateStoneRow(idx, 'pricePerCt', stripLeadingZeros(e))} className="w-full bg-white border border-stone-200 rounded px-2 py-1 text-xs text-right" /></td>

                            <td className="py-1.5 pr-2 text-right font-medium text-stone-800">${Math.round(getStoneRowTotalCts(st) * (Number(st.pricePerCt) || 0)).toLocaleString()}</td>

                            <td className="py-1.5 text-right"><button onClick={() => removeStoneRow(idx)} className="text-stone-400 hover:text-rose-600 px-1">×</button></td>

                          </tr>

                        ))}

                      </tbody>

                    </table>

                  </div>

                  {metrics && (

                    <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-stone-200 text-xs">

                      <div className="flex flex-wrap gap-4">

                        <span>Size: <strong className="font-mono">{metrics.sizeStr}</strong></span>

                        <span>總粒數: <strong>{metrics.totalQty}</strong> 粒</span>

                        <span>總重: <strong>{metrics.totalCts.toFixed(2)}</strong> ctw</span>

                      </div>

                      <div>總鑽石價值: <strong className="text-amber-800 text-sm">${metrics.diamondVal.toLocaleString()}</strong></div>

                    </div>

                  )}

                </div>



                {/* 鑲嵌費 (鑲工 + 做工) + 自動售價 */}

                {metrics && (

                  <div className="space-y-3">

                    <div className="flex flex-wrap items-center justify-between gap-3 bg-stone-50 rounded-xl p-3 border border-stone-200/80">

                      <span className="text-xs text-stone-600">

                        各材質獨立計價（總成本 = 鑽石總值 <strong className="text-amber-800">${metrics.diamondVal.toLocaleString()}</strong> + 該材質鑲嵌費 + 金銀費）

                      </span>

                      <button

                        onClick={() => {

                          const en925 = isMetalEnabled(currentVar, 'enable_925');

                          const en14k = isMetalEnabled(currentVar, 'enable_14k');

                          const en18k = isMetalEnabled(currentVar, 'enable_18k');

                          const s925 = en925 ? Math.round(metrics.tc925 * 3.5) : null;

                          const s14k = en14k ? Math.round(metrics.tc14k * 2.5) : null;

                          const updates = { sell925: s925, sell14k: s14k };

                          if (!en18k) {

                            updates.sell18k = null;

                          } else if (en14k && s14k > 0) {

                            updates.sell18k = Math.round(s14k * 1.3);

                          }

                          updateCurrentVar(updates);

                          if (en18k && !en14k) {

                            notify('已按公式填入（未啟用 14K，18K 請手動輸入）');

                          } else {

                            notify('已按公式填入建議售價');

                          }

                        }}

                        className="px-3 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 text-xs font-medium"

                      >

                        按公式自動填入建議售價

                      </button>

                    </div>



                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">

                      {[

                        { label: '925 純銀', hint: 'cost × 3.5', enKey: 'enable_925', wKey: 'w925', sfKey: 'setting_fee_925', cfKey: 'craft_fee_925', sfVal: metrics.sf925, cfVal: metrics.cf925, labor: metrics.labor925, sKey: 'sell925', mc: Math.round(metrics.mc925), tc: Math.round(metrics.tc925) },

                        { label: '14K 金', hint: 'cost × 2.5', enKey: 'enable_14k', wKey: 'w14k', sfKey: 'setting_fee_14k', cfKey: 'craft_fee_14k', sfVal: metrics.sf14k, cfVal: metrics.cf14k, labor: metrics.labor14k, sKey: 'sell14k', mc: Math.round(metrics.mc14k), tc: Math.round(metrics.tc14k) },

                        { label: '18K 金', hint: '14K × 1.3', enKey: 'enable_18k', wKey: 'w18k', sfKey: 'setting_fee_18k', cfKey: 'craft_fee_18k', sfVal: metrics.sf18k, cfVal: metrics.cf18k, labor: metrics.labor18k, sKey: 'sell18k', mc: Math.round(metrics.mc18k), tc: Math.round(metrics.tc18k) }

                      ].map((m) => {

                        const enabled = isMetalEnabled(currentVar, m.enKey);

                        return (

                        <div key={m.label} className={`rounded-xl border border-stone-200 p-3 space-y-2 text-xs transition-opacity ${enabled ? 'bg-stone-50/40' : 'bg-stone-100/80 opacity-50'}`}>

                          <div className="flex items-center justify-between gap-2 pb-1 border-b border-stone-200/70">

                            <div>

                              <span className="font-bold">{m.label}</span>

                              <span className="text-[11px] text-stone-400 ml-1.5">{m.hint}</span>

                            </div>

                            <label className="flex items-center gap-1 cursor-pointer select-none text-[11px] font-medium text-stone-700">

                              <input

                                type="checkbox"

                                checked={enabled}

                                onChange={(e) => {

                                  const checked = e.target.checked;

                                  updateCurrentVar({

                                    [m.enKey]: checked,

                                    [m.sKey]: checked ? (currentVar[m.sKey] ?? 0) : null

                                  });

                                }}

                                className="rounded border-stone-300 text-amber-700 focus:ring-amber-600"

                              />

                              上架此材質

                            </label>

                          </div>

                          <div className="flex justify-between items-center">

                            <span className="text-stone-500">金重 (g)</span>

                            <input type="number" step="0.001" disabled={!enabled} value={currentVar[m.wKey]} onFocus={selectOnZeroFocus} onChange={(e) => updateCurrentVar({ [m.wKey]: Number(stripLeadingZeros(e)) || 0 })} className="w-20 bg-white border border-stone-200 rounded px-2 py-1 text-right disabled:bg-stone-100" />

                          </div>

                          <div className="flex justify-between">

                            <span className="text-stone-500">金銀費 (金重×金價)</span>

                            <span className="font-medium text-stone-700">${Number(m.mc).toLocaleString()}</span>

                          </div>

                          <div className="flex justify-between items-center">

                            <span className="text-stone-500">鑲工價錢 ($)</span>

                            <input type="number" step="1" disabled={!enabled} value={m.sfVal} onFocus={selectOnZeroFocus} onChange={(e) => updateCurrentVar({ [m.sfKey]: Number(stripLeadingZeros(e)) || 0 })} className="w-20 bg-white border border-stone-200 rounded px-2 py-1 text-right disabled:bg-stone-100" />

                          </div>

                          <div className="flex justify-between items-center">

                            <span className="text-stone-500">做工價錢 ($)</span>

                            <input type="number" step="1" disabled={!enabled} value={m.cfVal} onFocus={selectOnZeroFocus} onChange={(e) => updateCurrentVar({ [m.cfKey]: Number(stripLeadingZeros(e)) || 0 })} className="w-20 bg-white border border-stone-200 rounded px-2 py-1 text-right disabled:bg-stone-100" />

                          </div>

                          <div className="flex justify-between text-stone-500">

                            <span>鑲嵌費合計</span>

                            <span className="font-medium text-stone-700">${Number(m.labor).toLocaleString()}</span>

                          </div>

                          <div className="flex justify-between pt-1 border-t border-stone-200/70">

                            <span className="text-stone-600 font-medium">總成本 (鑽+鑲嵌+金銀)</span>

                            <span className="font-semibold text-stone-900">${Number(m.tc).toLocaleString()}</span>

                          </div>

                          <div className="flex justify-between items-center pt-1 border-t border-stone-200">

                            <span className="font-semibold">Selling ($)</span>

                            <input

                              type="number"

                              step="10"

                              disabled={!enabled}

                              placeholder={enabled ? '0' : '未上架'}

                              value={enabled ? (currentVar[m.sKey] ?? '') : ''}

                              onFocus={selectOnZeroFocus} onChange={(e) => { const v = stripLeadingZeros(e); updateCurrentVar({ [m.sKey]: v === '' ? null : Number(v) }); }}

                              className="w-24 bg-white border border-amber-300 rounded px-2 py-1 text-right font-bold disabled:bg-stone-100 disabled:border-stone-200 disabled:text-stone-400"

                            />

                          </div>

                        </div>

                        );

                      })}

                    </div>

                  </div>

                )}



                <div>

                  <div className="flex justify-between items-center mb-1.5">

                    <label className="text-xs font-bold">Specification (產品詳細規格)</label>

                    <button onClick={() => updateCurrentVar({ specification: buildSpecTemplate(currentSku, currentVar, rates) })} className="px-2.5 py-1 rounded-lg bg-stone-100 text-xs font-medium flex items-center gap-1">

                      <Wand2 className="w-3.5 h-3.5" /> 生成中英規格

                    </button>

                  </div>

                  <textarea rows={6} value={currentVar.specification || buildSpecTemplate(currentSku, currentVar, rates)} onChange={(e) => updateCurrentVar({ specification: e.target.value })} className="w-full text-xs font-mono border border-stone-200 rounded-xl p-3" />

                </div>

              </div>

            </div>

          </div>

        )}



        {tab === 'export' && (

          <div className="space-y-5">

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">

              <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">

                <h3 className="text-sm font-bold flex items-center gap-2"><FileSpreadsheet className="w-4 h-4 text-emerald-700" /> 完整備份 CSV (31 欄)</h3>

                <button

                  onClick={() => {

                    const headers = ['Onshelf', 'Type', 'Photo', 'LA SKU Number', 'AD Number', '中文品名', '商品描述', 'Specification', '鑽石Size', '總粒數', '鑽石重量 (cts)', '每卡價錢', '總鑽石價值', '鑲工價錢', '做工價錢', '925重 (g)', '925價 (市價)', '925成本', '925 總成本', '925 Selling', '14K重 (g)', '14K價 (市價)', '14K成本', '14K 總成本', '14K Selling', '18K重', '18K價 (市價)', '18K成本', '18K 總成本', '18K Selling', 'Remarks'];

                    const rows = [headers.map(csvEscape).join(',')];

                    skus.forEach((s) => {

                      (s.sku_variants || []).forEach((v, idx) => {

                        const m = calcVariantMetrics(v, rates);

                        const perCtStr = (v.stones || []).map((st) => st.pricePerCt).join('/');

                        rows.push([

                          s.onshelf, s.type, idx === 0 ? s.photo_filename : 'Same', s.sku_code, s.ad_number || '',

                          idx === 0 ? s.name_zh : 'Same', idx === 0 ? s.description : 'Same',

                          v.specification || buildSpecTemplate(s, v, rates),

                          m.sizeStr, m.totalQty, m.totalCts, perCtStr, m.diamondVal, `925:${m.sf925}/14K:${m.sf14k}/18K:${m.sf18k}`, `925:${m.cf925}/14K:${m.cf14k}/18K:${m.cf18k}`,

                          v.w925, rates.rate925, Math.round(m.mc925), Math.round(m.tc925), v.sell925,

                          v.w14k, rates.rate14k, Math.round(m.mc14k), Math.round(m.tc14k), v.sell14k,

                          v.w18k, rates.rate18k, Math.round(m.mc18k), Math.round(m.tc18k), v.sell18k,

                          idx === 0 ? (s.remarks || '') : ''

                        ].map(csvEscape).join(','));

                      });

                    });

                    downloadFile('lunico_amore_sku_full_backup.csv', '\uFEFF' + rows.join('\n'), 'text/csv;charset=utf-8;');

                    notify('已下載完整 31 欄 CSV');

                  }}

                  className="w-full py-2 rounded-xl bg-stone-900 text-white text-xs font-medium"

                >

                  下載完整 31 欄 CSV

                </button>

              </div>



              <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">

                <h3 className="text-sm font-bold flex items-center gap-2"><ShoppingBag className="w-4 h-4 text-amber-700" /> Boutir (掌舖) 上架專用 CSV</h3>

                <button

                  onClick={() => {

                    const rows = ['Handle_SKU,Variant_SKU,Product_Name_ZH,Category,Variant_Carat,Metal_Option,Price_HKD,Description,Specification,Photo_Filename'];

                    skus.filter((s) => grokStatusFilter === 'ALL' || s.onshelf === grokStatusFilter).forEach((s) => {

                      (s.sku_variants || []).forEach((v) => {

                        const ctsCode = String(Math.round(calcVariantMetrics(v, rates).totalCts * 100)).padStart(3, '0');

                        [['925', '925純銀', v.sell925, isMetalEnabled(v, 'enable_925')], ['14', '14K金', v.sell14k, isMetalEnabled(v, 'enable_14k')], ['18', '18K金', v.sell18k, isMetalEnabled(v, 'enable_18k')]].forEach(([code, label, price, isEn]) => {

                          if (!isEn || !price) return;

                          rows.push([s.sku_code, `${s.sku_code}-${ctsCode}-${code}`, s.name_zh, s.type, v.variant_label, label, price, s.description, v.specification || buildSpecTemplate(s, v, rates), s.photo_filename].map(csvEscape).join(','));

                        });

                      });

                    });

                    downloadFile('lunico_amore_boutir_import.csv', '\uFEFF' + rows.join('\n'), 'text/csv;charset=utf-8;');

                    notify('已下載 Boutir CSV');

                  }}

                  className="w-full py-2 rounded-xl gold-gradient text-white text-xs font-medium"

                >

                  下載 Boutir 上架 CSV

                </button>

              </div>



              <div className="bg-white rounded-2xl border border-stone-200 p-5 space-y-3">

                <h3 className="text-sm font-bold flex items-center gap-2"><Bot className="w-4 h-4 text-indigo-600" /> Grok Bot 安全公開 JSON</h3>

                <button

                  onClick={() => {

                    navigator.clipboard?.writeText(JSON.stringify(grokPayload, null, 2));

                    notify('已複製 Grok 安全 JSON');

                  }}

                  className="w-full py-2 rounded-xl bg-indigo-600 text-white text-xs font-medium"

                >

                  複製 Grok JSON

                </button>

              </div>

            </div>

            <div className="bg-white rounded-2xl border border-stone-200 overflow-hidden">

              <div className="px-5 py-3 border-b border-stone-200 flex justify-between items-center bg-stone-50">

                <span className="text-xs font-bold">Grok Bot Feed 預覽 (/api/public-skus)</span>

                <select value={grokStatusFilter} onChange={(e) => setGrokStatusFilter(e.target.value)} className="text-xs bg-white border border-stone-200 rounded-lg px-2.5 py-1">

                  <option value="P">只輸出 待上架 (P)</option>

                  <option value="Y">只輸出 已上架 (Y)</option>

                  <option value="ALL">全部狀態</option>

                </select>

              </div>

              <pre className="p-4 text-xs font-mono bg-stone-950 text-emerald-300 overflow-x-auto max-h-[420px]">{JSON.stringify(grokPayload, null, 2)}</pre>

            </div>

          </div>

        )}

      </main>



      {showGeminiModal && (

        <div className="fixed inset-0 z-50 bg-black/40 flex items-center justify-center p-4">

          <div className="bg-white rounded-2xl max-w-lg w-full p-5 space-y-3">

            <h3 className="text-sm font-bold">匯入 Gemini 生成的 SKU (方案 A)</h3>

            <textarea rows={7} value={geminiJsonText} onChange={(e) => setGeminiJsonText(e.target.value)} className="w-full text-xs font-mono border border-stone-200 rounded-xl p-3" placeholder='{"skuCode":"LGR-1009","type":"Ring","nameZh":"...","description":"...","photoUrl":"https://..."}' />

            <div className="flex justify-end gap-2">

              <button onClick={() => setShowGeminiModal(false)} className="px-3 py-1.5 rounded-lg border border-stone-200 text-xs">取消</button>

              <button onClick={handleGeminiImport} className="px-4 py-1.5 rounded-lg gold-gradient text-white text-xs font-medium">匯入</button>

            </div>

          </div>

        </div>

      )}



      {toast && (

        <div className="fixed bottom-5 right-5 z-50 bg-stone-900 text-white text-xs px-4 py-2.5 rounded-xl shadow-lg flex items-center gap-2">

          <CheckCircle2 className="w-4 h-4 text-emerald-400" />

          <span>{toast}</span>

        </div>

      )}

    </div>

  );

}

