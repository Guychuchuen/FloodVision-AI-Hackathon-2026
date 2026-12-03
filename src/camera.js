const cameraLanes = [
  { top: 430, bottom: 529, ground: 504, scale: 1.15 },
  { top: 330, bottom: 430, ground: 405, scale: 1 },
  { top: 249, bottom: 330, ground: 315, scale: 0.86 },
];

const vehicleProfiles = {
  Sedan: {
    tireDiameterCm: 63, roof: -82,
    body: new Path2D('M-119 -32 Q-120 -45 -107 -51 L-72 -58 -48 -75 Q-40 -82 -27 -82 H20 Q36 -82 47 -72 L70 -55 103 -49 Q115 -47 119 -38 L119 -24 108 -16 H95 L90 -24 A25 25 0 0 0 40 -24 L35 -16 H-43 L-48 -24 A25 25 0 0 0 -98 -24 L-103 -16 H-114 Z'),
    windows: new Path2D('M-64 -55 -45 -72 Q-39 -77 -27 -77 H18 Q34 -77 43 -68 L59 -55 Z'),
  },
  Pickup: {
    tireDiameterCm: 73, roof: -94,
    body: new Path2D('M-119 -33 Q-120 -49 -107 -54 L-70 -60 -51 -85 Q-45 -94 -31 -94 H18 Q34 -94 36 -82 L44 -54 H108 Q119 -54 119 -46 V-24 L109 -16 H95 L90 -24 A25 25 0 0 0 40 -24 L35 -16 H-43 L-48 -24 A25 25 0 0 0 -98 -24 L-103 -16 H-115 Z'),
    windows: new Path2D('M-62 -59 -45 -82 Q-40 -88 -29 -88 H17 Q30 -88 31 -78 L35 -59 Z'),
  },
};
const wheelCenters = [-73, 65];
const wheelRadius = 22;
const waterColor = '#a5eaff';
const wheelColor = '#ffe279';

class TrafficCamera {
  constructor(canvas) {
    this.canvas = canvas;
    this.context = canvas.getContext('2d');
    this.road = new Image();
    this.road.src = 'public/cctv-bangkok-side.png';
    this.scenario = scenarios[2];
    this.overlay = true;
    this.active = true;
    this.elapsed = 0;
    this.still = matchMedia('(prefers-reduced-motion: reduce)');
    this.vehicles = [
      { lane: 2, start: 258, model: 'Sedan', score: 96, paint: ['#a5bac8', '#536b7d', '#293e50'] },
      { lane: 2, start: 842, model: 'Sedan', score: 92, paint: ['#d8d9d1', '#8f9a91', '#525d57'] },
      { lane: 1, start: 695, model: 'Pickup', score: 91, paint: ['#a7bcc4', '#58818b', '#274a57'] },
      { lane: 1, start: 58, model: 'Sedan', score: 93, paint: ['#c5a7a5', '#906565', '#573c43'] },
      { lane: 0, start: 422, model: 'Sedan', score: 94, paint: ['#fcfdff', '#c0cbd4', '#71828d'] },
    ];
    this.road.addEventListener('load', () => this.draw());
    this.still.addEventListener('change', () => this.schedule());
  }

  update(scenario, overlay, active) {
    Object.assign(this, { scenario, overlay, active });
    this.draw();
    this.schedule();
  }

  schedule() {
    cancelAnimationFrame(this.frame);
    this.lastTime = 0;
    if (this.active && !this.still.matches) {
      this.frame = requestAnimationFrame(time => this.tick(time));
    }
  }

  tick(time) {
    if (this.lastTime) {
      this.elapsed += Math.min(time - this.lastTime, 50) * (0.42 + this.scenario.speed / 65);
    }
    this.lastTime = time;
    this.draw();
    this.frame = requestAnimationFrame(next => this.tick(next));
  }

  line(x1, y1, x2, y2, color, width = 1) {
    const ctx = this.context;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.lineTo(x2, y2);
    ctx.lineWidth = width;
    ctx.strokeStyle = color;
    ctx.stroke();
  }

  ellipse(x, y, rx, ry, color) {
    const ctx = this.context;
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fillStyle = color;
    ctx.fill();
  }

