export const STORAGE_KEY = 'agrisetu_marketplace_state_v1';

export const CROP_EMOJIS = {
  Grains: '🌾',
  Vegetables: '🧅',
  Fruits: '🥭',
  Spices: '🌶️',
  Oilseeds: '🫘'
};

export const INITIAL_LOTS = [
  {
    id: 'LOT-101',
    crop: 'Sharbati Wheat (MP-306)',
    category: 'Grains',
    emoji: '🌾',
    farmer: 'Rameshwar Patel',
    farmerLocation: 'Sehore, Madhya Pradesh',
    isMine: true,
    quantityQ: 45,
    grade: 'Grade A+ (Export)',
    moisture: '10.8% moisture • Protein 12.6% • Zero foreign matter',
    expectedPrice: 2800,
    aiFairRange: [2920, 3150],
    aiNote: 'Strong mill & export demand in Indore/Mumbai corridor. Holding for bids above ₹3,020 recommended.',
    status: 'LIVE',
    endsInMinutes: 195,
    history: [2800, 2840, 2890, 2930, 2970, 3040],
    bids: [
      { id: 'B-1', buyer: 'ITC e-Choupal Direct', rating: '4.9★', terms: 'Instant UPI • Pickup 24h', price: 3040, time: '2m ago' },
      { id: 'B-2', buyer: 'Britannia Millers', rating: '4.8★', terms: 'Bank Escrow • Pickup 48h', price: 2990, time: '9m ago' },
      { id: 'B-3', buyer: 'Reliance Retail Agro', rating: '4.9★', terms: 'Same-day RTGS • Pickup 24h', price: 2950, time: '18m ago' },
      { id: 'B-4', buyer: 'Bhopal Flour Co-op', rating: '4.6★', terms: 'NEFT 24h • Pickup 72h', price: 2880, time: '34m ago' }
    ]
  },
  {
    id: 'LOT-102',
    crop: 'Basmati Rice 1121 Steam',
    category: 'Grains',
    emoji: '🍚',
    farmer: 'Gurpreet Singh',
    farmerLocation: 'Karnal, Haryana',
    isMine: false,
    quantityQ: 80,
    grade: 'Grade A+ (Export)',
    moisture: '11.4% moisture • 8.3mm extra-long grain',
    expectedPrice: 4300,
    aiFairRange: [4480, 4790],
    aiNote: 'Gulf export orders surged +9% this week. Expect competitive bids up to ₹4,750/qtl.',
    status: 'LIVE',
    endsInMinutes: 140,
    history: [4300, 4380, 4420, 4510, 4590, 4640],
    bids: [
      { id: 'B-21', buyer: 'KRBL India Gate Direct', rating: '4.9★', terms: 'Instant Escrow • Own Fleet', price: 4640, time: '1m ago' },
      { id: 'B-22', buyer: 'LT Foods (Daawat)', rating: '4.8★', terms: 'Instant UPI/RTGS', price: 4590, time: '6m ago' },
      { id: 'B-23', buyer: 'Dubai Gulf Agri Imports', rating: '4.7★', terms: 'LC Verified • 48h', price: 4510, time: '22m ago' }
    ]
  },
  {
    id: 'LOT-103',
    crop: 'Nashik Red Onion (Rabi)',
    category: 'Vegetables',
    emoji: '🧅',
    farmer: 'Sunita Deshmukh',
    farmerLocation: 'Lasalgaon, Maharashtra',
    isMine: false,
    quantityQ: 60,
    grade: 'Grade A',
    moisture: 'Dry cured • 55mm+ uniform bulb size',
    expectedPrice: 2100,
    aiFairRange: [2240, 2480],
    aiNote: 'Metro retail inventories low in Pune & Bengaluru. High probability of +7% bid escalation.',
    status: 'LIVE',
    endsInMinutes: 75,
    history: [2100, 2150, 2220, 2260, 2310, 2360],
    bids: [
      { id: 'B-31', buyer: 'BigBasket Direct Farm', rating: '4.9★', terms: 'Instant UPI • Crate Pickup', price: 2360, time: '3m ago' },
      { id: 'B-32', buyer: 'Zepto Fresh Procurement', rating: '4.8★', terms: 'Same-day IMPS', price: 2310, time: '11m ago' },
      { id: 'B-33', buyer: 'Metro Cash & Carry', rating: '4.7★', terms: '24h RTGS', price: 2240, time: '25m ago' }
    ]
  },
  {
    id: 'LOT-104',
    crop: 'Salem Turmeric Fingers',
    category: 'Spices',
    emoji: '🧡',
    farmer: 'Muruganathan K.',
    farmerLocation: 'Erode, Tamil Nadu',
    isMine: false,
    quantityQ: 28,
    grade: 'Grade A (Organic)',
    moisture: 'Curcumin 4.8% • Sun-dried & polished',
    expectedPrice: 13800,
    aiFairRange: [14200, 15100],
    aiNote: 'High curcumin organic lots command 11% premium over Erode local spot mandi.',
    status: 'LIVE',
    endsInMinutes: 310,
    history: [13800, 14050, 14200, 14450, 14650],
    bids: [
      { id: 'B-41', buyer: 'Everest Spices Direct', rating: '4.9★', terms: 'Instant RTGS • Lab Tested', price: 14650, time: '5m ago' },
      { id: 'B-42', buyer: 'Organic India Sourcing', rating: '4.9★', terms: 'Instant UPI • Organic Bonus', price: 14450, time: '19m ago' }
    ]
  },
  {
    id: 'LOT-105',
    crop: 'Guntur Sannam Chilli (S4)',
    category: 'Spices',
    emoji: '🌶️',
    farmer: 'Venkateswara Rao',
    farmerLocation: 'Guntur, Andhra Pradesh',
    isMine: false,
    quantityQ: 32,
    grade: 'Grade A+ (Export)',
    moisture: '9.5% moisture • High ASTA color 78',
    expectedPrice: 17500,
    aiFairRange: [18100, 19200],
    aiNote: 'Southeast Asian spice buyers actively bidding; reserve met +6.8% above benchmark.',
    status: 'LIVE',
    endsInMinutes: 230,
    history: [17500, 17800, 18150, 18400, 18700],
    bids: [
      { id: 'B-51', buyer: 'MDH Spice Procurement', rating: '4.8★', terms: '24h RTGS • Cold Storage', price: 18700, time: '4m ago' },
      { id: 'B-52', buyer: 'Synthite Oleoresins', rating: '4.9★', terms: 'Instant Escrow', price: 18400, time: '16m ago' }
    ]
  },
  {
    id: 'LOT-106',
    crop: 'Ratnagiri Alphonso Mango',
    category: 'Fruits',
    emoji: '🥭',
    farmer: 'Prakash Sawant',
    farmerLocation: 'Ratnagiri, Maharashtra',
    isMine: false,
    quantityQ: 18,
    grade: 'Grade A+ (Export)',
    moisture: 'GI Tagged • Carbide-free natural ripening',
    expectedPrice: 8200,
    aiFairRange: [8600, 9400],
    aiNote: 'GI-certified premium Alphonso seeing sharp weekend demand in Mumbai & Delhi NCR.',
    status: 'LIVE',
    endsInMinutes: 95,
    history: [8200, 8400, 8650, 8850, 9050],
    bids: [
      { id: 'B-61', buyer: 'Nature’s Basket Direct', rating: '4.9★', terms: 'Instant UPI • Reefer Van', price: 9050, time: '3m ago' },
      { id: 'B-62', buyer: 'Blinkit Farm Fresh', rating: '4.8★', terms: 'Same-day IMPS', price: 8850, time: '14m ago' }
    ]
  },
  {
    id: 'LOT-107',
    crop: 'Yellow Soybean (JS-9560)',
    category: 'Oilseeds',
    emoji: '🫘',
    farmer: 'Rameshwar Patel',
    farmerLocation: 'Sehore, Madhya Pradesh',
    isMine: true,
    quantityQ: 50,
    grade: 'Grade A',
    moisture: '10.2% moisture • Oil content 19.8%',
    expectedPrice: 4650,
    aiFairRange: [4780, 5020],
    aiNote: 'Soymeal export uptick lifting crusher bids across Malwa belt.',
    status: 'LIVE',
    endsInMinutes: 260,
    history: [4650, 4700, 4760, 4810, 4890],
    bids: [
      { id: 'B-71', buyer: 'Patanjali Foods Crusher', rating: '4.8★', terms: 'Instant RTGS • Direct Mill', price: 4890, time: '7m ago' },
      { id: 'B-72', buyer: 'Ruchi Soya Direct', rating: '4.7★', terms: '24h NEFT', price: 4810, time: '28m ago' }
    ]
  }
];

