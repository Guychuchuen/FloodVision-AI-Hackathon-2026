const byId = id => document.getElementById(id);
const now = Date.now();
const state = {
  camera: 0, overrides: {}, mode: 'command', overlay: true, videoUrl: null,
  lineVisible: false, detour: false, snapshotAt: null,
  log: [
    { time: now - 5 * 60000, text: 'ท่วมเลนซ้าย 18 ซม. · แยกอโศกมนตรี', tone: 'warning' },
    { time: now - 16 * 60000, text: 'ระดับน้ำ 16 ซม. · แยกพระราม 9', tone: 'warning' },
    { time: now - 23 * 60000, text: 'กลับสู่ภาวะปกติ · แยกสาทร', tone: 'normal' },
  ],
};
const currentCamera = () => cameras[state.camera];
const scenarioAt = index => scenarios[state.overrides[index] ?? cameras[index].scenario];
const currentScenario = () => scenarioAt(state.camera);
const camera = new TrafficCamera(byId('cctv'));
const video = byId('uploaded-video');
let toastTimer;

document.querySelectorAll('[data-icon]').forEach(element => {
  element.innerHTML = icon(element.dataset.icon);
});

function updateClocks() {
  const time = formatTime(new Date());
  byId('feed-clock').textContent = time + ' ICT';
  byId('phone-clock').textContent = time.slice(0, 5);
  const snapshotTime = byId('snapshot-time');
  if (state.mode === 'driver' && state.snapshotAt && snapshotTime) {
    const age = Math.floor((Date.now() - state.snapshotAt) / 1000);
    const relative = age < 2 ? 'สักครู่' : age < 60
      ? age + ' วินาทีที่แล้ว' : Math.floor(age / 60) + ' นาทีที่แล้ว';
    snapshotTime.lastChild.textContent = ' อัปเดตเมื่อ' + relative + ' · ' + formatTime(state.snapshotAt);
  }
}
updateClocks();
setInterval(updateClocks, 1000);

function statusBadge(text, status, symbol) {
  return '<span class="badge ' + status + '">' + icon(symbol) + text + '</span>';
}

function renderDecisions(scene) {
  byId('depth-card').innerHTML = `
    <div class="compact-heading"><span>${icon('logo')}</span><h2>ระดับน้ำสูงสุด</h2><small>ค่าประเมินล่าสุด</small></div>
    <div class="depth-reading ${scene.status}"><strong>${scene.maxDepthCm}</strong><span>ซม.</span></div>
    <div class="gauge" role="meter" aria-label="ระดับน้ำสูงสุด" aria-valuenow="${scene.maxDepthCm}" aria-valuemin="0" aria-valuemax="35" aria-valuetext="${scene.maxDepthCm} ซม.">
      <span class="gauge-filled ${scene.status}" style="width:${scene.maxDepthCm / 35 * 100}%"></span>
      <i style="left:42.857%"></i><i style="left:71.429%"></i>
    </div>
    <div class="gauge-labels" aria-hidden="true"><span>0</span><span>15</span><span>25</span><span>35 ซม.</span></div>
    ${statusBadge(scene.statusText, scene.status, scene.status === 'normal' ? 'check' : 'triangle')}
    <p class="median">ค่ามัธยฐานจากรถ ${scene.samples} คันล่าสุด</p>`;
  const names = ['รถเก๋ง / EV', 'รถกระบะ / SUV', 'รถมอเตอร์ไซค์'];
  const symbols = ['car', 'truck', 'bike'];
  byId('vehicle-card').innerHTML = `
    <div class="compact-heading"><span>${icon('car')}</span><h2>การผ่านตามประเภทรถ</h2></div>
    <ul class="vehicle-rows">${scene.passability.map((label, index) => {
      const status = label === 'ผ่านได้' ? 'normal' : label === 'ห้ามผ่าน' ? 'critical' : 'warning';
      const symbol = status === 'normal' ? 'check' : status === 'critical' ? 'x' : 'triangle';
      return `<li><span>${icon(symbols[index])}${names[index]}</span>${statusBadge(label, status, symbol)}</li>`;
    }).join('')}</ul>`;
  byId('lane-card').innerHTML = `
    <div class="compact-heading"><span>${icon('layer')}</span><h2>สถานะรายช่องจราจร</h2></div>
    <div class="lane-cards">${scene.lanes.map((depth, index) => `
      <div class="lane-item ${tone(depth)}"><span>${laneNames[index]}</span><strong>${depth} <small>ซม.</small></strong></div>`).join('')}</div>`;
}

