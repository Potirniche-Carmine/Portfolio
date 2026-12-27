/* Lightbox */
const lightbox = document.querySelector('.lightbox');
const triggers = [...document.querySelectorAll('[data-lightbox]')];
const darkScheme = window.matchMedia('(prefers-color-scheme: dark)');
let currentImage = 0;
let imageTrigger = null;

function resolveTriggerSrc(trigger) {
  if (darkScheme.matches && trigger.dataset.darkImage) return trigger.dataset.darkImage;
  const source = trigger.querySelector('img');
  return trigger.dataset.image || source?.currentSrc || source?.src || trigger.getAttribute('href');
}

function showImage(index) {
  if (!lightbox || !triggers.length) return;
  currentImage = (index + triggers.length) % triggers.length;
  const trigger = triggers[currentImage];
  const source = trigger.querySelector('img');
  const image = lightbox.querySelector('img');
  const src = resolveTriggerSrc(trigger);
  image.src = src;
  image.alt = trigger.dataset.alt || source?.alt || '';
  image.width = Number(source?.getAttribute('width')) || 1920;
  image.height = Number(source?.getAttribute('height')) || 1080;
  lightbox.querySelector('.image-count').textContent = `${currentImage + 1} / ${triggers.length}`;
  lightbox.querySelector('.lightbox-footer p').textContent = trigger.dataset.caption || '';
  lightbox.querySelector('.original-image').href = src;
}

triggers.forEach((trigger, index) => {
  trigger.addEventListener('click', event => {
    event.preventDefault();
    imageTrigger = trigger;
    showImage(index);
    lightbox.showModal();
  });
});

lightbox?.querySelector('.close-image')?.addEventListener('click', () => lightbox.close());
lightbox?.querySelector('.previous-image')?.addEventListener('click', () => showImage(currentImage - 1));
lightbox?.querySelector('.next-image')?.addEventListener('click', () => showImage(currentImage + 1));
lightbox?.addEventListener('keydown', event => {
  if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
  event.preventDefault();
  showImage(currentImage + (event.key === 'ArrowRight' ? 1 : -1));
});
lightbox?.addEventListener('click', event => {
  if (event.target !== lightbox) return;
  const rect = lightbox.getBoundingClientRect();
  if (event.clientX < rect.left || event.clientX > rect.right || event.clientY < rect.top || event.clientY > rect.bottom) {
    lightbox.close();
  }
});
lightbox?.addEventListener('close', () => imageTrigger?.focus({ preventScroll: true }));