export const FORECAST_DATASETS = {
  'Sharbati Wheat': {
    crop: 'Sharbati Wheat (MP-306)',
    currentSpot: 2680,
    exchangeAvg: 3040,
    projectedPeak: 3180,
    signal: 'HOLD 4 DAYS (+4.6% Upside)',
    confidence: '91%',
    demandTrend: 'Surging (+18% Mill Restocking)',
    historyDays: ['D-10', 'D-8', 'D-6', 'D-4', 'D-2', 'Today', 'D+2', 'D+4', 'D+7', 'D+10', 'D+14'],
    prices: [2690, 2720, 2760, 2810, 2910, 3040, 3090, 3180, 3150, 3110, 3080],
    splitIndex: 5,
    hotspots: [
      { region: 'Indore & Malwa Mills, MP', demand: 'Very High', price: 3120 },
      { region: 'Navi Mumbai Export Hub, MH', demand: 'High', price: 3180 },
      { region: 'Delhi NCR Flour Buyers', demand: 'Steady', price: 3040 }
    ]
  },
  'Basmati Rice 1121': {
    crop: 'Basmati Rice 1121 Steam',
    currentSpot: 4210,
    exchangeAvg: 4640,
    projectedPeak: 4860,
    signal: 'HOLD 5 DAYS (+4.7% Upside)',
    confidence: '89%',
    demandTrend: 'High Export Pull (Middle East)',
    historyDays: ['D-10', 'D-8', 'D-6', 'D-4', 'D-2', 'Today', 'D+2', 'D+4', 'D+7', 'D+10', 'D+14'],
    prices: [4180, 4240, 4310, 4420, 4530, 4640, 4720, 4860, 4830, 4790, 4760],
    splitIndex: 5,
    hotspots: [
      { region: 'Kandla Port Export Desk, GJ', demand: 'Very High', price: 4860 },
      { region: 'Karnal-Panipat Rice Cluster, HR', demand: 'High', price: 4690 },
      { region: 'Amritsar Premium Retail, PB', demand: 'Steady', price: 4580 }
    ]
  },
  'Nashik Red Onion': {
    crop: 'Nashik Red Onion (Rabi)',
    currentSpot: 1980,
    exchangeAvg: 2360,
    projectedPeak: 2540,
    signal: 'SELL WINDOW: 2–3 DAYS (+7.6%)',
    confidence: '87%',
    demandTrend: 'Metro Deficit + Cold Chain Demand',
    historyDays: ['D-10', 'D-8', 'D-6', 'D-4', 'D-2', 'Today', 'D+2', 'D+4', 'D+7', 'D+10', 'D+14'],
    prices: [1940, 1990, 2060, 2140, 2250, 2360, 2490, 2540, 2450, 2340, 2280],
    splitIndex: 5,
    hotspots: [
      { region: 'Bengaluru Quick-Commerce Hub', demand: 'Very High', price: 2540 },
      { region: 'Mumbai-Pune Retail Corridor', demand: 'High', price: 2460 },
      { region: 'Chennai Direct Wholesale', demand: 'High', price: 2420 }
    ]
  },
  'Salem Turmeric': {
    crop: 'Salem Turmeric Fingers',
    currentSpot: 13100,
    exchangeAvg: 14650,
    projectedPeak: 15250,
    signal: 'COMPETITIVE PEAK NOW (Sell High)',
    confidence: '93%',
    demandTrend: 'Pharma & Spice Extraction Surge',
    historyDays: ['D-10', 'D-8', 'D-6', 'D-4', 'D-2', 'Today', 'D+2', 'D+4', 'D+7', 'D+10', 'D+14'],
    prices: [13200, 13450, 13700, 14050, 14350, 14650, 14950, 15250, 15180, 14980, 14900],
    splitIndex: 5,
    hotspots: [
      { region: 'Kochi Spice Extraction Cluster, KL', demand: 'Very High', price: 15250 },
      { region: 'Erode Organic Export Desk, TN', demand: 'High', price: 14900 },
      { region: 'Hyderabad Masala Processors, TS', demand: 'Steady', price: 14650 }
    ]
  }
};