const mapBase = `
  <svg viewBox="0 0 600 238" preserveAspectRatio="none" aria-hidden="true">
    <defs><pattern id="blocks" width="48" height="32" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)"><rect x="2" y="2" width="43" height="26" rx="2" fill="#edf1eb"/><path d="M23 2v26M2 16h43" stroke="#f9faf6" stroke-width="2"/></pattern></defs>
    <rect width="600" height="238" fill="#f7f7f0"/><rect width="600" height="238" fill="url(#blocks)"/>
    <path d="M0 25 112 0 142 37 86 78 0 68ZM436 143l45-10 39 34-26 51-50-15ZM291 18l22 11 22-9 11-20h-65ZM132 198l49-12 16 32-42 20h-25Z" fill="#dbe9d6"/>
    <path d="M67-15C137 33 25 59 75 111c50 53 132-31 157 13s-46 60-43 124" fill="none" stroke="#c5e3ee" stroke-width="22"/>
    <path d="M-20 179 117 147 253 94 379 77 617 8M120-10l27 61 43 16 108 17 101 40 211 5M256-20l-7 54 16 49-12 67 25 100M383-11l-11 50 17 35 2 53 31 35 19 87M515-20l-31 63-22 61 19 67 23 72M-10 219l161-42 107 7 108-20 107 19 140-38M0 82l112 8 62 31 78 29 136-23 108-60 120 12" fill="none" stroke="#d8dfd9" stroke-width="6"/>
    <path d="M-20 179 117 147 253 94 379 77 617 8M120-10l27 61 43 16 108 17 101 40 211 5M256-20l-7 54 16 49-12 67 25 100M383-11l-11 50 17 35 2 53 31 35 19 87M515-20l-31 63-22 61 19 67 23 72M-10 219l161-42 107 7 108-20 107 19 140-38M0 82l112 8 62 31 78 29 136-23 108-60 120 12" fill="none" stroke="#fff" stroke-width="4"/>
    <path d="M170-10 179 48 250 54 375 43 483 44 610 56M115 240l74-65 64-27 135-23 113-13 105-26" fill="none" stroke="#faf2d3" stroke-width="3"/>
    <g fill="#62766c" font-size="11" font-family="system-ui"><text x="268" y="43">จตุจักร</text><text x="466" y="92">ห้วยขวาง</text><text x="293" y="146">กรุงเทพฯ</text><text x="336" y="214">สีลม</text><text x="111" y="110" fill="#477e92">เจ้าพระยา</text></g>
  </svg>`;

function renderMap() {
  byId('camera-map').innerHTML = mapBase + cameras.map((item, index) => {
    const scene = scenarioAt(index);
    return `<button class="map-pin ${scene.status}" style="--x:${item.x}%;--y:${item.y}%" data-camera="${index}" aria-pressed="${state.camera === index}" aria-label="${item.name} · ${toneLabel[scene.status]} ${scene.maxDepthCm} ซม." title="${item.name} · ${scene.maxDepthCm} ซม.">${icon('video')}</button>`;
  }).join('') + `<span class="map-caption">${currentCamera().name}</span>`;
}

