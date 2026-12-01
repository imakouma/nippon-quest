/* Skill links share a unit with the upper skill's learning conditions. */
(() => {
  const css = document.createElement('style');
  css.textContent = `
.sa{position:relative;display:flex;flex-direction:column;min-height:0;height:100%;width:100%;font:600 14px/1.25 system-ui,sans-serif;color:#294b3e;background:#edf3e7}
.sa-bar{display:flex;align-items:center;gap:6px;flex:none;padding:5px 10px;background:#f9f6e9;border-bottom:1px solid #c8c9b3}
.sa-label{font-size:12px;color:#526657;margin-right:auto}.sa-bar button,.sa-bar select{font:inherit;font-size:12px;padding:5px 10px;border-radius:18px;background:#f9f6e9;color:#3c564b;border:1px solid #b0beb0}
.sa-bar button[aria-pressed=true]{color:#fff;background:#375e50;border-color:#375e50}
.sa-scroll{touch-action:none;user-select:none;scrollbar-width:none;flex:1;min-height:0;overflow:auto;overscroll-behavior:contain;background-color:#e7f0de;background-image:radial-gradient(#baceb6 1px,transparent 1px);background-size:15px 15px}
.sa-area{position:relative;isolation:isolate;margin:auto}.sa-area svg{position:absolute;inset:0;pointer-events:none;width:100%;height:100%}
.sa-skill{position:absolute;display:flex;align-items:center;justify-content:center;gap:6px;text-align:left;border:1.6px solid #9ca9a0;border-radius:8px;background:#eff0e8;color:#344c40;font:700 14px/1.15 system-ui,sans-serif;letter-spacing:0;padding:4px 7px;box-shadow:0 2px 0 #475b4430}
.sa-skill[data-owned=false]{background:#f6f6ee;color:#414f47;border:1.8px dashed #909c91;box-shadow:none}
.sa-skill[data-owned=true]{background:#235a49;color:#fffdf0;border:2px solid #194837;box-shadow:inset 0 0 0 1px #94b29a,0 2px 0 #21453855}
.sa-skill.sa-focus{outline:2px solid #ba852f;outline-offset:2px}
.sa-icon{width:19px;height:19px;display:inline-grid;place-items:center;flex:none;color:#657369}
.sa-icon svg{position:static;width:100%;height:100%;stroke:currentColor;fill:none;stroke-width:1.8}
.sa-skill[data-owned=true] .sa-icon{width:24px;height:24px;border-radius:50%;color:#654509;background:#ffdb87;border:1px solid #ffeabc}
.sa-skill[data-owned=true] .sa-icon svg{width:17px;height:17px;fill:currentColor;stroke:none}
.sa-skill b,.sa-skill small{display:block}.sa-skill small{font-size:10px;line-height:1.25;font-weight:600;color:#56665b;margin-top:2px}
.sa-skill[data-owned=true]{padding-block:2px}
.sa-skill[data-owned=true] small{color:#e0f0df;font-size:12px;line-height:15px;font-weight:750;display:flex;align-items:center;gap:6px;white-space:nowrap}
.sa-skill[data-charge=true]{border-inline-start:4px solid #7855a4}
.sa-skill[data-charge=true][data-owned=true]{border-inline-start-color:#c7a8f4}
.sa-skill[data-charge=true] small{display:flex;align-items:center;gap:4px;white-space:nowrap}
.sa-charge-label{display:inline-block;flex:none;padding:0 4px;border-radius:4px;background:#e8d9fa;color:#43246c;font-size:10px;line-height:14px;font-weight:800;white-space:nowrap}
.sa-level-soon{background:#ffe7a3;color:#513805;padding:0 5px;border-radius:4px;font-size:11px;font-weight:800}
.sa-label::before{content:"";display:inline-block;width:.85em;height:.85em;margin-right:.45em;border-radius:3px;background:#235a49;vertical-align:-.05em}
.sa-grade{position:absolute;font-weight:900;color:#526957;font-size:12px;border-radius:10px;background:#eef1dd;padding:2px 8px}
.sa-key{margin:0;padding:3px 10px;background:#f7f6e9;font:600 11px/1.2 system-ui,sans-serif;color:#5d685b;display:flex;flex-wrap:wrap;align-items:center;gap:2px 8px}.sa-key span{display:inline-flex;align-items:center;gap:4px}.sa-key span::before{content:"";width:17px;border-top:2px solid #71917f}.sa-key .sa-question-key::before{border-top-style:dashed}
.sa-key .sa-charge-label::before{content:none}
.sa button:focus-visible{outline:3px solid #b77a29;outline-offset:2px}
`;
  document.head.append(css);
  const glyph = (owned) =>
    '<span class="sa-icon" aria-hidden="true"><svg viewBox="0 0 18 18">' +
    (owned
      ? '<path d="M9 1.4 11.1 6.6 16.7 7.1 12.4 10.8 13.8 16.3 9 13.2 4.2 16.3 5.6 10.8 1.3 7.1 6.9 6.6Z"/>'
      : '<rect x="3.3" y="7.3" width="11.4" height="8" rx="2"/><path d="M5.7 7.3V5a3.3 3.3 0 0 1 6.6 0v2.3"/>') +
    '</svg></span>';
  const el = (type, cls) => Object.assign(document.createElement(type), { className: cls });
  const CARD_W = 178,
    CARD_H = 60;
  // Split long links at intermediate layers. Their narrow, unoccupied slots
  // let each link pass between cards; each gap routes horizontal runs on separate tracks.
  function layoutSkills(items) {
    const remaining = new Set(items),
      components = [];
    while (remaining.size) {
      const members = [],
        pending = [remaining.values().next().value];
      while (pending.length) {
        const it = pending.pop();
        if (!remaining.delete(it)) continue;
        members.push(it);
        pending.push(...it.children, ...it.parents);
      }
      components.push(layoutComponent(members));
    }
    components.sort((a, b) => b.h - a.h || b.w - a.w);
    let best = Infinity,
      result;
    for (
      let target = Math.max(...components.map((c) => c.w));
      target <= components.reduce((n, c) => n + c.w + 32, 0);
      target += 96
    ) {
      let x = 0,
        y = 0,
        rowH = 0,
        right = 0;
      const offsets = [];
      for (const c of components) {
        if (x && x + c.w > target) {
          y += rowH + 36;
          x = 0;
          rowH = 0;
        }
        offsets.push({ x, y });
        right = Math.max(right, x + c.w);
        x += c.w + 32;
        rowH = Math.max(rowH, c.h);
      }
      const score = Math.max(right / 2.45, y + rowH);
      if (score < best) {
        best = score;
        result = offsets;
      }
    }
    const pos = new Map(),
      edges = [];
    components.forEach((c, i) => {
      const offset = result[i];
      c.pos.forEach((p, k) => pos.set(k, { x: p.x + offset.x, y: p.y + offset.y }));
      for (const e of c.edges)
        edges.push({ ...e, points: e.points.map((p) => [p[0] + offset.x, p[1] + offset.y]) });
    });
    applyReviewedRoutes(items, pos, edges);
    return { pos, edges };
  }
  function withoutRedundantPoints(points) {
    const clean = [];
    for (const p of points) {
      const last = clean.at(-1),
        prior = clean.at(-2);
      if (last && last[0] === p[0] && last[1] === p[1]) continue;
      if (prior && ((prior[0] === last[0] && last[0] === p[0]) || (prior[1] === last[1] && last[1] === p[1])))
        clean.pop();
      clean.push(p);
    }
    return clean;
  }
  function runs(points) {
    return points.slice(1).map((end, i) => {
      const p = points[i],
        axis = p[0] === end[0] ? 1 : 0;
      return {
        axis,
        line: p[1 - axis],
        min: Math.min(p[axis], end[axis]),
        max: Math.max(p[axis], end[axis]),
      };
    });
  }
  // The layer router reserves separate tracks first. Collapse successive
  // vertical runs wherever one lane can reach both ends without an obstruction.
  function straightenLinks(edges, pos) {
    edges.forEach((e) => {
      e.points = withoutRedundantPoints(e.points);
    });
    const rectangles = [...pos.values()];
    const length = (pts) => pts.slice(1).reduce((sum, p, i) => sum + Math.abs(p[0] - pts[i][0]), 0);
    const intersections = (parts, others) => {
      let count = 0;
      for (const p of parts)
        for (const q of others) {
          if (p.axis !== q.axis && p.min < q.line && q.line < p.max && q.min < p.line && p.line < q.max)
            count++;
        }
      return count;
    };
    function clear(route, others) {
      for (const p of route) {
        for (const b of rectangles) {
          const x = p.axis ? b.x : b.y,
            y = p.axis ? b.y : b.x;
          const w = p.axis ? CARD_W : CARD_H,
            h = p.axis ? CARD_H : CARD_W;
          if (x - 3 < p.line && p.line < x + w + 3 && p.min < y + h && p.max > y) return false;
        }
        for (const q of others) {
          if (p.axis === q.axis) {
            if (Math.abs(p.line - q.line) < 6 && p.min < q.max && p.max > q.min) return false;
          } else if (p.min <= q.line && q.line <= p.max && q.min <= p.line && p.line <= q.max) {
            if (Math.min(q.line - p.min, p.max - q.line, p.line - q.min, q.max - p.line) < 3) return false;
          }
        }
      }
      return true;
    }
    let changed = true;
    while (changed) {
      changed = false;
      for (const edge of edges) {
        const current = edge.points,
          last = current.length - 1;
        if (last < 3) continue;
        const others = edges.filter((e) => e !== edge).flatMap((e) => runs(e.points));
        let best = current,
          bends = current.length,
          bestLen = length(current),
          bestCenter = Infinity;
        const budget = intersections(runs(current), others);
        for (let start = 0; start + 3 <= last; start += 2) {
          for (let end = start + 3; end <= last; end += 2) {
            const xs = current.slice(start, end + 1).map((p) => p[0]),
              top = pos.get(edge.up),
              bottom = pos.get(edge.lo);
            let min = Math.min(...xs),
              max = Math.max(...xs);
            if (start === 0) {
              min = Math.max(min, top.x + 12);
              max = Math.min(max, top.x + CARD_W - 12);
            }
            if (end === last) {
              min = Math.max(min, bottom.x + 12);
              max = Math.min(max, bottom.x + CARD_W - 12);
            }
            if (min > max) continue;
            const xsToTry = new Set([
              min,
              max,
              ...xs,
              Math.round((min + max) / 2),
              top.x + CARD_W / 2,
              bottom.x + CARD_W / 2,
            ]);
            for (let lane = Math.ceil(min / 8) * 8; lane <= max; lane += 8) xsToTry.add(lane);
            for (const x of xsToTry) {
              if (x < min || x > max) continue;
              const trial = withoutRedundantPoints([
                ...current.slice(0, start),
                [x, current[start][1]],
                [x, current[end][1]],
                ...current.slice(end + 1),
              ]);
              if (trial.length > bends) continue;
              const len = length(trial),
                center =
                  Math.abs(trial[0][0] - top.x - CARD_W / 2) +
                  Math.abs(trial.at(-1)[0] - bottom.x - CARD_W / 2);
              if (trial.length === bends && (len > bestLen || (len === bestLen && center >= bestCenter)))
                continue;
              const parts = runs(trial);
              if (!clear(parts, others) || intersections(parts, others) > budget) continue;
              best = trial;
              bends = trial.length;
              bestLen = len;
              bestCenter = center;
            }
          }
        }
        if (best !== current) {
          edge.points = best;
          changed = true;
        }
      }
    }
  }
  // Offline track offsets for the reviewed 78-skill drawing. They reduce
  // crossings without running a route search on the player's device.
  function applyReviewedRoutes(items, pos, edges) {
    const signature = JSON.stringify([
      items.map((it) => {
        const p = pos.get(it);
        return [it.skill.id, p.x, p.y];
      }),
      edges.map((e) => [e.lo.skill.id, e.up.skill.id, e.points]),
    ]);
    let hash = 2166136261;
    for (let i = 0; i < signature.length; i++) hash = Math.imul(hash ^ signature.charCodeAt(i), 16777619);
    if (CARD_W !== 178 || CARD_H !== 60 || hash >>> 0 !== 3358086838) return;
    // (segment index, perpendicular displacement in map pixels)
    const shifts = {
      'sk-tashizan-giri/sk-math-1-01': [[0, -6]],
      'sk-tashizan-giri/sk-math-1-02': [
        [1, 33],
        [2, -57],
      ],
      'sk-math-2-05/sk-math-2-04': [
        [0, -72],
        [1, -3],
      ],
      'sk-math-2-03/sk-math-2-04': [
        [0, -64],
        [2, 4],
      ],
      'sk-tashizan-giri/sk-math-2-12': [[0, -74]],
      'sk-math-2-12/sk-math-3-01': [[0, -6]],
      'sk-math-2-07/sk-math-3-04': [
        [1, 17],
        [2, 63],
      ],
      'sk-math-2-03/sk-math-3-05': [
        [1, 9],
        [2, 65],
      ],
      'sk-math-3-large-numbers/sk-math-4-01': [
        [0, -79],
        [1, -3],
        [2, -75],
      ],
      'sk-math-3-01/sk-math-4-04': [[0, -47]],
      'sk-math-3-large-numbers/sk-math-4-05': [
        [0, -62],
        [1, 2],
      ],
      'sk-math-2-07/sk-math-4-05': [
        [0, -66],
        [1, 6],
        [2, -12],
        [3, -8],
        [4, 4],
      ],
      'sk-math-2-12/sk-math-4-10': [
        [1, 17],
        [2, -62],
      ],
      'sk-math-3-01/sk-math-6-08': [[0, -75]],
      'sk-math-5-12/sk-math-6-08': [[3, 17]],
      'sk-math-3-04/sk-math-4-abacus': [
        [1, -3],
        [2, 79],
      ],
      'sk-math-1-05/sk-math-2-06': [
        [1, 17],
        [2, -74],
      ],
      'sk-math-1-06/sk-math-2-10': [[0, -74]],
      'sk-math-4-08/sk-math-5-01': [[0, -57]],
      'sk-math-4-09/sk-math-5-06': [[0, -77]],
      'sk-math-4-09/sk-math-5-07': [[0, -77]],
      'sk-math-5-06/sk-math-6-06': [[0, -77]],
      'sk-math-5-06/sk-math-6-07': [[0, -77]],
      'sk-math-2-01/sk-kuku-rush': [
        [1, 33],
        [2, -77],
      ],
      'sk-math-3-06/sk-math-3-02': [
        [0, 14],
        [1, 14],
        [2, -59],
      ],
      'sk-math-2-09/sk-math-3-11': [[0, -35]],
      'sk-math-2-11/sk-math-3-12': [
        [0, -74],
        [1, -3],
      ],
      'sk-math-4-02/sk-math-4-06': [[0, -40]],
      'sk-math-3-06/sk-math-5-02': [
        [0, 80],
        [1, -6],
        [2, -62],
      ],
      'sk-math-5-10/sk-math-5-05': [
        [0, 72],
        [1, 25],
        [2, -63],
      ],
      'sk-math-3-11/sk-math-5-13': [
        [0, 34],
        [1, 17],
        [2, -75],
      ],
      'sk-math-3-12/sk-math-6-01': [[0, 72]],
      'sk-math-5-10/sk-math-6-01': [
        [0, -74],
        [1, 4],
      ],
      'sk-math-2-11/sk-math-6-05': [[1, 25]],
      'sk-math-3-06/sk-math-4-ratio': [
        [0, 12],
        [1, -2],
        [2, -58],
      ],
      'sk-math-2-09/sk-math-6-fraction-time': [[0, 28]],
      'sk-math-6-03/sk-math-6-fraction-time': [[2, 69]],
      'sk-tashizan-giri/sk-math-1-08': [
        [0, -68],
        [1, -11],
      ],
    };
    for (const e of edges) {
      const changes = shifts[e.lo.skill.id + '/' + e.up.skill.id];
      if (!changes) continue;
      const points = e.points.map((p) => [...p]);
      for (const [i, delta] of changes) {
        const axis = e.points[i][0] === e.points[i + 1][0] ? 0 : 1;
        points[i][axis] += delta;
        points[i + 1][axis] += delta;
      }
      e.points = points;
    }
  }
  function layoutComponent(members) {
    const ranks = new Map();
    function rank(it) {
      if (!ranks.has(it)) ranks.set(it, Math.max(0, ...it.parents.map((p) => rank(p) + 1)));
      return ranks.get(it);
    }
    members.forEach(rank);
    // Bring starting skills as close as possible to their first descendants.
    [...members]
      .sort((a, b) => rank(b) - rank(a))
      .forEach((it) => {
        if (it.children.length) ranks.set(it, Math.min(...it.children.map((c) => rank(c) - 1)));
      });
    const maxRank = Math.max(...ranks.values()),
      layers = Array.from({ length: maxRank + 1 }, () => []);
    const boxes = new Map(),
      edges = [],
      segments = [];
    function slot(r, item = null) {
      const s = { item, r, x: 0, y: 0, w: item ? CARD_W : 14, incoming: [], outgoing: [] };
      layers[r].push(s);
      return s;
    }
    for (const it of members.sort((a, b) => a.i - b.i)) boxes.set(it, slot(maxRank - rank(it), it));
    for (const up of members)
      for (const lo of up.parents) {
        const first = boxes.get(up),
          last = boxes.get(lo),
          edge = {
            up,
            lo,
            kind: up.questionParents.has(lo) ? 'question' : 'growth',
            points: [],
            segments: [],
          };
        let prev = first;
        for (let r = first.r + 1; r <= last.r; r++) {
          const next = r === last.r ? last : slot(r),
            seg = { a: prev, b: next, edge, index: segments.length };
          prev.outgoing.push(seg);
          next.incoming.push(seg);
          segments.push(seg);
          edge.segments.push(seg);
          prev = next;
        }
        edges.push(edge);
      }
    const center = (s, down) => {
      const neighbors = down ? s.incoming.map((e) => e.a.x) : s.outgoing.map((e) => e.b.x);
      return neighbors.length ? neighbors.reduce((a, b) => a + b, 0) / neighbors.length : s.x;
    };
    function pack(row) {
      let x = 0;
      for (const s of row) {
        s.x = x + s.w / 2;
        x += s.w + 16;
      }
      for (const s of row) s.x -= (x - 16) / 2;
    }
    const gaps = layers.map(() => []);
    for (const segment of segments) gaps[segment.a.r].push(segment);
    const maxLayerWidth = Math.max(...layers.map((row) => row.reduce((sum, slot) => sum + slot.w + 16, 0)));
    // Each virtual inversion outweighs the total possible span of every segment.
    const crossingCost = 1 + segments.length * maxLayerWidth;
    function gapScore(gap = []) {
      let score = 0;
      for (let i = 0; i < gap.length; i++) {
        const left = gap[i];
        score += Math.abs(left.a.x - left.b.x);
        for (let j = i + 1; j < gap.length; j++) {
          const right = gap[j];
          if ((left.a.x - right.a.x) * (left.b.x - right.b.x) < 0) score += crossingCost;
        }
      }
      return score;
    }
    function totalScore() {
      return gaps.reduce((score, gap) => score + gapScore(gap), 0);
    }
    layers.forEach(pack);
    let bestScore = totalScore();
    let bestOrder = layers.map((row) => row.slice());
    for (let pass = 0; pass < 8; pass++) {
      const down = pass % 2 === 0;
      for (const row of down ? layers : layers.slice().reverse()) {
        row.sort((a, b) => center(a, down) - center(b, down));
        pack(row);
      }
      const score = totalScore();
      if (score < bestScore) {
        bestScore = score;
        bestOrder = layers.map((row) => row.slice());
      }
    }
    layers.splice(0, layers.length, ...bestOrder);
    layers.forEach(pack);
    function swapNeighbors(row, i) {
      [row[i - 1], row[i]] = [row[i], row[i - 1]];
      pack(row);
    }
    // A swap affects only the two neighboring gaps. Keep strict improvements.
    let improved;
    do {
      improved = false;
      for (let r = 0; r < layers.length; r++) {
        const row = layers[r];
        let score = gapScore(gaps[r - 1]) + gapScore(gaps[r]);
        for (let i = 1; i < row.length; i++) {
          swapNeighbors(row, i);
          const candidateScore = gapScore(gaps[r - 1]) + gapScore(gaps[r]);
          if (candidateScore < score) {
            improved = true;
            score = candidateScore;
          } else {
            swapNeighbors(row, i);
          }
        }
      }
    } while (improved);
    // Position ports by horizontal neighbor order, independently on each card side.
    for (const row of layers)
      for (const s of row) {
        for (const [side, endpoint, field] of [
          [s.incoming, 'a', 'endX'],
          [s.outgoing, 'b', 'startX'],
        ]) {
          side.sort((a, b) => a[endpoint].x - b[endpoint].x || a.index - b.index);
          side.forEach((e, i) => {
            const target = s.x + (i - (side.length - 1) / 2) * Math.min(12, (s.w - 12) / side.length);
            const phase = field === 'startX' ? 0 : 4;
            e[field] = Math.round((target - phase) / 8) * 8 + phase;
          });
        }
      }
    const minX = Math.min(...layers.flat().map((s) => s.x - s.w / 2));
    const w = Math.ceil(Math.max(...layers.flat().map((s) => s.x + s.w / 2)) - minX);
    let y = 0;
    for (let r = 0; r < layers.length; r++) {
      for (const s of layers[r]) s.y = y;
      const gap = segments
        .filter((seg) => seg.a.r === r)
        .sort((a, b) => Math.min(a.startX, a.endX) - Math.min(b.startX, b.endX));
      const tracks = [];
      for (const seg of gap) {
        const left = Math.min(seg.startX, seg.endX),
          right = Math.max(seg.startX, seg.endX);
        let i = tracks.findIndex((end) => end < left - 8);
        if (i < 0) i = tracks.length;
        tracks[i] = right;
        seg.bend = y + CARD_H + 12 + i * 8;
      }
      y += CARD_H + (r === layers.length - 1 ? 0 : Math.max(32, 22 + tracks.length * 8));
    }
    const pos = new Map();
    boxes.forEach((s, it) => pos.set(it, { x: s.x - CARD_W / 2 - minX, y: s.y }));
    for (const e of edges) {
      for (const seg of e.segments) {
        const sx = seg.startX - minX,
          ex = seg.endX - minX;
        if (!e.points.length) e.points.push([sx, seg.a.y + CARD_H]);
        else {
          const last = e.points.at(-1);
          e.points.push([last[0], seg.a.y + CARD_H / 2], [sx, seg.a.y + CARD_H / 2], [sx, seg.a.y + CARD_H]);
        }
        e.points.push([sx, seg.bend], [ex, seg.bend], [ex, seg.b.y]);
      }
      delete e.segments;
    }
    straightenLinks(edges, pos);
    return { pos, edges, w, h: y };
  }
  window.skillAtlas = function (D, onPick, options = {}) {
    const root = el('div', 'sa'),
      bar = el('div', 'sa-bar'),
      view = el('div', 'sa-scroll'),
      key = el('div', 'sa-key');
    root.append(bar, view, key);
    const labels = window.atlasAbilityLabels;
    key.textContent = labels.linkUnit;
    const growthKey = el('span', 'sa-growth-key');
    growthKey.textContent = labels.linkGrowth;
    key.append(growthKey);
    if (D.links.some((link) => link.kind === 'question')) {
      const questionKey = el('span', 'sa-question-key');
      questionKey.textContent = labels.linkQuestion;
      key.append(questionKey);
    }
    const chargeKey = el('span', 'sa-charge-label');
    chargeKey.textContent = labels.chargeSkill;
    key.append(chargeKey);
    const solved = options.solved || (() => 0);
    const have = options.owns || ((s) => s.requires.every((u) => solved(u) >= D.units[u].count));
    const list = D.skills.map((skill, i) => ({
      skill,
      i,
      grade: skill.grade,
      parents: [],
      children: [],
      questionParents: new Set(),
      owned: have(skill),
    }));
    const byId = new Map(list.map((item) => [item.skill.id, item]));
    for (const { from, to, kind } of D.links) {
      const lower = byId.get(from),
        upper = byId.get(to);
      upper.parents.push(lower);
      lower.children.push(upper);
      if (kind === 'question') upper.questionParents.add(lower);
    }
    const graph = layoutSkills(list);
    let focus = list.find((s) => s.skill === options.lastSkillObject) || list[0];
    let mode = 'near',
      grade = 0,
      snapshot = '',
      camera = null;
    function point(x, y) {
      const { z, ox, oy } = camera;
      return { x: (view.scrollLeft + x - ox) / z, y: (view.scrollTop + y - oy) / z };
    }
    function scale(next, x = view.clientWidth / 2, y = view.clientHeight / 2, world) {
      if (!camera) return;
      world = world || point(x, y);
      const c = camera,
        z = Math.max(c.min, Math.min(2.2, next)),
        sw = c.w * z,
        sh = c.h * z;
      c.z = z;
      c.ox = Math.max(0, (view.clientWidth - sw) / 2);
      c.oy = Math.max(0, (view.clientHeight - sh) / 2);
      c.stage.style.width = Math.ceil(Math.max(sw, view.clientWidth)) + 'px';
      c.stage.style.height = Math.ceil(Math.max(sh, view.clientHeight)) + 'px';
      c.area.style.left = c.ox + 'px';
      c.area.style.top = c.oy + 'px';
      c.area.style.transform = 'scale(' + z + ')';
      view.scrollLeft = world.x * z + c.ox - x;
      view.scrollTop = world.y * z + c.oy - y;
    }
    view.addEventListener(
      'wheel',
      (e) => {
        if (!camera || (!e.ctrlKey && !e.metaKey)) return;
        e.preventDefault();
        const box = view.getBoundingClientRect();
        scale(camera.z * Math.exp(-e.deltaY * 0.007), e.clientX - box.left, e.clientY - box.top);
      },
      { passive: false },
    );
    const pointers = new Map();
    let drag = null,
      pinch = null,
      blockClick = false;
    const local = (e) => {
      const r = view.getBoundingClientRect();
      return { x: e.clientX - r.left, y: e.clientY - r.top };
    };
    const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    view.onpointerdown = (e) => {
      if (e.button !== 0 || !camera) return;
      const p = local(e);
      pointers.set(e.pointerId, p);
      if (pointers.size === 1) {
        blockClick = false;
        drag = { ...p, left: view.scrollLeft, top: view.scrollTop };
      }
      if (pointers.size === 2) {
        const [a, b] = pointers.values();
        pinch = { d: Math.max(1, dist(a, b)), z: camera.z, world: point((a.x + b.x) / 2, (a.y + b.y) / 2) };
        drag = null;
        blockClick = true;
        pointers.forEach((_, id) => view.setPointerCapture(id));
      }
    };
    view.onpointermove = (e) => {
      if (!pointers.has(e.pointerId)) return;
      const p = local(e);
      pointers.set(e.pointerId, p);
      if (pinch && pointers.size === 2) {
        const [a, b] = pointers.values();
        scale((pinch.z * dist(a, b)) / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2, pinch.world);
      } else if (drag) {
        const dx = p.x - drag.x,
          dy = p.y - drag.y;
        if (!blockClick && Math.hypot(dx, dy) < 5) return;
        blockClick = true;
        view.setPointerCapture(e.pointerId);
        view.scrollLeft = drag.left - dx;
        view.scrollTop = drag.top - dy;
      }
    };
    function end(e) {
      pointers.delete(e.pointerId);
      drag = null;
      pinch = null;
      if (pointers.size === 1) {
        const p = pointers.values().next().value;
        drag = { ...p, left: view.scrollLeft, top: view.scrollTop };
      }
    }
    view.onpointerup = end;
    view.onpointercancel = end;
    view.onlostpointercapture = end;
    view.addEventListener(
      'click',
      (e) => {
        if (blockClick && e.detail) {
          e.preventDefault();
          e.stopPropagation();
          blockClick = false;
        }
      },
      true,
    );
    const summary = el('span', 'sa-label'),
      near = el('button', ''),
      all = el('button', ''),
      select = el('select', '');
    near.textContent = 'このあたり';
    all.textContent = '全体';
    select.setAttribute('aria-label', '技の学年');
    select.add(new Option('全学年', '0'));
    for (const g of [...new Set(list.map((it) => it.grade))].sort((a, b) => a - b))
      select.add(new Option(g + '年', g));
    bar.append(summary, near, all, select);
    near.onclick = () => {
      mode = 'near';
      grade = 0;
      select.value = '0';
      camera = null;
      draw();
    };
    all.onclick = () => {
      mode = 'all';
      grade = 0;
      select.value = '0';
      camera = null;
      draw();
    };
    select.onchange = () => {
      grade = Number(select.value);
      mode = 'all';
      camera = null;
      draw();
    };
    function draw() {
      if (!view.clientWidth || !view.clientHeight) return;
      near.setAttribute('aria-pressed', mode === 'near');
      all.setAttribute('aria-pressed', mode === 'all');
      const previous = camera
        ? {
            center: point(view.clientWidth / 2, view.clientHeight / 2),
            z: camera.z,
            fit: camera.z <= camera.min + 0.00001,
          }
        : null;
      const subset = grade
        ? list.filter((n) => n.grade <= grade && grade <= (n.skill.gradeEnd ?? n.grade))
        : list;
      summary.textContent =
        'おぼえた技　' + subset.filter((item) => item.owned).length + ' / ' + subset.length;
      const width = view.clientWidth,
        height = view.clientHeight,
        w = CARD_W,
        h = CARD_H;
      const visible = new Set(subset),
        edges = graph.edges.filter((e) => visible.has(e.up) && visible.has(e.lo));
      const allPts = subset
        .flatMap((it) => {
          const { x, y } = graph.pos.get(it);
          return [
            [x, y],
            [x + w, y + h],
          ];
        })
        .concat(edges.flatMap((e) => e.points));
      const originX = Math.min(...allPts.map((p) => p[0])) - 12,
        originY = Math.min(...allPts.map((p) => p[1])) - 12;
      const areaW = Math.max(...allPts.map((p) => p[0])) - originX + 12,
        areaH = Math.max(...allPts.map((p) => p[1])) - originY + 12;
      const pos = new Map(
        subset.map((it) => {
          const p = graph.pos.get(it);
          return [it, { x: p.x - originX, y: p.y - originY }];
        }),
      );
      const area = el('div', 'sa-area');
      area.style.width = areaW + 'px';
      area.style.height = areaH + 'px';
      const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
      area.append(svg);
      const strokes = edges.map(({ up, lo, kind, points }) => {
        const d = points.map(([x, y], i) => (i ? 'L' : 'M') + (x - originX) + ' ' + (y - originY)).join(' ');
        const path = document.createElementNS(svg.namespaceURI, 'path');
        path.setAttribute('d', d);
        path.setAttribute('fill', 'none');
        path.setAttribute('stroke', '#e7f0de');
        const line = path.cloneNode();
        line.setAttribute('data-from', lo.skill.id);
        line.setAttribute('data-to', up.skill.id);
        line.setAttribute('data-route', JSON.stringify(points));
        line.setAttribute('data-kind', kind);
        if (kind === 'question') line.setAttribute('stroke-dasharray', '7 5');
        return { up, lo, halo: path, line };
      });
      function markFocusLinks() {
        const background = [],
          foreground = [];
        for (const { up, lo, halo, line } of strokes) {
          const connected = up === focus || lo === focus;
          halo.setAttribute('stroke-width', connected ? '8' : '6.5');
          line.setAttribute('stroke', connected ? '#906012' : '#738f7b');
          line.setAttribute('stroke-width', connected ? '3.8' : '2.2');
          (connected ? foreground : background).push(halo, line);
        }
        // Paint the selected path last so unrelated crossings never cut it.
        svg.replaceChildren(...background, ...foreground);
      }
      markFocusLinks();
      pos.forEach(({ x, y }, it) => {
        const a = el('button', 'sa-skill' + (it === focus ? ' sa-focus' : ''));
        const charge = it.skill.battle.costGauge > 0;
        const kind = charge ? labels.chargeSkill : labels.normalSkill;
        a.dataset.charge = String(charge);
        a.dataset.owned = String(it.owned);
        a.dataset.skillId = it.skill.id;
        a.dataset.x = graph.pos.get(it).x;
        a.dataset.y = graph.pos.get(it).y;
        a.title = it.grade + '年　' + it.skill.name + '　' + kind;
        a.setAttribute('aria-description', kind);
        a.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px';
        a.innerHTML = glyph(it.owned);
        const wrap = el('span', ''),
          title = el('b', ''),
          sub = el('small', '');
        title.textContent = it.skill.name;
        sub.textContent = it.owned
          ? 'おぼえた技'
          : 'Lv.1　' +
            it.skill.requires.filter((u) => solved(u) >= D.units[u].count).length +
            ' / ' +
            it.skill.requires.length +
            ' 単元';
        if (it.owned && options.training) {
          const progress = options.training(it.skill);
          sub.textContent = 'Lv.' + progress.level;
          const soon = progress.nextLevel != null && progress.remaining === 1;
          a.dataset.level = String(progress.level);
          if (soon) {
            const badge = el('span', 'sa-level-soon');
            badge.textContent = '↑';
            sub.append(badge);
            a.setAttribute(
              'aria-label',
              it.skill.name + '　レベル' + progress.level + '。あと1単元でレベル' + progress.nextLevel,
            );
          }
        }
        if (charge) {
          const badge = el('span', 'sa-charge-label');
          badge.textContent = labels.chargeSkill;
          badge.setAttribute('aria-hidden', 'true');
          sub.prepend(badge);
        }
        wrap.append(title, sub);
        a.append(wrap);
        a.onclick = () => {
          area.querySelector('.sa-focus')?.classList.remove('sa-focus');
          a.classList.add('sa-focus');
          focus = it;
          markFocusLinks();
          onPick(it.skill);
        };
        area.append(a);
      });
      const stage = el('div', 'sa-stage');
      stage.style.cssText = 'position:relative;overflow:hidden';
      area.style.position = 'absolute';
      area.style.transformOrigin = 'top left';
      stage.append(area);
      view.replaceChildren(stage);
      const min = Math.min(1, width / areaW, height / areaH);
      camera = { area, stage, min, w: areaW, h: areaH, z: 1, ox: 0, oy: 0 };
      const nearby = [focus, ...focus.parents];
      if (!focus.parents.length) nearby.push(...focus.children);
      const cluster = nearby.filter((it) => pos.has(it)).map((it) => pos.get(it));
      const mid = cluster.length
        ? {
            x: (Math.min(...cluster.map((p) => p.x)) + Math.max(...cluster.map((p) => p.x)) + w) / 2,
            y: (Math.min(...cluster.map((p) => p.y)) + Math.max(...cluster.map((p) => p.y)) + h) / 2,
          }
        : { x: areaW / 2, y: areaH / 2 };
      const neighborhoodScale = cluster.length
        ? Math.min(
            1,
            width / (Math.max(...cluster.map((p) => p.x)) - Math.min(...cluster.map((p) => p.x)) + w + 14),
            height / (Math.max(...cluster.map((p) => p.y)) - Math.min(...cluster.map((p) => p.y)) + h + 14),
          )
        : 1;
      const startScale = previous
        ? previous.fit
          ? min
          : previous.z
        : mode === 'all'
          ? min
          : Math.max(0.82, neighborhoodScale);
      const initial = mode === 'near' ? mid : { x: areaW / 2, y: areaH / 2 };
      if (mode === 'near' && !previous && pos.has(focus)) {
        // A wide branch may not fit at a readable scale. Keep the selected card fully in view.
        const selected = pos.get(focus);
        const marginX = Math.max(0, (width / startScale - w) / 2 - 6);
        const marginY = Math.max(0, (height / startScale - h) / 2 - 6);
        const x = selected.x + w / 2;
        const y = selected.y + h / 2;
        initial.x = Math.max(x - marginX, Math.min(x + marginX, initial.x));
        initial.y = Math.max(y - marginY, Math.min(y + marginY, initial.y));
      }
      scale(startScale, width / 2, height / 2, previous?.center || initial);
    }
    const observer = new ResizeObserver(() => {
      if (!root.isConnected) return;
      const size = view.clientWidth + 'x' + view.clientHeight;
      if (size !== snapshot) {
        snapshot = size;
        draw();
      }
    });
    observer.observe(view);
    requestAnimationFrame(draw);
    return root;
  };
})();
