const scenarios = [
  {
    id: 'dry', label: 'ถนนแห้งปกติ', maxDepthCm: 0, status: 'normal',
    statusText: 'ปกติ · ผ่านได้ทุกช่องทาง', lanes: [0, 0, 0], speed: 48, samples: 10,
    passability: ['ผ่านได้', 'ผ่านได้', 'ผ่านได้'], history: [0, 0, 0, 0, 0, 0, 0],
  },
  {
    id: 'moderate', label: 'ท่วมเลนซ้าย', maxDepthCm: 18, status: 'warning',
    statusText: 'เสี่ยงสูง · รถเก๋งควรเลี่ยงเลนซ้าย', lanes: [18, 10, 4], speed: 22, samples: 7,
    passability: ['ควรระวัง', 'ผ่านได้', 'ควรระวัง'], history: [4, 6, 8, 12, 14, 16, 18],
  },
  {
    id: 'critical', label: 'น้ำท่วมวิกฤต', maxDepthCm: 28, status: 'critical',
    statusText: 'วิกฤต · รถเก๋ง / EV ห้ามผ่าน', lanes: [28, 21, 14], speed: 8, samples: 8,
    passability: ['ห้ามผ่าน', 'ชะลอความเร็ว', 'ห้ามผ่าน'], history: [7, 10, 13, 18, 21, 24, 28],
  },
];

const cameras = [
  { name: 'แยกอโศกมนตรี', id: 'CCTV-BKK-042', scenario: 2, x: 65, y: 62 },
  { name: 'ถ.แจ้งวัฒนะ หน้าศูนย์ราชการ', id: 'CCTV-BKK-017', scenario: 0, x: 42, y: 19 },
  { name: 'ถ.รัชดาภิเษก หน้าศาลอาญา', id: 'CCTV-BKK-036', scenario: 1, x: 60, y: 37 },
  { name: 'แยกพระราม 9', id: 'CCTV-BKK-059', scenario: 1, x: 77, y: 47 },
  { name: 'แยกสาทร', id: 'CCTV-BKK-068', scenario: 0, x: 47, y: 79 },
];

const laneNames = ['เลนซ้าย', 'เลนกลาง', 'เลนขวา'];
const tone = depth => depth > 25 ? 'critical' : depth >= 15 ? 'warning' : 'normal';
const toneLabel = { normal: 'ปกติ', warning: 'เสี่ยงสูง', critical: 'วิกฤต' };
const riskHex = { normal: '#16a34a', warning: '#ea580c', critical: '#dc2626' };

const icons = {
  logo: '<path d="M12 2.8c-2.8 4-6.8 7.7-6.8 12a6.8 6.8 0 0 0 13.6 0c0-4.3-4-8-6.8-12Z"/><path d="M8.5 14.8h7M8.5 14.8a3.5 3.5 0 0 0 7 0"/>',
  monitor: '<rect x="3" y="4" width="18" height="13" rx="2"/><path d="M8 21h8m-4-4v4"/>',
  phone: '<rect x="7" y="2" width="10" height="20" rx="2"/><path d="M11 18h2"/>',
  radar: '<path d="M4.9 19.1A10 10 0 1 1 19 5l-7 7m0 0a2 2 0 1 0 2 2m-7 1a5 5 0 1 0 5-8m8 3a10 10 0 0 1-8 12"/>',
  pin: '<path d="M20 10c0 5-8 11-8 11S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  sliders: '<path d="M4 7h8m4 0h4M4 17h4m4 0h8"/><circle cx="14" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M19 5l-1.5 1.5m-11 11L5 19"/>',
  waves: '<path d="M2 7c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 12c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2M2 17c2.5 0 2.5-2 5-2s2.5 2 5 2 2.5-2 5-2 2.5 2 5 2"/>',
  triangle: '<path d="m10.3 4-8 14a1.7 1.7 0 0 0 1.5 2.5h16.4a1.7 1.7 0 0 0 1.5-2.5l-8-14a2 2 0 0 0-3.4 0Z"/><path d="M12 9v4m0 3h.01"/>',
  video: '<rect x="2" y="5" width="14" height="14" rx="2"/><path d="m16 10 5-3v10l-5-3"/>',
  upload: '<path d="M12 16V4m-4 4 4-4 4 4M4 16v3a1 1 0 0 0 1 1h14a1 1 0 0 0 1-1v-3"/>',
  scan: '<path d="M3 8V5a2 2 0 0 1 2-2h3m8 0h3a2 2 0 0 1 2 2v3m0 8v3a2 2 0 0 1-2 2h-3m-8 0H5a2 2 0 0 1-2-2v-3m4-4h10"/>',
  speed: '<path d="M4.9 19a9 9 0 1 1 14.2 0ZM12 15l4-4"/>',
  layer: '<path d="m12 3 9 5-9 5-9-5 9-5Zm-9 9 9 5 9-5m-18 4 9 5 9-5"/>',
  car: '<path d="m5 11 2-5h10l2 5M5 17v2m14-2v2"/><rect x="3" y="11" width="18" height="6" rx="2"/><path d="M7 14h1m8 0h1"/>',
  truck: '<path d="M3 6h10v11H3zM13 10h5l3 4v3h-8"/><circle cx="7" cy="18" r="2"/><circle cx="17" cy="18" r="2"/>',
  bike: '<circle cx="5" cy="17" r="3"/><circle cx="19" cy="17" r="3"/><path d="m5 17 5-7h4l5 7m-4-7-2-4h3M7 10h3"/>',
  bell: '<path d="M18 8a6 6 0 0 0-12 0c0 6-3 7-3 9h18c0-2-3-3-3-9m-8 12a2 2 0 0 0 4 0"/>',
  send: '<path d="m22 2-7 20-4-9-9-4 20-7Zm0 0L11 13"/>',
  check: '<path d="m5 12 4 4L19 6"/>',
  x: '<path d="m6 6 12 12M6 18 18 6"/>',
  map: '<path d="m3 6 6-3 6 3 6-3v15l-6 3-6-3-6 3V6Zm6-3v15m6-12v15"/>',
  chart: '<path d="M3 3v18h18M7 15l4-5 4 2 5-6"/>',
  signal: '<path d="M3 18v-2m5 2v-5m5 5v-8m5 8V6"/>',
  route: '<circle cx="6" cy="18" r="3"/><circle cx="18" cy="6" r="3"/><path d="M9 18h7a3 3 0 1 0 0-6H8a3 3 0 0 1 0-6h7"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  reset: '<path d="M3 11a9 9 0 1 1 2 7M3 6v5h5"/>',
};
const icon = name => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + icons[name] + '</svg>';
const thailandClock = new Intl.DateTimeFormat('th-TH', { timeZone: 'Asia/Bangkok', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });
const formatTime = time => thailandClock.format(time);