const chartAxisTime = minute => formatTime(new Date(Date.now() - minute * 60000)).slice(0, 5);
function renderTrend(scene) {
  const x = index => 45 + index * 80;
  const y = depth => 157 - depth * 4.03;
  const path = scene.history.map((depth, index) => x(index) + ',' + y(depth)).join(' ');
  const ticks = [0, 10, 20, 30];
  const color = riskHex[scene.status];
  byId('trend').innerHTML = `
    <div class="chart-wrap">
      <svg class="chart" viewBox="0 0 570 199" role="img" aria-label="แนวโน้ม 30 นาที ระดับน้ำจาก ${scene.history[0]} ถึง ${scene.maxDepthCm} เซนติเมตร">
        <defs><linearGradient id="chart-area" x2="0" y2="1" gradientUnits="objectBoundingBox"><stop stop-color="${color}" stop-opacity=".2"/><stop offset="1" stop-color="${color}" stop-opacity=".01"/></linearGradient></defs>
        <text x="15" y="18">ซม.</text>
        ${ticks.map(depth => `<path d="M45 ${y(depth)}H525" stroke="#e8edf4"/><text x="34" y="${y(depth) + 4}" text-anchor="end">${depth}</text>`).join('')}
        <polygon points="45,157 ${path} 525,157" fill="url(#chart-area)"/>
        ${[15, 25].map(depth => `<path d="M45 ${y(depth)}H525" stroke="${riskHex[tone(depth === 25 ? 26 : depth)]}" stroke-dasharray="5 5"/><text x="533" y="${y(depth) + 4}">${depth}</text>`).join('')}
        <polyline points="${path}" fill="none" stroke="${color}" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/>
        ${scene.history.map((depth, index) => `<circle cx="${x(index)}" cy="${y(depth)}" r="${index === 6 ? 5 : 3}" fill="white" stroke="${color}" stroke-width="2"><title>${chartAxisTime(30 - index * 5)} · ${depth} ซม.</title></circle><text x="${x(index)}" y="183" text-anchor="middle">${chartAxisTime(30 - index * 5)}</text>`).join('')}
      </svg>
    </div>
    <div class="chart-legend"><span><i style="--key:${color}"></i>ระดับน้ำ</span><span><i class="dashed" style="--key:#ea580c"></i>เฝ้าระวัง 15 ซม.</span><span><i class="dashed" style="--key:#dc2626"></i>วิกฤต 25 ซม.</span></div>`;
}