  drawRoad() {
    const ctx = this.context;
    const { width, height } = this.canvas;
    if (this.road.complete && this.road.naturalWidth) {
      ctx.drawImage(this.road, 0, 0, width, height);
      return;
    }
    ctx.fillStyle = '#263c40';
    ctx.fillRect(0, 0, width, height);
    ctx.fillStyle = '#404852';
    ctx.fillRect(0, 249, width, height - 249);
    ctx.setLineDash([54, 88]);
    [330, 430].forEach(y => this.line(0, y, width, y, '#bdc6ca', 3));
    ctx.setLineDash([]);
  }

  drawLanes() {
    const ctx = this.context;
    const { width } = this.canvas;
    cameraLanes.forEach(({ top, bottom }, index) => {
      const depth = this.scenario.lanes[index];
      if (depth > 0) {
        const water = ctx.createLinearGradient(0, top, 0, bottom);
        water.addColorStop(0, '#387d9618');
        water.addColorStop(0.48, 'rgba(80, 150, 174, ' + (0.13 + depth / 180) + ')');
        water.addColorStop(1, '#294b6630');
        ctx.fillStyle = water;
        ctx.fillRect(0, top, width, bottom - top);
        for (let ripple = 0; ripple < 15; ripple++) {
          const x = (ripple * 167 + index * 59 + this.elapsed * 0.018) % (width + 90) - 45;
          const y = top + 8 + ((ripple * 37) % (bottom - top - 16));
          const length = 15 + ((ripple * 29) % 54);
          this.line(x, y, x + length, y, ripple % 3 === 0 ? '#c2f1ff42' : '#c2f1ff20');
        }
      }
      if (this.overlay) {
        const color = riskHex[tone(depth)];
        ctx.fillStyle = color + '25';
        ctx.fillRect(0, top, width, bottom - top);
        this.line(0, top, width, top, color + 'c2', 2);
      }
    });
    if (this.overlay) {
      this.line(0, cameraLanes[0].bottom, width, cameraLanes[0].bottom, riskHex[tone(this.scenario.lanes[0])] + 'c2', 2);
    }
  }

  drawWheel(x) {
    const y = -wheelRadius;
    this.ellipse(x, y, wheelRadius, wheelRadius, '#141d24');
    this.ellipse(x, y, 19.5, 19.5, '#29333d');
    this.ellipse(x, y, 14.5, 14.5, '#8f9ba5');
    this.ellipse(x, y, 12.4, 12.4, '#343e48');
    for (let spoke = 0; spoke < 5; spoke++) {
      const angle = spoke * (2 * Math.PI / 5) - this.elapsed / 480;
      this.line(x, y, x + Math.cos(angle) * 13, y + Math.sin(angle) * 13, '#c9d4dc', 2.5);
    }
    this.ellipse(x, y, 4, 4, '#c2ccd3');
  }

  drawVehicle(car) {
    const ctx = this.context;
    const { width } = this.canvas;
    const lane = cameraLanes[car.lane];
    const profile = vehicleProfiles[car.model];
    const depth = this.scenario.lanes[car.lane];
    const waterline = -(depth / profile.tireDiameterCm) * wheelRadius * 2;
    const margin = 155;
    const travel = width + margin * 2;
    const offset = (width + margin - car.start + this.elapsed * 0.076 * lane.scale) % travel;
    const x = width + margin - offset;

    ctx.save();
    ctx.translate(x, lane.ground);
    ctx.scale(lane.scale, lane.scale);

    this.ellipse(0, -1, 124, 8, '#101a225d');
    wheelCenters.forEach(center => this.drawWheel(center));

    const [top, mid, bottom] = car.paint;
    const body = ctx.createLinearGradient(0, profile.roof, 0, 0);
    body.addColorStop(0, top);
    body.addColorStop(0.68, mid);
    body.addColorStop(1, bottom);
    ctx.fillStyle = body;
    ctx.strokeStyle = '#263643';
    ctx.lineWidth = 1.5;
    ctx.fill(profile.body);
    ctx.stroke(profile.body);

    const glass = ctx.createLinearGradient(0, profile.roof, 0, -50);
    glass.addColorStop(0, '#7d9aa8');
    glass.addColorStop(0.4, '#4b6879');
    glass.addColorStop(1, '#203443');
    ctx.fillStyle = glass;
    ctx.fill(profile.windows);
    ctx.strokeStyle = '#263643';
    ctx.stroke(profile.windows);
    this.line(-11, profile.roof + 6, -7, -56, '#233643', 4);
    this.line(-43, -51, 34, -51, '#ffffff66');
    this.line(-7, -54, -8, -20, '#253b4b80');
    this.line(-28, -46, -16, -46, '#283a48', 2);
    this.line(20, -46, 31, -46, '#283a48', 2);
    this.line(-36, -19, 32, -19, '#283a48', 2);
    this.line(-115, -43, -103, -44, '#f3fbff', 3);
    this.line(108, -43, 116, -39, '#fd6570', 3);

    if (depth > 0) this.drawWaterline(waterline);
    ctx.restore();

    if (this.overlay) this.drawDetection(car, lane, x, profile.roof, waterline, depth);
  }