/* Interactive Umbratic parallel worktrees & blind review scene */
const flowRoot = document.querySelector('[data-flow]');
if (flowRoot) {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const svgWide = flowRoot.querySelector('#flow-svg');
  const svgNarrow = flowRoot.querySelector('#flow-svg-narrow');
  const toolbar = flowRoot.querySelector('[data-flow-toolbar]');
  const workerButtons = [...flowRoot.querySelectorAll('[data-workers]')];
  const playBtn = flowRoot.querySelector('[data-flow-play]');
  const stepBtn = flowRoot.querySelector('[data-flow-step]');
  const restartBtn = flowRoot.querySelector('[data-flow-restart]');
  const captionEl = flowRoot.querySelector('[data-flow-caption]');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const narrowQuery = window.matchMedia('(max-width: 700px)');

  const MODELS = ['Claude', 'Codex', 'Antigravity', 'Grok', 'OpenCode'];
  const SPEED_OFFSETS = [0, 0.03, 0.08, 0.05, 0.11, 0.02, 0.09, 0.06];
  const MILESTONES = [0.16, 0.46, 0.72, 1.0];
  const DURATION_MS = 6400;

  let workerCount = 3;
  let progress = 0;
  let playing = false;
  let inView = true;
  let rafId = null;
  let lastTs = 0;
  let wideNodes = null;
  let narrowNodes = null;

  function el(tag, attrs = {}, text = null) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text !== null) node.textContent = text;
    return node;
  }

  function laneY(index, count) {
    const top = 66;
    const step = count <= 4 ? 54 : count <= 6 ? 46 : 40;
    return top + index * step;
  }

  function sceneHeight(count) {
    return laneY(count - 1, count) + 46;
  }

  function sendBackIndex(count) {
    return count > 1 ? 1 : 0;
  }

  function buildWideScene(count) {
    const h = sceneHeight(count);
    const midY = Math.round((laneY(0, count) + laneY(count - 1, count)) / 2);
    svgWide.setAttribute('viewBox', `0 0 920 ${h}`);
    svgWide.replaceChildren();

    svgWide.appendChild(el('title', { id: 'flow-svg-title' }, 'Umbratic parallel worker, blind review, and per-task commit flow'));

    const cols = el('g', { class: 'svg-cols' });
    cols.append(
      el('text', { x: 84, y: 24, 'text-anchor': 'middle', class: 'svg-col-head' }, 'Lead'),
      el('text', { x: 342, y: 24, 'text-anchor': 'middle', class: 'svg-col-head' }, 'Isolated git worktrees'),
      el('text', { x: 612, y: 24, 'text-anchor': 'middle', class: 'svg-col-head' }, 'Blind reviewer'),
      el('text', { x: 842, y: 24, 'text-anchor': 'middle', class: 'svg-col-head' }, 'Project branch'),
    );
    svgWide.appendChild(cols);

    const edgesGroup = el('g');
    const lanesGroup = el('g');
    const gateGroup = el('g');
    const branchGroup = el('g');
    const packetsGroup = el('g');
    svgWide.append(edgesGroup, lanesGroup, gateGroup, branchGroup, packetsGroup);

    const leadBox = el('rect', { x: 20, y: midY - 28, width: 128, height: 56, rx: 10, class: 'svg-box svg-box-active' });
    const leadTitle = el('text', { x: 84, y: midY - 4, 'text-anchor': 'middle', class: 'svg-node-title' }, 'Lead');
    const leadSub = el('text', { x: 84, y: midY + 14, 'text-anchor': 'middle', class: 'svg-node-sub' }, `1 request → ${count} ${count === 1 ? 'task' : 'tasks'}`);
    lanesGroup.append(leadBox, leadTitle, leadSub);

    const gateTop = laneY(0, count) - 22;
    const gateHeight = laneY(count - 1, count) - laneY(0, count) + 44;
    const gateRect = el('rect', { x: 534, y: gateTop, width: 156, height: gateHeight, rx: 10, class: 'svg-gate' });
    gateGroup.appendChild(gateRect);

    const branchLine = el('line', {
      x1: 802, y1: gateTop + 6, x2: 802, y2: gateTop + gateHeight - 6,
      class: 'svg-branch-line',
    });
    branchGroup.appendChild(branchLine);

    const lanes = [];
    const sbIdx = sendBackIndex(count);

    for (let i = 0; i < count; i++) {
      const y = laneY(i, count);
      const model = MODELS[i % MODELS.length];
      const isSendBack = i === sbIdx;

      const splitEdge = el('path', {
        d: `M148 ${midY} C188 ${midY} 188 ${y} 226 ${y}`,
        class: 'svg-edge',
      });
      const reviewEdge = el('path', { d: `M458 ${y} L534 ${y}`, class: 'svg-edge' });
      const landEdge = el('path', { d: `M690 ${y} L792 ${y}`, class: 'svg-edge' });
      edgesGroup.append(splitEdge, reviewEdge, landEdge);

      let returnArc = null;
      if (isSendBack) {
        const arcDir = i === count - 1 && count > 1 ? -22 : 22;
        returnArc = el('path', {
          d: `M534 ${y + (arcDir > 0 ? 10 : -10)} C496 ${y + arcDir * 1.4} 472 ${y + arcDir * 1.4} 446 ${y + (arcDir > 0 ? 10 : -10)}`,
          class: 'svg-return',
        });
        edgesGroup.appendChild(returnArc);
      }

      const laneBox = el('rect', { x: 226, y: y - 18, width: 232, height: 36, rx: 8, class: 'svg-box' });
      const laneLabel = el('text', { x: 238, y: y - 2, class: 'svg-lane-id' }, `w${i + 1} · ${model}`);
      const laneSub = el('text', { x: 238, y: y + 12, class: 'svg-lane-sub' }, `worktree/w${i + 1}`);
      const trackBg = el('line', { x1: 366, y1: y + 7, x2: 446, y2: y + 7, class: 'svg-track' });
      const trackFill = el('line', { x1: 366, y1: y + 7, x2: 366, y2: y + 7, class: 'svg-track-fill' });
      lanesGroup.append(laneBox, laneLabel, laneSub, trackBg, trackFill);

      const pktGroup = el('g', { transform: `translate(468, ${y})` });
      const pktRect = el('rect', { x: -58, y: -12, width: 116, height: 24, rx: 6, class: 'svg-packet' });
      const pktText = el('text', { x: 0, y: 4, 'text-anchor': 'middle', class: 'svg-packet-text' }, model);
      pktGroup.append(pktRect, pktText);
      packetsGroup.appendChild(pktGroup);

      const commitDot = el('circle', { cx: 802, cy: y, r: 7, class: 'svg-commit' });
      const commitLabel = el('text', { x: 818, y: y + 4, class: 'svg-commit-label' }, `commit ${i + 1}`);
      branchGroup.append(commitDot, commitLabel);

      lanes.push({
        i, y, model, isSendBack,
        offset: SPEED_OFFSETS[i % SPEED_OFFSETS.length],
        splitEdge, reviewEdge, landEdge, returnArc,
        laneBox, laneSub, trackFill,
        pktGroup, pktRect, pktText,
        commitDot, commitLabel,
      });
    }

    wideNodes = { leadBox, gateRect, branchLine, lanes };
  }

  function buildNarrowScene(count) {
    if (!svgNarrow) return;
    const rowH = count <= 4 ? 28 : 24;
    const rowGap = 5;
    const workTop = 94;
    const workBottom = workTop + count * rowH + (count - 1) * rowGap;
    const gateTop = workBottom + 20;
    const pillRows = Math.ceil(count / 2);
    const gateH = 26 + pillRows * 28 + 8;
    const gateBottom = gateTop + gateH;
    const branchHeadY = gateBottom + 28;
    const branchLineY = branchHeadY + 18;
    const totalH = branchLineY + 28;

    svgNarrow.setAttribute('viewBox', `0 0 280 ${totalH}`);
    svgNarrow.replaceChildren();
    svgNarrow.appendChild(el('title', { id: 'flow-svg-narrow-title' }, 'Umbratic parallel worker, blind review, and per-task commit flow'));

    // Lead
    const leadBox = el('rect', { x: 12, y: 12, width: 256, height: 42, rx: 8, class: 'svg-box svg-box-active' });
    const leadTitle = el('text', { x: 140, y: 30, 'text-anchor': 'middle', class: 'svg-v-title' }, 'Lead');
    const leadSub = el('text', { x: 140, y: 46, 'text-anchor': 'middle', class: 'svg-v-sub' }, `1 request → ${count} ${count === 1 ? 'task' : 'tasks'}`);
    const edge1 = el('line', { x1: 140, y1: 54, x2: 140, y2: 72, class: 'svg-edge svg-edge-done' });
    const workHead = el('text', { x: 12, y: 86, class: 'svg-v-head' }, 'Isolated git worktrees');
    svgNarrow.append(leadBox, leadTitle, leadSub, edge1, workHead);

    const sbIdx = sendBackIndex(count);
    const lanes = [];

    for (let i = 0; i < count; i++) {
      const y = workTop + i * (rowH + rowGap);
      const midY = y + rowH / 2;
      const model = MODELS[i % MODELS.length];
      const laneBox = el('rect', { x: 12, y, width: 256, height: rowH, rx: 6, class: 'svg-box' });
      const laneText = el('text', { x: 20, y: midY + 4, class: 'svg-v-lane' }, `w${i + 1} · ${model}`);
      const trackBg = el('line', { x1: 132, y1: midY, x2: 184, y2: midY, class: 'svg-track' });
      const trackFill = el('line', { x1: 132, y1: midY, x2: 132, y2: midY, class: 'svg-track-fill' });
      const laneStat = el('text', { x: 260, y: midY + 4, 'text-anchor': 'end', class: 'svg-v-stat' }, 'working');
      svgNarrow.append(laneBox, laneText, trackBg, trackFill, laneStat);
      lanes.push({ i, model, isSendBack: i === sbIdx, offset: SPEED_OFFSETS[i % SPEED_OFFSETS.length], y: midY, laneBox, trackFill, laneStat });
    }

    const edge2 = el('line', { x1: 140, y1: workBottom, x2: 140, y2: gateTop, class: 'svg-edge' });
    const sbRowY = lanes[sbIdx].y;
    const returnArc = el('path', {
      d: `M244 ${gateTop + 8} C274 ${gateTop - 6} 274 ${sbRowY + 6} 266 ${sbRowY}`,
      class: 'svg-return',
    });

    const gateRect = el('rect', { x: 12, y: gateTop, width: 256, height: gateH, rx: 8, class: 'svg-gate' });
    const gateHead = el('text', { x: 140, y: gateTop + 17, 'text-anchor': 'middle', class: 'svg-v-head' }, 'Blind reviewer · models hidden');
    svgNarrow.append(edge2, returnArc, gateRect, gateHead);

    for (let i = 0; i < count; i++) {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const px = col === 0 ? 20 : 144;
      const py = gateTop + 26 + row * 28;
      const pillRect = el('rect', { x: px, y: py, width: 116, height: 22, rx: 5, class: 'svg-box' });
      const pillText = el('text', { x: px + 58, y: py + 15, 'text-anchor': 'middle', class: 'svg-v-pill-idle' }, `w${i + 1} · waiting`);
      svgNarrow.append(pillRect, pillText);
      lanes[i].pillRect = pillRect;
      lanes[i].pillText = pillText;
    }

    const edge3 = el('line', { x1: 140, y1: gateBottom, x2: 140, y2: branchHeadY - 12, class: 'svg-edge' });
    const branchHead = el('text', { x: 12, y: branchHeadY, class: 'svg-v-head' }, 'Project branch');
    const branchLine = el('line', { x1: 24, y1: branchLineY, x2: 256, y2: branchLineY, class: 'svg-branch-line' });
    svgNarrow.append(edge3, branchHead, branchLine);

    for (let i = 0; i < count; i++) {
      const cx = count === 1 ? 140 : 32 + (i * (216 / (count - 1)));
      const dot = el('circle', { cx: cx.toFixed(1), cy: branchLineY, r: 6.5, class: 'svg-commit' });
      const lbl = el('text', { x: cx.toFixed(1), y: branchLineY + 20, 'text-anchor': 'middle', class: 'svg-v-commit' }, `c${i + 1}`);
      svgNarrow.append(dot, lbl);
      lanes[i].commitDot = dot;
    }

    narrowNodes = { edge1, edge2, edge3, returnArc, gateRect, branchLine, lanes };
  }

  function buildScene(count) {
    buildWideScene(count);
    buildNarrowScene(count);
  }

  function clamp01(v) { return Math.max(0, Math.min(1, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }

  function renderNarrowAt(t) {
    if (!narrowNodes) return;
    const { edge2, edge3, returnArc, gateRect, branchLine, lanes } = narrowNodes;
    let anyInGate = false;
    let landedCount = 0;
    let showReturn = false;

    for (const lane of lanes) {
      const lt = clamp01((t - lane.offset) / (1 - lane.offset));
      if (!lane.isSendBack) {
        if (lt < 0.34) {
          const p = lt / 0.34;
          lane.laneBox.setAttribute('class', 'svg-box svg-box-active');
          lane.trackFill.setAttribute('x2', String(lerp(132, 184, p).toFixed(1)));
          lane.trackFill.setAttribute('class', 'svg-track-fill');
          lane.laneStat.textContent = 'working';
          lane.pillRect.setAttribute('class', 'svg-box');
          lane.pillText.setAttribute('class', 'svg-v-pill-idle');
          lane.pillText.textContent = `w${lane.i + 1} · queued`;
          lane.commitDot.setAttribute('class', 'svg-commit');
        } else if (lt < 0.60) {
          anyInGate = true;
          const p = (lt - 0.34) / 0.26;
          lane.laneBox.setAttribute('class', 'svg-box');
          lane.trackFill.setAttribute('x2', '184');
          lane.trackFill.setAttribute('class', 'svg-track-fill');
          lane.laneStat.textContent = 'review';
          lane.pillRect.setAttribute('class', p > 0.78 ? 'svg-packet-pass' : 'svg-packet-masked');
          lane.pillText.setAttribute('class', p > 0.78 ? 'svg-v-pill' : 'svg-v-pill-inv');
          lane.pillText.textContent = p > 0.78 ? `w${lane.i + 1} · Pass` : `w${lane.i + 1} · Hidden`;
          lane.commitDot.setAttribute('class', 'svg-commit');
        } else {
          landedCount++;
          lane.laneBox.setAttribute('class', 'svg-box svg-box-pass');
          lane.trackFill.setAttribute('x2', '184');
          lane.trackFill.setAttribute('class', 'svg-track-pass');
          lane.laneStat.textContent = 'landed';
          lane.pillRect.setAttribute('class', 'svg-packet-pass');
          lane.pillText.setAttribute('class', 'svg-v-pill');
          lane.pillText.textContent = `w${lane.i + 1} · Pass`;
          lane.commitDot.setAttribute('class', 'svg-commit svg-commit-landed');
        }
      } else {
        if (lt < 0.24) {
          const p = lt / 0.24;
          lane.laneBox.setAttribute('class', 'svg-box svg-box-active');
          lane.trackFill.setAttribute('x2', String(lerp(132, 184, p).toFixed(1)));
          lane.trackFill.setAttribute('class', 'svg-track-fill');
          lane.laneStat.textContent = 'working';
          lane.pillRect.setAttribute('class', 'svg-box');
          lane.pillText.setAttribute('class', 'svg-v-pill-idle');
          lane.pillText.textContent = `w${lane.i + 1} · queued`;
          lane.commitDot.setAttribute('class', 'svg-commit');
        } else if (lt < 0.42) {
          anyInGate = true;
          const p = (lt - 0.24) / 0.18;
          const sentBack = p > 0.52;
          if (sentBack) showReturn = true;
          lane.laneBox.setAttribute('class', sentBack ? 'svg-box svg-box-warn' : 'svg-box');
          lane.trackFill.setAttribute('x2', '184');
          lane.trackFill.setAttribute('class', sentBack ? 'svg-track-warn' : 'svg-track-fill');
          lane.laneStat.textContent = sentBack ? 'sent back' : 'review';
          lane.pillRect.setAttribute('class', sentBack ? 'svg-packet-warn' : 'svg-packet-masked');
          lane.pillText.setAttribute('class', sentBack ? 'svg-v-pill' : 'svg-v-pill-inv');
          lane.pillText.textContent = sentBack ? `w${lane.i + 1} Sent back` : `w${lane.i + 1} · Hidden`;
          lane.commitDot.setAttribute('class', 'svg-commit');
        } else if (lt < 0.58) {
          showReturn = true;
          lane.laneBox.setAttribute('class', 'svg-box svg-box-warn');
          lane.trackFill.setAttribute('x2', '184');
          lane.trackFill.setAttribute('class', 'svg-track-warn');
          lane.laneStat.textContent = 'sent back';
          lane.pillRect.setAttribute('class', 'svg-packet-warn');
          lane.pillText.setAttribute('class', 'svg-v-pill');
          lane.pillText.textContent = `w${lane.i + 1} Sent back`;
          lane.commitDot.setAttribute('class', 'svg-commit');
        } else if (lt < 0.70) {
          showReturn = true;
          const p = (lt - 0.58) / 0.12;
          lane.laneBox.setAttribute('class', 'svg-box svg-box-active');
          lane.trackFill.setAttribute('x2', String(lerp(144, 184, p).toFixed(1)));
          lane.trackFill.setAttribute('class', 'svg-track-fill');
          lane.laneStat.textContent = 'fixing';
          lane.pillRect.setAttribute('class', 'svg-box');
          lane.pillText.setAttribute('class', 'svg-v-pill-idle');
          lane.pillText.textContent = `w${lane.i + 1} · fixing`;
          lane.commitDot.setAttribute('class', 'svg-commit');
        } else if (lt < 0.86) {
          showReturn = true;
          anyInGate = true;
          const p = (lt - 0.70) / 0.16;
          lane.laneBox.setAttribute('class', 'svg-box');
          lane.trackFill.setAttribute('x2', '184');
          lane.trackFill.setAttribute('class', 'svg-track-fill');
          lane.laneStat.textContent = 're-check';
          lane.pillRect.setAttribute('class', p > 0.72 ? 'svg-packet-pass' : 'svg-packet-masked');
          lane.pillText.setAttribute('class', p > 0.72 ? 'svg-v-pill' : 'svg-v-pill-inv');
          lane.pillText.textContent = p > 0.72 ? `w${lane.i + 1} · Pass` : `w${lane.i + 1} · Hidden`;
          lane.commitDot.setAttribute('class', 'svg-commit');
        } else {
          showReturn = true;
          landedCount++;
          lane.laneBox.setAttribute('class', 'svg-box svg-box-pass');
          lane.trackFill.setAttribute('x2', '184');
          lane.trackFill.setAttribute('class', 'svg-track-pass');
          lane.laneStat.textContent = 'fixed';
          lane.pillRect.setAttribute('class', 'svg-packet-pass');
          lane.pillText.setAttribute('class', 'svg-v-pill');
          lane.pillText.textContent = `w${lane.i + 1} · Pass`;
          lane.commitDot.setAttribute('class', 'svg-commit svg-commit-landed');
        }
      }
    }

    edge2.setAttribute('class', t >= 0.24 ? 'svg-edge svg-edge-done' : 'svg-edge');
    edge3.setAttribute('class', landedCount > 0 ? 'svg-edge svg-edge-pass' : 'svg-edge');
    returnArc.setAttribute('class', showReturn ? 'svg-return svg-return-visible' : 'svg-return');
    gateRect.setAttribute('class', anyInGate ? 'svg-gate svg-gate-active' : 'svg-gate');
    branchLine.setAttribute('class', landedCount === workerCount ? 'svg-branch-line svg-branch-active' : 'svg-branch-line');
  }

  function renderAt(t) {
    renderNarrowAt(t);
    if (!wideNodes) return;
    const { gateRect, branchLine, lanes } = wideNodes;
    const sbIdx = sendBackIndex(workerCount);
    let anyInGate = false;
    let landedCount = 0;
    let sbPhase = 'work';

    for (const lane of lanes) {
      const lt = clamp01((t - lane.offset) / (1 - lane.offset));
      lane.splitEdge.setAttribute('class', t > 0.03 ? 'svg-edge svg-edge-done' : 'svg-edge');

      if (!lane.isSendBack) {
        // Normal lane: 0..0.34 worktree -> 0.34..0.58 blind review -> 0.58..0.72 land commit
        if (lt < 0.34) {
          const p = lt / 0.34;
          lane.laneBox.setAttribute('class', 'svg-box svg-box-active');
          lane.laneSub.textContent = `worktree/w${lane.i + 1}`;
          lane.trackFill.setAttribute('x2', String(lerp(366, 446, p).toFixed(1)));
          lane.trackFill.setAttribute('class', 'svg-track-fill');
          lane.reviewEdge.setAttribute('class', 'svg-edge');
          lane.landEdge.setAttribute('class', 'svg-edge');
          lane.commitDot.setAttribute('class', 'svg-commit');
          lane.commitLabel.textContent = `pending`;
          const px = lerp(468, 514, Math.max(0, (p - 0.72) / 0.28));
          lane.pktGroup.setAttribute('transform', `translate(${px.toFixed(1)}, ${lane.y})`);
          lane.pktGroup.setAttribute('opacity', p > 0.72 ? '1' : '0');
          lane.pktRect.setAttribute('class', 'svg-packet');
          lane.pktText.setAttribute('class', 'svg-packet-text');
          lane.pktText.textContent = lane.model;
        } else if (lt < 0.60) {
          anyInGate = true;
          const p = (lt - 0.34) / 0.26;
          lane.laneBox.setAttribute('class', 'svg-box');
          lane.laneSub.textContent = `in blind review`;
          lane.trackFill.setAttribute('x2', '446');
          lane.trackFill.setAttribute('class', 'svg-track-fill');
          lane.reviewEdge.setAttribute('class', 'svg-edge svg-edge-done');
          lane.landEdge.setAttribute('class', 'svg-edge');
          lane.commitDot.setAttribute('class', 'svg-commit');
          lane.commitLabel.textContent = `pending`;
          const px = lerp(496, 612, Math.min(1, p * 2.2));
          lane.pktGroup.setAttribute('transform', `translate(${px.toFixed(1)}, ${lane.y})`);
          lane.pktGroup.setAttribute('opacity', '1');
          // Model name visibly masked once inside reviewer gate
          const masked = px >= 542;
          lane.pktRect.setAttribute('class', masked ? 'svg-packet-masked' : 'svg-packet');
          lane.pktText.setAttribute('class', masked ? 'svg-packet-text-inv' : 'svg-packet-text');
          lane.pktText.textContent = masked ? (p > 0.78 ? 'Hidden · Pass' : 'Author hidden') : lane.model;
        } else {
          landedCount++;
          const p = Math.min(1, (lt - 0.60) / 0.14);
          lane.laneBox.setAttribute('class', 'svg-box svg-box-pass');
          lane.laneSub.textContent = `passed · landed`;
          lane.trackFill.setAttribute('x2', '446');
          lane.trackFill.setAttribute('class', 'svg-track-pass');
          lane.reviewEdge.setAttribute('class', 'svg-edge svg-edge-done');
          lane.landEdge.setAttribute('class', 'svg-edge svg-edge-pass');
          lane.commitDot.setAttribute('class', p > 0.75 ? 'svg-commit svg-commit-landed' : 'svg-commit');
          lane.commitLabel.textContent = p > 0.75 ? `commit ${lane.i + 1}` : 'applying';
          lane.pktGroup.setAttribute('transform', `translate(612, ${lane.y})`);
          lane.pktGroup.setAttribute('opacity', '1');
          lane.pktRect.setAttribute('class', 'svg-packet-pass');
          lane.pktText.setAttribute('class', 'svg-packet-text-light');
          lane.pktText.textContent = 'Hidden · Pass';
        }
      } else {
        // Sent-back lane:
        // 0..0.24 work -> 0.24..0.40 blind review (Sent back!) -> 0.40..0.56 travels back -> 0.56..0.68 fixing -> 0.68..0.84 re-review (Passed) -> 0.84..1.0 land commit
        if (lt < 0.24) {
          sbPhase = 'work';
          const p = lt / 0.24;
          lane.laneBox.setAttribute('class', 'svg-box svg-box-active');
          lane.laneSub.textContent = `worktree/w${lane.i + 1}`;
          lane.trackFill.setAttribute('x2', String(lerp(366, 446, p).toFixed(1)));
          lane.trackFill.setAttribute('class', 'svg-track-fill');
          lane.reviewEdge.setAttribute('class', 'svg-edge');
          lane.landEdge.setAttribute('class', 'svg-edge');
          lane.returnArc?.setAttribute('class', 'svg-return');
          lane.commitDot.setAttribute('class', 'svg-commit');
          lane.commitLabel.textContent = 'pending';
          const px = lerp(468, 514, Math.max(0, (p - 0.72) / 0.28));
          lane.pktGroup.setAttribute('transform', `translate(${px.toFixed(1)}, ${lane.y})`);
          lane.pktGroup.setAttribute('opacity', p > 0.72 ? '1' : '0');
          lane.pktRect.setAttribute('class', 'svg-packet');
          lane.pktText.setAttribute('class', 'svg-packet-text');
          lane.pktText.textContent = lane.model;
        } else if (lt < 0.42) {
          sbPhase = 'review-fail';
          anyInGate = true;
          const p = (lt - 0.24) / 0.18;
          const sentBack = p > 0.52;
          lane.laneBox.setAttribute('class', sentBack ? 'svg-box svg-box-warn' : 'svg-box');
          lane.laneSub.textContent = sentBack ? 'sent back' : 'in blind review';
          lane.trackFill.setAttribute('x2', '446');
          lane.trackFill.setAttribute('class', sentBack ? 'svg-track-warn' : 'svg-track-fill');
          lane.reviewEdge.setAttribute('class', 'svg-edge svg-edge-done');
          lane.landEdge.setAttribute('class', 'svg-edge');
          lane.returnArc?.setAttribute('class', sentBack ? 'svg-return svg-return-visible' : 'svg-return');
          lane.commitDot.setAttribute('class', 'svg-commit');
          lane.commitLabel.textContent = 'waiting';
          const px = lerp(496, 612, Math.min(1, p * 2.4));
          lane.pktGroup.setAttribute('transform', `translate(${px.toFixed(1)}, ${lane.y})`);
          lane.pktGroup.setAttribute('opacity', '1');
          if (sentBack) {
            lane.pktRect.setAttribute('class', 'svg-packet-warn');
            lane.pktText.setAttribute('class', 'svg-packet-text-light');
            lane.pktText.textContent = 'Sent back';
          } else {
            const masked = px >= 542;
            lane.pktRect.setAttribute('class', masked ? 'svg-packet-masked' : 'svg-packet');
            lane.pktText.setAttribute('class', masked ? 'svg-packet-text-inv' : 'svg-packet-text');
            lane.pktText.textContent = masked ? 'Author hidden' : lane.model;
          }
        } else if (lt < 0.58) {
          sbPhase = 'returning';
          const p = (lt - 0.42) / 0.16;
          lane.laneBox.setAttribute('class', 'svg-box svg-box-warn');
          lane.laneSub.textContent = 'returning to fix';
          lane.trackFill.setAttribute('x2', '446');
          lane.trackFill.setAttribute('class', 'svg-track-warn');
          lane.reviewEdge.setAttribute('class', 'svg-edge');
          lane.landEdge.setAttribute('class', 'svg-edge');
          lane.returnArc?.setAttribute('class', 'svg-return svg-return-visible');
          lane.commitDot.setAttribute('class', 'svg-commit');
          lane.commitLabel.textContent = 'waiting';
          const px = lerp(612, 412, p);
          const arcLift = Math.sin(p * Math.PI) * (lane.i === workerCount - 1 && workerCount > 1 ? -16 : 16);
          lane.pktGroup.setAttribute('transform', `translate(${px.toFixed(1)}, ${(lane.y + arcLift).toFixed(1)})`);
          lane.pktGroup.setAttribute('opacity', '1');
          lane.pktRect.setAttribute('class', 'svg-packet-warn');
          lane.pktText.setAttribute('class', 'svg-packet-text-light');
          lane.pktText.textContent = 'Sent back';
        } else if (lt < 0.70) {
          sbPhase = 'fixing';
          const p = (lt - 0.58) / 0.12;
          lane.laneBox.setAttribute('class', 'svg-box svg-box-active');
          lane.laneSub.textContent = 'applying fix';
          lane.trackFill.setAttribute('x2', String(lerp(368, 446, p).toFixed(1)));
          lane.trackFill.setAttribute('class', 'svg-track-fill');
          lane.reviewEdge.setAttribute('class', 'svg-edge');
          lane.landEdge.setAttribute('class', 'svg-edge');
          lane.returnArc?.setAttribute('class', 'svg-return svg-return-visible');
          lane.commitDot.setAttribute('class', 'svg-commit');
          lane.commitLabel.textContent = 'waiting';
          const px = lerp(412, 512, p);
          lane.pktGroup.setAttribute('transform', `translate(${px.toFixed(1)}, ${lane.y})`);
          lane.pktGroup.setAttribute('opacity', '1');
          lane.pktRect.setAttribute('class', 'svg-packet');
          lane.pktText.setAttribute('class', 'svg-packet-text');
          lane.pktText.textContent = `${lane.model} · fix`;
        } else if (lt < 0.86) {
          sbPhase = 're-review';
          anyInGate = true;
          const p = (lt - 0.70) / 0.16;
          lane.laneBox.setAttribute('class', 'svg-box');
          lane.laneSub.textContent = 're-checking blind';
          lane.trackFill.setAttribute('x2', '446');
          lane.trackFill.setAttribute('class', 'svg-track-fill');
          lane.reviewEdge.setAttribute('class', 'svg-edge svg-edge-done');
          lane.landEdge.setAttribute('class', 'svg-edge');
          lane.returnArc?.setAttribute('class', 'svg-return svg-return-visible');
          lane.commitDot.setAttribute('class', 'svg-commit');
          lane.commitLabel.textContent = 'waiting';
          const px = lerp(512, 612, Math.min(1, p * 2.2));
          lane.pktGroup.setAttribute('transform', `translate(${px.toFixed(1)}, ${lane.y})`);
          lane.pktGroup.setAttribute('opacity', '1');
          const masked = px >= 542;
          lane.pktRect.setAttribute('class', p > 0.72 ? 'svg-packet-pass' : (masked ? 'svg-packet-masked' : 'svg-packet'));
          lane.pktText.setAttribute('class', p > 0.72 ? 'svg-packet-text-light' : (masked ? 'svg-packet-text-inv' : 'svg-packet-text'));
          lane.pktText.textContent = p > 0.72 ? 'Hidden · Pass' : (masked ? 'Author hidden' : lane.model);
        } else {
          sbPhase = 'landed';
          landedCount++;
          const p = Math.min(1, (lt - 0.86) / 0.14);
          lane.laneBox.setAttribute('class', 'svg-box svg-box-pass');
          lane.laneSub.textContent = 'fixed · landed';
          lane.trackFill.setAttribute('x2', '446');
          lane.trackFill.setAttribute('class', 'svg-track-pass');
          lane.reviewEdge.setAttribute('class', 'svg-edge svg-edge-done');
          lane.landEdge.setAttribute('class', 'svg-edge svg-edge-pass');
          lane.returnArc?.setAttribute('class', 'svg-return svg-return-visible');
          lane.commitDot.setAttribute('class', p > 0.7 ? 'svg-commit svg-commit-landed' : 'svg-commit');
          lane.commitLabel.textContent = p > 0.7 ? `commit ${lane.i + 1}` : 'applying';
          lane.pktGroup.setAttribute('transform', `translate(612, ${lane.y})`);
          lane.pktGroup.setAttribute('opacity', '1');
          lane.pktRect.setAttribute('class', 'svg-packet-pass');
          lane.pktText.setAttribute('class', 'svg-packet-text-light');
          lane.pktText.textContent = 'Hidden · Pass';
        }
      }
    }

    gateRect.setAttribute('class', anyInGate ? 'svg-gate svg-gate-active' : 'svg-gate');
    branchLine.setAttribute('class', landedCount === workerCount ? 'svg-branch-line svg-branch-active' : 'svg-branch-line');

    const wName = `Worker ${sbIdx + 1}`;
    if (t < 0.24) {
      captionEl.textContent = `Lead splits one request into ${workerCount} isolated git ${workerCount === 1 ? 'worktree' : 'worktrees'}, each moving at its own pace.`;
    } else if (sbPhase === 'review-fail' || sbPhase === 'returning') {
      captionEl.textContent = `The reviewer never sees which model wrote the work. ${wName} goes back to fix a defect.`;
    } else if (sbPhase === 'fixing' || sbPhase === 're-review') {
      captionEl.textContent = `${wName} fixes the issue and returns to blind review while approved tasks land on the branch.`;
    } else {
      captionEl.textContent = `All ${workerCount} approved ${workerCount === 1 ? 'task lands' : 'tasks land'} on your branch, one commit per task.`;
    }
  }

  function updatePlayLabel() {
    if (progress >= 1 && !playing) {
      playBtn.textContent = 'Replay';
    } else {
      playBtn.textContent = playing ? 'Pause' : 'Play';
    }
  }

  function stopLoop() {
    playing = false;
    if (rafId !== null) {
      cancelAnimationFrame(rafId);
      rafId = null;
    }
    updatePlayLabel();
  }

  function tick(ts) {
    if (!playing || !inView) {
      rafId = null;
      return;
    }
    if (!lastTs) lastTs = ts;
    const dt = Math.min(64, ts - lastTs);
    lastTs = ts;
    progress = Math.min(1, progress + dt / DURATION_MS);
    renderAt(progress);
    if (progress >= 1) {
      stopLoop();
      return;
    }
    rafId = requestAnimationFrame(tick);
  }

  function startLoop() {
    if (reducedMotion.matches) {
      stepForward();
      return;
    }
    if (progress >= 1) progress = 0;
    playing = true;
    lastTs = 0;
    updatePlayLabel();
    if (inView && rafId === null) rafId = requestAnimationFrame(tick);
  }

  function stepForward() {
    stopLoop();
    const next = MILESTONES.find(m => m > progress + 0.02);
    progress = next !== undefined ? next : MILESTONES[0];
    renderAt(progress);
    updatePlayLabel();
  }

  function setWorkers(count) {
    workerCount = Math.max(1, Math.min(8, count));
    workerButtons.forEach(btn => {
      btn.setAttribute('aria-pressed', String(Number(btn.dataset.workers) === workerCount));
    });
    buildScene(workerCount);
    progress = reducedMotion.matches ? MILESTONES[0] : 0;
    renderAt(progress);
    if (reducedMotion.matches) {
      stopLoop();
    } else {
      startLoop();
    }
  }

  toolbar.hidden = false;
  buildScene(workerCount);
  if (reducedMotion.matches) {
    progress = MILESTONES[3];
    renderAt(progress);
    stopLoop();
  } else {
    progress = 0;
    renderAt(progress);
    startLoop();
  }

  workerButtons.forEach((btn, idx) => {
    btn.addEventListener('click', () => setWorkers(Number(btn.dataset.workers)));
    btn.addEventListener('keydown', event => {
      if (event.key === 'ArrowRight') {
        event.preventDefault();
        const next = workerButtons[(idx + 1) % workerButtons.length];
        next.focus();
        setWorkers(Number(next.dataset.workers));
      } else if (event.key === 'ArrowLeft') {
        event.preventDefault();
        const prev = workerButtons[(idx - 1 + workerButtons.length) % workerButtons.length];
        prev.focus();
        setWorkers(Number(prev.dataset.workers));
      }
    });
  });

  playBtn.addEventListener('click', () => {
    if (playing) stopLoop();
    else startLoop();
  });

  stepBtn.addEventListener('click', () => stepForward());

  restartBtn.addEventListener('click', () => {
    progress = 0;
    renderAt(progress);
    if (reducedMotion.matches) stopLoop();
    else startLoop();
  });

  if ('IntersectionObserver' in window) {
    const io = new IntersectionObserver(entries => {
      inView = entries[0]?.isIntersecting ?? true;
      if (inView && playing && rafId === null) {
        lastTs = 0;
        rafId = requestAnimationFrame(tick);
      }
    }, { threshold: 0.1 });
    io.observe(flowRoot);
  }

  // Expose deterministic scrubbing hook for visual verification scripts without altering user UI.
  flowRoot._setFlowProgress = (t, count = null) => {
    stopLoop();
    if (count !== null && count !== workerCount) {
      workerCount = count;
      workerButtons.forEach(btn => btn.setAttribute('aria-pressed', String(Number(btn.dataset.workers) === workerCount)));
      buildScene(workerCount);
    }
    progress = clamp01(t);
    renderAt(progress);
    updatePlayLabel();
  };
}