function renderDriver(scene) {
  const summary = scene.id === 'critical'
    ? ['รถเก๋ง / EV ห้ามผ่าน', 'รถกระบะใช้เฉพาะเลนขวาและชะลอความเร็ว']
    : scene.id === 'moderate'
      ? ['รถเก๋ง / EV ควรระวัง', 'ใช้เลนขวาเพื่อเลี่ยงน้ำท่วมขัง']
      : ['รถเก๋ง / EV ผ่านได้', 'รถทุกประเภทผ่านได้ทุกช่องทาง'];
  const banner = scene.id === 'critical' ? 'น้ำท่วมวิกฤตข้างหน้า 500 ม.' : scene.id === 'moderate' ? 'น้ำท่วมขังเลนซ้ายข้างหน้า 500 ม.' : 'ถนนข้างหน้าสัญจรได้ตามปกติ';
  const flooded = scene.id !== 'dry';
  byId('driver-content').innerHTML = `
    <div class="driver-banner ${scene.status}">${icon(flooded ? 'triangle' : 'check')}<strong>${banner}</strong></div>
    <div class="driver-map-block">
      <div class="driver-map">
        <svg viewBox="0 0 340 168" role="img" aria-label="แผนที่จำลอง ${flooded ? 'ตำแหน่งถนนที่มีน้ำท่วมและทางเลี่ยง' : 'ถนนที่ผ่านได้'}">
          <rect width="340" height="168" fill="#e9f0e8"/>
          <path d="M8 8h76v28H8zm105 7h81v23h-81zm116 0h85v34h-85zM16 77h77v43H16zm99-14h79v57h-79zm107 6h96v42h-96zM9 135h120v24H9zm149 3h65v21h-65zm101-5h73v24h-73z" fill="#e0eadb"/>
          <path d="M-10 53H340M-10 126H340M98-10v84l54 53v51M210-10v85l39 50v53M324-10v188" fill="none" stroke="#fff" stroke-width="8"/>
          <path d="M98 53H210l39 73h75" fill="none" stroke="${flooded ? '#dc2626' : '#16a34a'}" stroke-width="6" stroke-linecap="round"/>
          ${flooded ? `<path d="M98 53v21l54 52h172V53" fill="none" stroke="#fff" stroke-width="${state.detour ? 12 : 8}"/><path d="M98 53v21l54 52h172V53" fill="none" stroke="#16824b" stroke-width="${state.detour ? 7 : 4}" stroke-linecap="round" ${state.detour ? '' : 'stroke-dasharray="6 5"'}/>` : ''}
          <circle cx="98" cy="53" r="8" fill="#2563eb" stroke="#fff" stroke-width="3"/><circle cx="324" cy="${flooded ? 53 : 126}" r="7" fill="#16824b" stroke="#fff" stroke-width="3"/>
          <g font-size="10" fill="#415367" font-family="system-ui"><text x="113" y="41">คุณอยู่ที่นี่</text><text x="248" y="95">${flooded ? 'ทางเลี่ยง' : 'ทางผ่าน'}</text></g>
        </svg>
      </div>
    </div>
    <section class="phone-card"><h2>${currentCamera().name} (ขาเข้า)</h2><p class="phone-depth">ระดับน้ำสูงสุด <strong class="${scene.status}">${scene.maxDepthCm} ซม.</strong></p>
      ${statusBadge(summary[0], scene.status, flooded ? 'triangle' : 'check')}
      <p class="driver-advice">${icon(flooded ? 'route' : 'check')}${summary[1]}</p>
    </section>
    <section class="phone-card snapshot">
      <h2>${icon('video')} ภาพล่าสุดจากกล้อง</h2>
      <canvas id="snapshot-canvas" width="480" height="270" role="img" aria-label="ภาพนิ่งถนนจากกล้องจำลองมุมด้านข้าง"></canvas>
      <p id="snapshot-time">${icon('clock')} กำลังโหลดภาพ</p>
    </section>`;

  if (flooded) {
    const routeButton = document.createElement('button');
    routeButton.className = 'detour-button';
    routeButton.dataset.detour = '';
    routeButton.setAttribute('aria-pressed', state.detour);
    routeButton.innerHTML = icon('route') + (state.detour ? 'เน้นเส้นทางเลี่ยงแล้ว' : 'ดูเส้นทางเลี่ยง');
    byId('driver-content').querySelector('.driver-map-block').append(routeButton);
  }
  byId('line-popup').hidden = !state.lineVisible;
  byId('line-popup').innerHTML = state.lineVisible ? `
    <div class="line-head"><span class="line-icon">LINE</span><strong>การแจ้งเตือนจำลอง</strong><button id="close-line" aria-label="ปิดการแจ้งเตือน LINE">${icon('x')}</button></div>
    <p>${currentCamera().name} น้ำลึก ${scene.maxDepthCm} ซม. รถเก๋ง / EV ห้ามผ่าน</p>
    <button data-detour class="line-action">${icon('route')} ดูเส้นทางเลี่ยง</button>` : '';
  if (state.mode === 'driver') updateSnapshot();
}

function updateSnapshot() {
  const canvas = byId('snapshot-canvas');
  if (!canvas || state.mode !== 'driver') return;
  const uploaded = Boolean(state.videoUrl && video.readyState >= 2);
  canvas.getContext('2d').drawImage(uploaded ? video : byId('cctv'), 0, 0, 480, 270);
  canvas.setAttribute('aria-label', uploaded ? 'ภาพนิ่งจากวิดีโอที่อัปโหลด' : 'ภาพนิ่งถนนจากกล้องจำลองมุมด้านข้าง');
  state.snapshotAt = Date.now();
  updateClocks();
}

function renderLog() {
  byId('alert-log').innerHTML = state.log.map(entry => `
    <li><i class="${entry.tone}"></i><span>${entry.text}</span><time>${formatTime(entry.time)}</time></li>`).join('');
}