export const AGRIMART_ITEMS = [
  {
    id: 'MART-1',
    sponsor: 'IFFCO Nano Partner Deal',
    category: 'Fertilizers',
    title: 'IFFCO Nano Urea + Bio-NPK Combo (4L Pack)',
    desc: 'High-efficiency foliar crop nutrition reducing input cost by 30%.',
    mrp: 1450,
    dealPrice: 890,
    pointsCost: 250,
    discountPct: 39
  },
  {
    id: 'MART-2',
    sponsor: 'Jain Irrigation Sponsored',
    category: 'Tools',
    title: 'Solar Drip Irrigation Starter Kit (1 Acre)',
    desc: 'Saves 55% water with pressure-compensated emitters & inline filter.',
    mrp: 18500,
    dealPrice: 12950,
    pointsCost: 600,
    discountPct: 30
  },
  {
    id: 'MART-3',
    sponsor: 'Mahyco Certified Seeds',
    category: 'Seeds',
    title: 'Drought-Tolerant Hybrid Wheat & Pulse Seed Bundle (50 kg)',
    desc: 'High germination (94%+) certified foundation seed pack.',
    mrp: 3600,
    dealPrice: 2340,
    pointsCost: 300,
    discountPct: 35
  },
  {
    id: 'MART-4',
    sponsor: 'Mahindra Agri Solutions',
    category: 'Equipment',
    title: '16L Solar + Battery Knapsack Power Sprayer',
    desc: 'Dual-pump brass nozzle sprayer with 8-hour lithium battery backup.',
    mrp: 4800,
    dealPrice: 3120,
    pointsCost: 400,
    discountPct: 35
  },
  {
    id: 'MART-5',
    sponsor: 'AgriSense Soil Tech',
    category: 'Tools',
    title: 'Digital NPK + pH & Moisture Soil Testing Meter',
    desc: 'Instant 6-parameter soil diagnostics with mobile guide.',
    mrp: 2900,
    dealPrice: 1650,
    pointsCost: 350,
    discountPct: 43
  },
  {
    id: 'MART-6',
    sponsor: 'UPL Sustainable Inputs',
    category: 'Fertilizers',
    title: 'Trichoderma Organic Root Shield & Bio-Booster (5 kg)',
    desc: 'Protects crops from soil-borne wilt and boosts root yield.',
    mrp: 1800,
    dealPrice: 1120,
    pointsCost: 200,
    discountPct: 38
  }
];

