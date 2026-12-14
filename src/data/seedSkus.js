export const INITIAL_RATES = { rate925: 10.05, rate14k: 534.11, rate18k: 684.75 };

export const INITIAL_SKUS = [
  {
    skuCode: 'LGR-1001',
    onshelf: 'Y',
    type: 'Ring',
    adNumber: '',
    photoFilename: 'LGR-1001-1.jpg',
    photoUrl: '',
    nameZh: '「星漩」扭臂六爪培育鑽石戒指',
    description: '精選高火彩圓形明亮式切割培育鑽石，以經典六爪皇冠鑲嵌搭配流線型雕塑感扭臂戒環，折射璀璨光芒。設計簡約優雅且具立體層次，無論作為求婚鑽戒、週年紀念禮物或日常輕奢佩戴，皆盡顯獨立自信魅力。',
    remarks: '已上架 1克拉+14K 嘅 SKU 係 LWR-1001-100-14（typo，應為 LGR-1001-100-14），按指示未改。',
    variants: [
      {
        variant_label: '1.00ct',
        cut: '圓形明亮式切割 (Round Brilliant Cut)',
        setting_style: '經典六爪皇冠鑲嵌搭配扭臂戒環 (6-Prong Crown & Twist Band)',
        stones: [{ role: '主鑽', qty: 1, caratEach: 1.0, pricePerCt: 686 }],
        setting_fee: 80, craft_fee: 250,
        w925: 2, w14k: 2.5, w18k: 3,
        sell925: 3500, sell14k: 7800, sell18k: 9800,
        specification: ''
      },
      {
        variant_label: '1.50ct',
        cut: '圓形明亮式切割 (Round Brilliant Cut)',
        setting_style: '經典六爪皇冠鑲嵌搭配扭臂戒環 (6-Prong Crown & Twist Band)',
        stones: [{ role: '主鑽', qty: 1, caratEach: 1.5, pricePerCt: 897 }],
        setting_fee: 120, craft_fee: 250,
        w925: 2.9, w14k: 3.625, w18k: 4.35,
        sell925: 5500, sell14k: 9880, sell18k: 13800,
        specification: ''
      }
    ]
  },
  {
    skuCode: 'LGR-1002',
    onshelf: 'Y',
    type: 'Ring',
    adNumber: '',
    photoFilename: 'LGR-1002-1.jpg',
    photoUrl: '',
    nameZh: '「星環交織」80份 四爪光環扭臂培育鑽石戒指',
    description: '主石採用高火彩圓形明亮式切割培育鑽石，配以經典四爪鑲嵌及密鑲圓形光環，結合交織扭臂碎鑽戒環，視覺上更顯主鑽碩大璀璨。無論作為求婚鑽戒、週年紀念禮物或日常輕奢佩戴，皆盡展優雅高貴氣質。',
    remarks: '',
    variants: [
      {
        variant_label: '0.80ct + Halo',
        cut: '圓形明亮式切割 (Round Brilliant Cut)',
        setting_style: '經典四爪鑲嵌配密鑲光環及交織扭臂戒環 (4-Prong Halo & Pavé Twist Band)',
        stones: [
          { role: '主鑽', qty: 1, caratEach: 0.8, pricePerCt: 429 },
          { role: '副鑽', qty: 44, caratEach: 0.01, pricePerCt: 356 }
        ],
        setting_fee: 182, craft_fee: 300,
        w925: 3.6, w14k: 4.5, w18k: 5.4,
        sell925: 4500, sell14k: 10880, sell18k: 14800,
        specification: ''
      }
    ]
  },
  {
    skuCode: 'LGP-1001',
    onshelf: 'Y',
    type: 'Pendant',
    adNumber: '',
    photoFilename: 'LGP-1001-1.jpg',
    photoUrl: '',
    nameZh: '「心語雙韻」梨形配心形切割培育鑽石吊墜(不包頸錬)',
    description: '以精巧爪鑲工藝將優雅水滴形梨形切割培育鑽石與靈動心形切割主石上下相連，無邊框設計盡顯極致通透火彩與立體層次。可簡約細緻地襯托鎖骨線條，無論日常輕奢佩戴、約會造型或作為週年紀念及浪漫送禮，皆能展現低調而不失焦點的迷人光澤。',
    remarks: '',
    variants: [
      {
        variant_label: '1.50ctw',
        cut: '梨形切割配心形切割 (Pear & Heart Cut)',
        setting_style: '精巧無邊框爪鑲雙石吊墜 (Borderless Prong-Set Two-Stone Pendant)',
        stones: [
          { role: '主鑽', qty: 1, caratEach: 1.0, pricePerCt: 750 },
          { role: '副鑽', qty: 1, caratEach: 0.5, pricePerCt: 273 }
        ],
        setting_fee: 120, craft_fee: 250,
        w925: 1.8, w14k: 2.25, w18k: 2.7,
        sell925: 4200, sell14k: 8800, sell18k: 11880,
        specification: ''
      }
    ]
  }
];