function render() {
  const scene = currentScenario();
  const selected = currentCamera();
  const isCommand = state.mode === 'command';
  byId('camera-select').value = state.camera;
  byId('page-title').textContent = isCommand ? 'ศูนย์ควบคุม' : 'แจ้งเตือนผู้ขับขี่';
  byId('page-description').textContent = isCommand ? 'ประเมินระดับน้ำและการสัญจรจากกล้องจราจรด้วย AI' : 'ตรวจสอบสภาพถนนและเส้นทางเลี่ยงจากกล้องจราจร';
  byId('command-mode').setAttribute('aria-pressed', isCommand);
  byId('driver-mode').setAttribute('aria-pressed', !isCommand);
  byId('command-view').hidden = !isCommand;
  byId('driver-view').hidden = isCommand;
  byId('scenarios').querySelectorAll('button').forEach((button, index) => {
    button.setAttribute('aria-pressed', scene === scenarios[index]);
  });
  byId('camera-subtitle').textContent = selected.name + ' · ขาเข้า';
  byId('feed-code').textContent = selected.id;
  byId('overlay').setAttribute('aria-pressed', state.overlay);
  byId('overlay').disabled = Boolean(state.videoUrl);
  const showBoxes = state.overlay && !state.videoUrl;
  const showWaterline = scene.maxDepthCm > 0 && !state.videoUrl;
  byId('lane-overlay').hidden = !showBoxes;
  byId('camera-key').hidden = !showBoxes && !showWaterline;
  byId('water-key').hidden = !showWaterline;
  byId('wheel-key').hidden = !showBoxes;
  byId('lane-overlay').innerHTML = scene.lanes.map((depth, index) => `
    <span class="${tone(depth)}" style="--lane-y:${(cameraLanes[index].top + 9) / camera.canvas.height * 100}%"><i></i>${laneNames[index]}<strong>${depth} ซม.</strong></span>`).join('');
  byId('telemetry').innerHTML = `
    <div>${icon('scan')}<span>ประมวลผล <strong>28 FPS</strong></span></div>
    <div>${icon('car')}<span>รถที่ใช้วิเคราะห์ <strong>${scene.samples} คัน</strong></span></div>
    <div>${icon('speed')}<span>ความเร็วเฉลี่ย <strong>${scene.speed} กม./ชม.</strong></span></div>`;
  camera.update(scene, state.overlay, isCommand && !state.videoUrl);
  renderDecisions(scene);
  renderMap();
  renderTrend(scene);
  renderLog();
  renderDriver(scene);
}

function sendAlert(automatic) {
  const scene = currentScenario();
  const name = currentCamera().name;
  const detail = scene.id === 'dry' ? 'ถนนแห้ง ผ่านได้ทุกช่องทาง'
    : scene.id === 'moderate' ? 'ท่วมเลนซ้าย 18 ซม. แนะนำใช้เลนขวา'
      : 'น้ำลึก 28 ซม. รถเก๋ง / EV ห้ามผ่าน กรุณาใช้ทางเลี่ยง';
  state.log.unshift({ time: Date.now(), text: toneLabel[scene.status] + ' · ' + name + ' · ' + scene.maxDepthCm + ' ซม.', tone: scene.status });
  state.log = state.log.slice(0, 3);
  renderLog();

  clearTimeout(toastTimer);
  byId('toast-region').innerHTML = `
    <div class="toast ${scene.status}"><span class="toast-icon">${icon('bell')}</span><div>
      <strong>${automatic ? 'แจ้งเตือนอัตโนมัติ' : 'ส่งแจ้งเตือนแล้ว'} · จำลอง</strong>
      <p>LINE / Telegram · ${name}</p><p>${detail}</p></div>
      <button id="close-toast" aria-label="ปิดการแจ้งเตือน">${icon('x')}</button></div>`;
  byId('close-toast').addEventListener('click', () => { byId('toast-region').textContent = ''; });
  toastTimer = setTimeout(() => { byId('toast-region').textContent = ''; }, 9500);
}

function selectCamera(index) {
  if (state.camera === index) return;
  const wasCritical = currentScenario().id === 'critical';
  state.camera = index;
  state.detour = false;
  state.lineVisible = currentScenario().id === 'critical';
  render();
  if (state.lineVisible && !wasCritical) sendAlert(true);
}

function selectScenario(index) {
  if (currentScenario() === scenarios[index]) return;
  state.overrides[state.camera] = index;
  state.detour = false;
  state.lineVisible = currentScenario().id === 'critical';
  render();
  if (state.lineVisible) sendAlert(true);
}

function selectMode(mode) {
  if (state.mode === mode) return;
  state.mode = mode;
  state.lineVisible = mode === 'driver' && currentScenario().id === 'critical';
  render();
}