export const DEFAULT_STATE = {
  language: 'en',
  role: 'farmer',
  liveSim: true,
  selectedLotId: 'LOT-101',
  selectedForecastCrop: 'Sharbati Wheat',
  profile: {
    name: 'Rameshwar Patel',
    phone: '+91 98260-44120 (ramesh@upi)',
    district: 'Sehore, Madhya Pradesh',
    acreage: '8.5 Acres • Malwa Kisan FPO',
    verified: true
  },
  points: 1250,
  ledger: [
    { id: 'L-1', label: 'Verified Kisan Profile & UPI Setup', delta: 150, date: 'Today, 10:15 AM' },
    { id: 'L-2', label: 'Published Sharbati Wheat (LOT-101)', delta: 100, date: 'Today, 10:42 AM' },
    { id: 'L-3', label: 'Transparent Direct Sale Bonus (Chana Dal)', delta: 250, date: 'Yesterday' },
    { id: 'L-4', label: 'On-Time Farm Dispatch 5★ Rating', delta: 750, date: 'Last Week' }
  ],
  vouchers: [],
  notifications: [
    { id: 'N-1', text: 'New highest bid ₹3,040/qtl on Sharbati Wheat by ITC e-Choupal Direct.', time: '2m ago', unread: true },
    { id: 'N-2', text: 'AI Alert: Nashik Onion demand spiking +7.6% in Bengaluru corridor.', time: '14m ago', unread: true },
    { id: 'N-3', text: 'You earned +100 AgriCredits for publishing Yellow Soybean (LOT-107).', time: '1h ago', unread: true }
  ],
  lots: INITIAL_LOTS
};