  drawWaterline(y) {
    const ctx = this.context;
    const water = ctx.createLinearGradient(0, y, 0, 7);
    water.addColorStop(0, '#78b7c5b8');
    water.addColorStop(0.27, '#477e9bd7');
    water.addColorStop(1, '#446c84e8');
    this.ellipse(0, y + 4, 138, 9, '#81bbcf53');
    ctx.fillStyle = water;
    ctx.fillRect(wheelCenters[0] - wheelRadius - 1, y, wheelCenters[1] - wheelCenters[0] + wheelRadius * 2 + 2, -y + 2);
    this.line(-105, y, 102, y, '#173947a0', 3.5);
    this.line(-105, y, 102, y, waterColor, 1.8);
    this.line(-139, y + 5, -109, y + 5, '#bbebfa8c', 1.2);
    this.line(106, y + 4, 140, y + 4, '#bbebfa8c', 1.2);
  }

  drawDetection(car, lane, x, roof, waterline, depth) {
    const ctx = this.context;
    const { ground, scale } = lane;
    const color = car.lane === 1 ? '#5be7ff' : '#63f3b5';
    const boxLeft = x - 124 * scale;
    const boxTop = ground + (roof - 5) * scale;
    ctx.strokeStyle = color;
    ctx.lineWidth = 1.6;
    ctx.strokeRect(boxLeft, boxTop, 248 * scale, ground + 5 * scale - boxTop);
    this.label(car.model + ' ' + car.score + '%', boxLeft, boxTop - 21, color, true);

    const wheelX = x + wheelCenters[0] * scale;
    const wheelTop = ground - (wheelRadius * 2 + 1) * scale;
    const wheelBottom = ground + waterline * scale;
    ctx.strokeStyle = wheelColor;
    ctx.lineWidth = 2.2;
    ctx.strokeRect(wheelX - (wheelRadius + 2) * scale, wheelTop, (wheelRadius + 2) * 2 * scale, wheelBottom - wheelTop);
    this.label('~' + depth + ' cm', wheelX + (wheelRadius + 6) * scale, wheelBottom - 20, wheelColor, false);
  }

  label(text, left, top, color, solid) {
    const ctx = this.context;
    ctx.font = '600 13px ui-monospace, monospace';
    const width = ctx.measureText(text).width + 12;
    if (left < 0 || left + width > this.canvas.width) return;
    ctx.fillStyle = solid ? color : '#15222ce9';
    ctx.fillRect(left, top, width, 20);
    ctx.fillStyle = solid ? '#0b2424' : color;
    ctx.fillText(text, left + 6, top + 14);
  }

  draw() {
    const ctx = this.context;
    const { width } = this.canvas;
    this.drawRoad();
    const shade = ctx.createLinearGradient(0, 0, 0, 150);
    shade.addColorStop(0, '#07101d88');
    shade.addColorStop(1, '#07101d00');
    ctx.fillStyle = shade;
    ctx.fillRect(0, 0, width, 150);
    this.drawLanes();
    this.vehicles.forEach(car => this.drawVehicle(car));
  }
}