function restoreCamera() {
  if (state.videoUrl) URL.revokeObjectURL(state.videoUrl);
  state.videoUrl = null;
  video.removeAttribute('src');
  video.load();
  video.hidden = true;
  byId('cctv').hidden = false;
  byId('feed-kind').textContent = 'LIVE';
  byId('feed-note').textContent = 'ภาพจำลอง · มุมด้านข้าง';
  byId('upload').lastElementChild.textContent = 'อัปโหลดวิดีโอ';
  byId('upload').firstElementChild.innerHTML = icon('upload');
  render();
}

function showUploadStatus(text) {
  byId('upload-status').textContent = text;
  byId('upload-status').hidden = !text;
}

byId('camera-select').innerHTML = cameras.map((item, index) => `<option value="${index}">${item.name}</option>`).join('');
byId('scenarios').innerHTML = scenarios.map((scene, index) => `
  <button class="scenario ${scene.status}" data-scenario="${index}" aria-pressed="false">
    <span class="scenario-icon">${icon(['sun', 'waves', 'triangle'][index])}</span><span>${scene.label}</span><strong>${scene.maxDepthCm} ซม.</strong>
  </button>`).join('');
byId('camera-select').addEventListener('change', event => selectCamera(Number(event.target.value)));
byId('scenarios').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button) selectScenario(Number(button.dataset.scenario));
});
byId('camera-map').addEventListener('click', event => {
  const button = event.target.closest('button[data-camera]');
  if (!button) return;
  selectCamera(Number(button.dataset.camera));
  byId('camera-map').querySelector('[aria-pressed="true"]').focus({ preventScroll: true });
});
byId('command-mode').addEventListener('click', () => selectMode('command'));
byId('driver-mode').addEventListener('click', () => selectMode('driver'));
byId('overlay').addEventListener('click', () => {
  state.overlay = !state.overlay;
  render();
});
byId('send-alert').addEventListener('click', () => sendAlert(false));
byId('upload').addEventListener('click', () => {
  if (state.videoUrl) {
    restoreCamera();
    showUploadStatus('');
  } else {
    byId('video-input').click();
  }
});
byId('video-input').addEventListener('change', event => {
  const file = event.target.files[0];
  event.target.value = '';
  if (!file) return;
  if (!/\.mp4$/i.test(file.name)) {
    showUploadStatus('กรุณาเลือกวิดีโอไฟล์ .mp4');
    return;
  }
  state.videoUrl = URL.createObjectURL(file);
  video.src = state.videoUrl;
  video.hidden = false;
  byId('cctv').hidden = true;
  byId('feed-kind').textContent = 'VIDEO';
  byId('feed-note').textContent = 'วิดีโอที่อัปโหลด';
  byId('upload').lastElementChild.textContent = 'คืนภาพจำลอง';
  byId('upload').firstElementChild.innerHTML = icon('reset');
  showUploadStatus('กำลังโหลดวิดีโอ');
  render();
  video.play().catch(() => {});
});
video.addEventListener('loadeddata', () => {
  showUploadStatus('กำลังแสดงวิดีโอที่อัปโหลด · ค่าประเมินยังอิงสถานการณ์จำลอง');
  updateSnapshot();
});
video.addEventListener('error', () => {
  if (!state.videoUrl) return;
  restoreCamera();
  showUploadStatus('เปิดวิดีโอนี้ไม่ได้ กรุณาลองไฟล์ MP4 ที่เข้ารหัส H.264');
});
window.addEventListener('pagehide', event => {
  if (!event.persisted && state.videoUrl) URL.revokeObjectURL(state.videoUrl);
});
byId('driver-view').addEventListener('click', event => {
  const button = event.target.closest('button');
  if (!button) return;
  if (button.matches('[data-detour]')) {
    state.detour = button.closest('#line-popup') ? true : !state.detour;
    state.lineVisible = false;
    renderDriver(currentScenario());
    byId('driver-content').querySelector('[data-detour]').focus();
  } else if (button.id === 'close-line') {
    state.lineVisible = false;
    byId('line-popup').hidden = true;
    byId('driver-content').querySelector('[data-detour]')?.focus();
  }
});
camera.road.addEventListener('load', updateSnapshot);
render();
