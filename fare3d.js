// 지도에서 고르는 입체 요금 안내. 요금은 FARES(data.js), 지도 모양은 GEO(data.js).
(() => {
const root = document.getElementById('fare3d');
if (!root) return;
const TILT = .8, K = 1000 / 3.5 / Math.cos(35.4 * Math.PI / 180);
const xy = (lat, lon) => [(lon - 126.1) * 1000 / 3.5, (36.9 - lat) * K];
const AIR = xy(35.179, 128.938);
const VIEWS = [['부산·경남', 420, 385, 500, 340], ['대구·경북', 520, 110, 440, 340], ['광주·전남', 20, 490, 520, 360], ['대전', 230, 100, 360, 300], ['전체', 0, -260, 990, 1140]];
const LINK = {해운대:'haeundae',진해:'jinhae',창원:'changwon',마산:'masan',양산:'yangsan',거제:'geoje',진주:'jinju',사천:'sacheon',삼천포:'samcheonpo',하동:'hadong',경주:'gyeongju',대구:'daegu',포항:'pohang',영천:'yeongcheon',구미:'gumi',안동:'andong',광양:'gwangyang',순천:'suncheon',여수:'yeosu',광주:'gwangju',목포:'mokpo'};
const SHAPE = {삼천포:'사천'};
const GROUPS = [['부산·경남', 0, ['김해 시내','해운대','진해','창원','마산','양산','밀양','거제','진주','사천','삼천포','하동','합천']], ['대구·경북·울산', 1, ['울산','경주','대구','포항','영천','구미','김천','안동','문경']], ['전라·대전', 2, ['광양','순천','여수','광주','목포','대전']], ['공항', 3, ['인천공항']]];
const won = v => (v >= 1e4 ? Math.floor(v / 1e4) + '만' : '') + (v % 1e4 ? ' ' + (v % 1e4) / 1000 + '천' : '');
const range = z => won(z.price) + (z.max > z.price ? '~' + won(z.max) : '') + '원';
const total = n => { const z = FARES[n]; if (!z) return ''; const a = Math.min(...z.map(v => v.price)), b = Math.max(...z.map(v => v.max || v.price)); return won(a) + (b > a ? '~' + won(b) : '') + '원'; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;

root.innerHTML = `
<div class="f3-tabs" role="group" aria-label="지도 권역">${VIEWS.map((v, i) => `<button type="button" data-v="${i}">${v[0]}</button>`).join('')}</div>
<div class="f3-wrap">
 <div class="f3-stage"><svg role="img" aria-label="김해공항에서 지역별 편도 요금 지도"><g class="f3-land"></g><path class="f3-route"/><g class="f3-labels"></g><g class="f3-pop"></g><image class="f3-shade" href="img/fare-plane.webp"/><image class="f3-plane" href="img/fare-plane.webp"/></svg>
  <p class="f3-hint">지도에서 우리 동네를 눌러 보세요</p></div>
 <div class="f3-card" aria-live="polite"></div>
</div>
<div class="f3-chips">${GROUPS.map(g => `<div><p>${g[0]}</p><div>${g[2].filter(n => FARES[n]).map(n => `<button type="button" data-n="${n}">${n}</button>`).join('')}</div></div>`).join('')}</div>`;

const svg = root.querySelector('svg'), land = svg.querySelector('.f3-land'), labels = svg.querySelector('.f3-labels'), pop = svg.querySelector('.f3-pop'), route = svg.querySelector('.f3-route'), plane = svg.querySelector('.f3-plane'), shade = svg.querySelector('.f3-shade'), card = root.querySelector('.f3-card'), hint = root.querySelector('.f3-hint');
const NS = 'http://www.w3.org/2000/svg';
const el = (tag, attr, parent) => { const e = document.createElementNS(NS, tag); for (const k in attr) e.setAttribute(k, attr[k]); parent && parent.append(e); return e; };

// 바닥 지도: 두께가 있는 판처럼 옆면 한 겹 + 윗면
const shapes = {};
const side = el('g', {class: 'f3-side', transform: `translate(0 9) scale(1 ${TILT})`}, land);
const top = el('g', {transform: `scale(1 ${TILT})`}, land);
const [ix, iy] = xy(37.46, 126.44);
for (const r of GEO.concat({n: '인천공항', d: `M${ix - 20} ${iy}a20 20 0 1 0 40 0a20 20 0 1 0 -40 0Z`})) {
  el('path', {d: r.d, 'fill-rule': 'evenodd'}, side);
  const p = el('path', {d: r.d, 'fill-rule': 'evenodd', class: FARES[r.n] || (r.n === '사천' && FARES.삼천포) ? 'y' : 'n', 'data-n': r.n === '-' ? '' : r.n}, top);
  if (r.n !== '-') shapes[r.n] = p;
}
const centers = {};
const center = n => { if (!centers[n]) { const b = shapes[SHAPE[n] || n].getBBox(); centers[n] = {x: b.x + b.width / 2, y: b.y + b.height / 2, w: b.width, h: b.height}; } return centers[n]; };
const air = el('g', {class: 'f3-air'}, svg);
el('circle', {class: 'f3-pulse', cx: AIR[0], cy: AIR[1] * TILT, r: 7}, air);
el('circle', {cx: AIR[0], cy: AIR[1] * TILT, r: 5}, air);
const airText = el('text', {x: AIR[0] + 9, y: AIR[1] * TILT + 4}, air); airText.textContent = '✈ 김해공항';
svg.insertBefore(air, pop);

let view = VIEWS[0].slice(1), sel = null, anim = 0, camAnim = 0;
const ratio = () => svg.clientHeight / svg.clientWidth || 1;
function box() { // 화면 비율에 맞춰 보이는 범위를 넓힌다
  let [x, y, w, h] = view; y *= TILT; h *= TILT;
  const r = ratio();
  if (h / w > r) { const nw = h / r; x -= (nw - w) / 2; w = nw; } else { const nh = w * r; y -= (nh - h) / 2; h = nh; }
  return [x, y, w, h];
}
function paint() {
  const b = box(); svg.setAttribute('viewBox', b.join(' '));
  const u = b[2] / (svg.clientWidth || 600); // 화면 1px
  svg.style.setProperty('--u', u);
  airText.style.fontSize = 14 * u + 'px';
  labels.textContent = '';
  const used = [[AIR[0] - 8 * u, AIR[1] * TILT - 12 * u, AIR[0] + 90 * u, AIR[1] * TILT + 12 * u]];
  for (const n in shapes) {
    if (!FARES[n] || n === sel) continue;
    const c = center(n), x = c.x, y = c.y * TILT, w = n.length * 13 * u;
    const r = [x - w / 2, y - 9 * u, x + w / 2, y + 9 * u];
    if (used.some(t => r[0] < t[2] && t[0] < r[2] && r[1] < t[3] && t[1] < r[3])) continue;
    used.push(r);
    const t = el('text', {x, y: y + 4 * u}, labels); t.textContent = n; t.style.fontSize = 13 * u + 'px';
  }
}
function fly(to) {
  cancelAnimationFrame(camAnim);
  const from = view.slice(), start = performance.now(), dur = calm ? 1 : 450;
  const step = now => { const t = Math.min(1, (now - start) / dur), e = 1 - Math.pow(1 - t, 3); view = from.map((v, i) => v + (to[i] - v) * e); paint(); if (t < 1) camAnim = requestAnimationFrame(step); else if (sel) rise(); };
  camAnim = requestAnimationFrame(step);
}
const back = t => 1 + 2.4 * Math.pow(t - 1, 3) + 1.4 * Math.pow(t - 1, 2); // 살짝 튀었다 자리 잡기

// 비행기를 길 위 t(0~1) 지점에 놓는다. 가운데에서는 높이 떠서 커 보인다
function place(t, len, u) {
  const p = route.getPointAtLength(len * t), q = route.getPointAtLength(Math.min(len, len * t + 2)), o = route.getPointAtLength(Math.max(0, len * t - 2));
  const deg = Math.atan2(q.y - o.y, q.x - o.x) * 180 / Math.PI + 90, high = Math.sin(Math.PI * t), size = (38 + 34 * high) * u;
  for (const [img, dx, dy] of [[plane, 0, 0], [shade, 10 + 22 * high, 14 + 30 * high]]) {
    const x = p.x + dx * u, y = p.y + dy * u;
    img.setAttribute('width', size); img.setAttribute('height', size);
    img.setAttribute('x', x - size / 2); img.setAttribute('y', y - size / 2);
    img.setAttribute('transform', `rotate(${deg} ${x} ${y})`);
    img.style.display = 'inline';
  }
}
function land0() { plane.style.display = shade.style.display = 'none'; route.setAttribute('d', ''); }

function rise(fly_ = true) {
  cancelAnimationFrame(anim); pop.textContent = ''; land0();
  const n = sel, shape = shapes[SHAPE[n] || n], c = center(n), b = box(), u = b[2] / svg.clientWidth;
  const cx = c.x, cy = c.y * TILT;
  const size = Math.max(c.w, c.h);
  const scale = n === '인천공항' ? Math.max(1.25, b[2] * .13 / 40) : Math.max(1.12, Math.min(5, Math.min(b[2] * .36, b[3] * .42) / size));
  const depth = 30 * u, lift = 34 * u, LAYERS = 18;
  const d = shape.getAttribute('d');
  const shadow = el('path', {d, class: 'f3-shadow', 'fill-rule': 'evenodd'}, pop);
  const slabs = Array.from({length: LAYERS}, (_, i) => el('path', {d, 'fill-rule': 'evenodd', class: i === LAYERS - 1 ? 'f3-face' : 'f3-wall', 'data-n': n}, pop));
  if (!FARES[n]) { slabs[LAYERS - 1].classList.add('off'); }
  const flag = el('g', {class: 'f3-flag'}, pop);
  const line = el('line', {}, flag), rect = el('rect', {rx: 12 * u}, flag);
  const t1 = el('text', {class: 'a'}, flag), t2 = el('text', {class: 'b'}, flag);
  t1.textContent = n; t2.textContent = total(n) || '전화 안내';
  t1.style.fontSize = 15 * u + 'px'; t2.style.fontSize = 22 * u + 'px';
  const w = Math.max(t1.getComputedTextLength(), t2.getComputedTextLength()) + 28 * u, h = 58 * u;
  const topY = cy - c.h * TILT * scale / 2 - lift - depth;
  const fx = Math.max(b[0] + w / 2 + 6 * u, Math.min(b[0] + b[2] - w / 2 - 6 * u, cx));
  const fy = Math.max(b[1] + 6 * u, topY - h - 14 * u);
  rect.setAttribute('x', fx - w / 2); rect.setAttribute('y', fy); rect.setAttribute('width', w); rect.setAttribute('height', h);
  t1.setAttribute('x', fx); t1.setAttribute('y', fy + 21 * u); t2.setAttribute('x', fx); t2.setAttribute('y', fy + 47 * u);
  line.setAttribute('x1', fx); line.setAttribute('y1', fy + h); line.setAttribute('x2', cx); line.setAttribute('y2', Math.max(fy + h, topY + 6 * u));
  // 공항에서 가는 길
  const mx = (AIR[0] + cx) / 2, my = Math.min(AIR[1] * TILT, cy) - Math.hypot(cx - AIR[0], cy - AIR[1] * TILT) * .28;
  route.setAttribute('d', `M${AIR[0]} ${AIR[1] * TILT} Q${mx} ${my} ${cx} ${cy - lift - depth}`);
  const len = route.getTotalLength();
  pop.style.display = 'none';
  const FLY = calm || !fly_ ? 1 : 1300, UP = calm ? 1 : 750, start = performance.now();
  const step = now => {
    const f = Math.min(1, (now - start) / FLY), go = f < .5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2;
    route.style.strokeDasharray = `${len * go} ${len}`;
    if (f < 1) { place(go, len, u); anim = requestAnimationFrame(step); return; }
    const t = Math.max(0, Math.min(1, (now - start - FLY) / UP)), e = back(t), s = 1 + (scale - 1) * e;
    const tf = off => `translate(${cx} ${cy - off}) scale(${s} ${s * TILT}) translate(${-cx} ${-c.y})`;
    slabs.forEach((p, i) => p.setAttribute('transform', tf(lift * e + depth * e * i / (LAYERS - 1))));
    shadow.setAttribute('transform', `translate(${10 * u * e} ${14 * u * e}) ${tf(0)}`);
    flag.style.opacity = Math.max(0, t * 3 - 1.6);
    pop.style.display = '';
    plane.style.display = shade.style.display = 'none';
    route.style.strokeDasharray = `${7 * u} ${6 * u}`;
    if (t < 1) anim = requestAnimationFrame(step);
  };
  anim = requestAnimationFrame(step);
}

function showCard(n) {
  if (!n) { card.innerHTML = `<img src="img/fare-van.webp" alt="검은색 7인승 대형 밴"><div class="f3-body"><h3>우리 동네 요금</h3><p>지도에서 노란 지역을 누르거나 아래 지역 이름을 눌러 주세요.</p><p class="f3-small">통행료 포함 · 김해공항 편도 · 7인승</p><p class="f3-small">차 사진은 연출 이미지예요.</p></div>`; return; }
  const z = FARES[n], many = z && z.length > 1;
  card.innerHTML = `<img src="img/fare-van.webp" alt="검은색 7인승 대형 밴"><div class="f3-body">
   <p class="f3-small">김해공항 ↔ ${n} 편도</p>
   <p class="f3-price">${z ? total(n) : '전화로 안내해 드려요'}</p>
   ${many ? `<ul>${z.map(a => `<li><span>${a.area}</span><b>${range(a)}</b></li>`).join('')}</ul>` : ''}
   <p class="f3-small">${z ? '통행료 포함. 경유하시면 추가 요금이 있어요.' : '출발지와 일정을 알려 주세요.'}</p>
   <p class="f3-small">차 사진은 연출 이미지예요.</p>
   <div class="f3-act"><a class="call" href="tel:010-2029-8289">전화 예약</a><a href="sms:010-2029-8289">문자 문의</a>${LINK[n] ? `<a href="${LINK[n]}/index.html">${n} 안내 보기</a>` : ''}</div></div>`;
}

function pick(n, moveCam) {
  sel = n; hint.hidden = true;
  root.querySelectorAll('[data-n]').forEach(e => e.tagName === 'BUTTON' && e.setAttribute('aria-pressed', e.dataset.n === n));
  showCard(n);
  const c = center(n);
  cancelAnimationFrame(anim); pop.textContent = ''; land0();
  // 김해공항과 누른 곳이 함께 보이게 잡아서 비행기가 날아가는 길이 다 보인다
  // 오른쪽에 공항 이름, 위에 요금 이름표가 들어갈 자리를 넉넉히 둔다
  const lo = Math.min(c.x, AIR[0]), dx = Math.abs(c.x - AIR[0]), w = Math.max(400, dx / .52);
  const hi = Math.min(c.y, AIR[1]), dy = Math.abs(c.y - AIR[1]), h = Math.max(400, dy / .42);
  setTab(-1);
  fly([lo - (w - dx) * .38, hi - (h - dy) * .65, w, h]);
}
function setTab(i) { root.querySelectorAll('.f3-tabs button').forEach((b, j) => b.setAttribute('aria-pressed', i === j)); }

svg.addEventListener('click', e => { const n = e.target.dataset.n; if (n) pick(n); });
root.addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return;
  if (b.dataset.v !== undefined) {
    sel = null; cancelAnimationFrame(anim); pop.textContent = ''; land0(); hint.hidden = false;
    showCard(null); setTab(+b.dataset.v); fly(VIEWS[b.dataset.v].slice(1));
  } else if (b.dataset.n) {
    pick(b.dataset.n);
    root.querySelector('.f3-stage').scrollIntoView({behavior: calm ? 'auto' : 'smooth', block: 'center'});
  }
});
new ResizeObserver(() => { paint(); if (sel) rise(false); }).observe(svg);
setTab(0); showCard(null); paint();
})();
