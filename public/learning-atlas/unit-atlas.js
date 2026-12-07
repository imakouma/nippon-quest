/* Read-only view of the curriculum prerequisite graph. */
(() => {
  const ns = 'http://www.w3.org/2000/svg';
  const width = 184,
    height = 80,
    rowGap = 28,
    margin = 14;
  function layout(units) {
    const nodes = new Map(),
      rows = [],
      links = [];
    function place(id, rank, dummy = false) {
      const node = { id, rank, dummy, prev: [], next: [] };
      (rows[rank] ||= []).push(node);
      nodes.set(id, node);
      return node;
    }
    function unit(id) {
      if (nodes.has(id)) return nodes.get(id);
      const parents = units[id].before.filter((p) => units[p]).map(unit);
      const child = place(id, Math.max(0, ...parents.map((p) => p.rank + 1)));
      parents.forEach((parent) => {
        let a = parent;
        for (let rank = parent.rank + 1; rank <= child.rank; rank++) {
          const b = rank === child.rank ? child : place(parent.id + '>' + id + rank, rank, true);
          a.next.push(b);
          b.prev.push(a);
          links.push({ a, b, parent: parent.id, child: id });
          a = b;
        }
      });
      return child;
    }
    Object.keys(units).forEach(unit);
    function position() {
      rows.forEach((row) => {
        let end = 0;
        row.forEach((n) => {
          const w = n.dummy ? 8 : width;
          n.x = end + w / 2;
          end += w + 12;
        });
        row.forEach((n) => (n.x -= (end - 12) / 2));
      });
    }
    position();
    for (let i = 0; i < 6; i++) {
      const order = i % 2 ? rows.slice().reverse() : rows;
      order.forEach((row) => {
        const midpoint = (n) => {
          const refs = i % 2 ? n.next : n.prev;
          return refs.length ? refs.reduce((sum, v) => sum + v.x, 0) / refs.length : n.x;
        };
        row.sort((a, b) => midpoint(a) - midpoint(b));
        position();
      });
    }
    const spread = Math.max(...Array.from(nodes.values(), (n) => Math.abs(n.x) + (n.dummy ? 4 : width / 2)));
    for (const node of nodes.values()) {
      node.x += spread + margin;
      node.y = (rows.length - node.rank - 1) * (height + rowGap) + margin;
    }
    return {
      nodes,
      links,
      w: 2 * (spread + margin),
      h: (rows.length - 1) * (height + rowGap) + height + 2 * margin,
    };
  }

  window.unitAtlas = function (D, requiredIds, solved, onUnit, schoolStates) {
    const { units } = D,
      { nodes, links, w, h } = layout(units);
    const requirements = [...new Set(requiredIds || [])].filter((id) => units[id]);
    const targets = [...requirements].sort(
      (a, b) => Number(solved(a) >= units[a].count) - Number(solved(b) >= units[b].count),
    );
    const current =
      targets[0] ||
      (schoolStates
        ? D.ids.find((id) => schoolStates[id] === 'current') ||
          D.ids.find((id) => schoolStates[id] === 'open')
        : D.ids.find((id) => solved(id) > 0 && solved(id) < units[id].count)) ||
      D.ids[0];
    const root = document.createElement('div');
    root.className = 'ua-root';
    root.innerHTML =
      '<div class="ua-view" tabindex="0" aria-label="算数の単元の関係図"><div class="ua-space"><div class="ua-world"><svg aria-hidden="true"></svg></div></div></div><div class="ua-toolbar"></div>';
    root.querySelector('.ua-view').setAttribute('aria-label', D.label + 'の単元の関係図');
    if (!document.getElementById('unit-atlas-styles')) {
      const css = document.createElement('style');
      css.id = 'unit-atlas-styles';
      css.textContent = `
      .ua-root{height:100%;min-height:0;width:100%;position:relative;color:var(--map-ink);background-color:var(--map-paper);background-image:radial-gradient(var(--map-dot) 1px,transparent 1px);background-size:18px 18px;overflow:hidden;font:600 14px/1.25 system-ui,sans-serif}
      .ua-view{position:absolute;inset:0;overflow:auto;overscroll-behavior:contain;touch-action:none;scrollbar-width:none;cursor:grab}.ua-view:active{cursor:grabbing}.ua-space{position:relative;overflow:hidden}.ua-world{position:absolute;transform-origin:0 0}.ua-world svg{position:absolute;inset:0;display:block;pointer-events:none}
      .ua-unit{position:absolute;display:flex;flex-direction:column;align-items:start;justify-content:space-between;text-align:left;border-radius:9px;border:1.5px solid var(--map-border);background:var(--unit-gauge,linear-gradient(90deg,var(--map-progress) var(--fill),var(--map-ui) var(--fill)));color:var(--map-ink);box-sizing:border-box;padding:5px 9px;gap:2px;cursor:pointer;font:750 15px/1.12 system-ui,sans-serif;box-shadow:0 2px 0 #556b5630}
      .ua-unit.ua-locked:not(.ua-needed,.ua-met,.ua-muted){background:#fffdf7;color:var(--map-ink);border-color:var(--map-border);border-style:dashed}.ua-unit .ua-lock{position:static;width:13px;height:13px;flex:none;stroke:currentColor;fill:none;stroke-width:1.7}.ua-unit .ua-count{display:flex;align-items:center;justify-content:space-between;width:100%;font-size:12px;line-height:1.08;flex:none;font-weight:700;color:var(--map-ink)}.ua-unit.ua-muted{opacity:.62}.ua-unit.ua-needed{border:2px solid #ac751e;box-shadow:0 0 0 3px #ffcc64,0 0 10px #ffc944b0;background:linear-gradient(90deg,#d5eab2 var(--fill),#fff4d1 var(--fill))}.ua-unit.ua-met{border:2px solid var(--map-accent);box-shadow:0 0 0 2px var(--map-progress)}.ua-unit.ua-current{border:2px solid var(--map-accent)}.ua-unit.ua-selected{outline:3px solid #305d66;outline-offset:4px;opacity:1}.ua-unit:focus-visible{outline:3px solid #1b6b94}
      .ua-toolbar{position:absolute;bottom:6px;right:8px;display:flex;align-items:center;gap:4px;pointer-events:none}.ua-toolbar button{pointer-events:auto;background:var(--map-button);color:var(--map-ink);border:1px solid var(--map-border);border-radius:18px;padding:5px 10px;min-height:29px;font:700 12px system-ui,sans-serif;box-shadow:0 2px 4px #24442b16}
      `;
      document.head.append(css);
    }
    const view = root.querySelector('.ua-view'),
      space = view.firstChild,
      world = space.firstChild;
    const svg = world.firstChild;
    svg.setAttribute('width', w);
    svg.setAttribute('height', h);
    world.style.width = w + 'px';
    world.style.height = h + 'px';
    const groups = new Map();
    links.forEach((edge) => {
      const key = edge.a.rank,
        list = groups.get(key) || [];
      list.push(edge);
      groups.set(key, list);
    });
    for (const list of groups.values()) {
      const lanes = [];
      for (const { a, b, parent, child } of list) {
        const left = Math.min(a.x, b.x),
          right = Math.max(a.x, b.x);
        let lane = lanes.findIndex((segs) =>
          segs.every((s) => s.right < left || s.left > right || s.parent === parent),
        );
        if (lane < 0) {
          lane = lanes.length;
          lanes.push([]);
        }
        lanes[lane].push({ a, b, parent, child, left, right });
      }
      lanes.forEach((edges, i) =>
        edges.forEach(({ a, b, parent, child }) => {
          const center = a.y - (rowGap * (i + 1)) / (lanes.length + 1);
          const path = document.createElementNS(ns, 'path');
          path.setAttribute(
            'd',
            'M ' +
              a.x +
              ' ' +
              (a.y + (a.dummy ? height : 0)) +
              ' V ' +
              center +
              ' H ' +
              b.x +
              ' V ' +
              (b.y + height),
          );
          path.setAttribute('fill', 'none');
          const active = requirements.includes(parent) && requirements.includes(child);
          path.setAttribute('stroke', active ? '#a5752c' : 'var(--map-border)');
          path.setAttribute('stroke-width', active ? '3' : '2');
          path.setAttribute('opacity', active || !requirements.length ? '1' : '.45');
          svg.append(path);
        }),
      );
    }
    for (const [id, data] of Object.entries(units)) {
      const node = nodes.get(id),
        done = solved(id),
        required = requirements.includes(id);
      const b = document.createElement('button');
      b.type = 'button';
      b.dataset.unit = id;
      b.className =
        'ua-unit ' +
        (required
          ? done >= data.count
            ? 'ua-met'
            : 'ua-needed'
          : requirements.length
            ? 'ua-muted'
            : id === current
              ? 'ua-current'
              : '');
      b.style.cssText =
        'left:' +
        (node.x - width / 2) +
        'px;top:' +
        node.y +
        'px;width:' +
        width +
        'px;height:' +
        height +
        'px;--fill:' +
        (data.count ? (100 * done) / data.count : 0) +
        '%';
      const name = document.createElement('span'),
        count = document.createElement('span');
      name.textContent = data.name;
      const grade = data.grade;
      count.className = 'ua-count';
      count.textContent =
        (required ? (done === data.count ? '✓ ' : '★ ') : '') +
        (grade ? grade + '年　' : '') +
        done +
        ' / ' +
        data.count +
        '問';
      b.setAttribute('aria-label', (required ? '必要な単元　' : '') + data.name + '　' + count.textContent);
      const locked = schoolStates
        ? !schoolStates[id] || schoolStates[id] === 'locked'
        : data.before.some((parent) => units[parent] && solved(parent) < units[parent].count);
      if (locked) {
        b.classList.add('ua-locked');
        const icon = document.createElementNS(ns, 'svg'),
          path = document.createElementNS(ns, 'path');
        icon.classList.add('ua-lock');
        icon.setAttribute('viewBox', '0 0 16 16');
        icon.setAttribute('aria-hidden', 'true');
        path.setAttribute('d', 'M5 7V5a3 3 0 0 1 6 0v2 M3.5 7h9v7h-9z M8 9v3');
        icon.append(path);
        count.append(icon);
        b.setAttribute('aria-label', b.getAttribute('aria-label') + '　まだはじめられません');
      }
      b.append(name, count);
      world.append(b);
      b.onclick = () => onUnit?.(id);
    }
    let zoom = 1,
      fitted = false,
      index = 0,
      centered = null;
    const minScale = () => Math.min(view.clientWidth / w, view.clientHeight / h);
    function scale(next, cx, cy, centerEdges = false) {
      zoom = Math.max(minScale(), Math.min(2.2, next));
      const vw = view.clientWidth,
        vh = view.clientHeight,
        mw = w * zoom,
        mh = h * zoom;
      // Extend only the edge that would otherwise clip the requested camera center.
      const left = Math.max(0, (vw - mw) / 2, centerEdges ? vw / 2 - cx * zoom : 0);
      const right = Math.max(0, (vw - mw) / 2, centerEdges ? vw / 2 - (w - cx) * zoom : 0);
      const top = Math.max(0, (vh - mh) / 2, centerEdges ? vh / 2 - cy * zoom : 0);
      const bottom = Math.max(0, (vh - mh) / 2, centerEdges ? vh / 2 - (h - cy) * zoom : 0);
      space.style.width = left + mw + right + 'px';
      space.style.height = top + mh + bottom + 'px';
      world.style.left = left + 'px';
      world.style.top = top + 'px';
      world.style.transform = 'scale(' + zoom + ')';
      if (cx != null) {
        view.scrollLeft = cx * zoom + left - vw / 2;
        view.scrollTop = cy * zoom + top - vh / 2;
      }
    }
    root.clearFocus = () => {
      centered = null;
      root.querySelector('.ua-selected')?.classList.remove('ua-selected');
    };
    function centerUnit(id, mark = false) {
      const node = nodes.get(id);
      if (!node) return;
      if (mark) {
        root.clearFocus();
        root.querySelector('[data-unit="' + CSS.escape(id) + '"]').classList.add('ua-selected');
      }
      centered = id;
      fitted = false;
      scale(1, node.x, node.y + height / 2, true);
      updateTools();
    }
    root.focusUnit = (id) => centerUnit(id, true);
    root.fitAll = () => {
      centered = null;
      fitted = true;
      scale(minScale(), w / 2, h / 2);
      updateTools();
    };
    function focusRequirements() {
      if (targets.length < 2) {
        centerUnit(current);
        return;
      }
      const ns = targets.map((t) => nodes.get(t)),
        xMin = Math.min(...ns.map((n) => n.x)) - width / 2 - 12,
        xMax = Math.max(...ns.map((n) => n.x)) + width / 2 + 12,
        yMin = Math.min(...ns.map((n) => n.y)) - 8,
        yMax = Math.max(...ns.map((n) => n.y)) + height + 8;
      const fit = Math.min(1, view.clientWidth / (xMax - xMin), (view.clientHeight - 35) / (yMax - yMin));
      if (fit < 0.74) centerUnit(current);
      else scale(fit, (xMax + xMin) / 2, (yMax + yMin) / 2 + 12);
    }
    function updateTools() {
      const bar = root.querySelector('.ua-toolbar');
      bar.replaceChildren();
      function add(label, fn) {
        const b = document.createElement('button');
        b.type = 'button';
        b.textContent = label;
        b.onclick = fn;
        bar.append(b);
      }
      if (targets.length > 1)
        add('条件 ' + (index + 1) + ' / ' + targets.length + ' ›', () => {
          index = (index + 1) % targets.length;
          root.focusUnit(targets[index]);
        });
      add(fitted ? '近くを見る' : '全体を見る', () =>
        fitted ? root.focusUnit(targets[index] || current) : root.fitAll(),
      );
    }
    let drag = null,
      pinch = null,
      skip = false;
    const pointers = new Map(),
      dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
    function anchorZoom(next, x, y, ax, ay) {
      centered = null;
      scale(next);
      view.scrollLeft = ax * zoom + world.offsetLeft - x;
      view.scrollTop = ay * zoom + world.offsetTop - y;
      fitted = Math.abs(minScale() - zoom) < 0.001;
      updateTools();
    }
    view.onwheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      const r = view.getBoundingClientRect(),
        x = e.clientX - r.left,
        y = e.clientY - r.top;
      anchorZoom(
        zoom * Math.exp(-e.deltaY * 0.007),
        x,
        y,
        (view.scrollLeft + x - world.offsetLeft) / zoom,
        (view.scrollTop + y - world.offsetTop) / zoom,
      );
    };
    view.onpointerdown = (e) => {
      const r = view.getBoundingClientRect();
      const point = { x: e.clientX - r.left, y: e.clientY - r.top };
      pointers.set(e.pointerId, point);
      if (pointers.size === 1) {
        skip = false;
        drag = { ...point, sx: view.scrollLeft, sy: view.scrollTop };
      } else if (pointers.size === 2) {
        const [a, b] = pointers.values();
        pinch = {
          d: Math.max(1, dist(a, b)),
          z: zoom,
          ax: (view.scrollLeft + (a.x + b.x) / 2 - world.offsetLeft) / zoom,
          ay: (view.scrollTop + (a.y + b.y) / 2 - world.offsetTop) / zoom,
        };
        skip = true;
        drag = null;
        pointers.forEach((_, id) => view.setPointerCapture(id));
      }
    };
    view.onpointermove = (e) => {
      if (!pointers.has(e.pointerId)) return;
      const r = view.getBoundingClientRect();
      const point = { x: e.clientX - r.left, y: e.clientY - r.top };
      pointers.set(e.pointerId, point);
      if (pinch && pointers.size === 2) {
        const [a, b] = pointers.values();
        anchorZoom((pinch.z * dist(a, b)) / pinch.d, (a.x + b.x) / 2, (a.y + b.y) / 2, pinch.ax, pinch.ay);
      } else if (drag) {
        const dx = point.x - drag.x,
          dy = point.y - drag.y;
        if (Math.abs(dx) + Math.abs(dy) > 6) skip = true;
        if (skip) {
          centered = null;
          view.setPointerCapture(e.pointerId);
          view.scrollLeft = drag.sx - dx;
          view.scrollTop = drag.sy - dy;
        }
      }
    };
    function end(e) {
      if (!pointers.delete(e.pointerId)) return;
      pinch = null;
      const remaining = pointers.size === 1 ? pointers.values().next().value : null;
      drag = remaining ? { ...remaining, sx: view.scrollLeft, sy: view.scrollTop } : null;
    }
    view.onpointerup = view.onpointercancel = end;
    view.onpointerleave = (e) => {
      if (!view.hasPointerCapture(e.pointerId)) end(e);
    };
    view.addEventListener(
      'click',
      (e) => {
        if (skip) {
          e.preventDefault();
          e.stopPropagation();
          skip = false;
        }
      },
      true,
    );
    const resize = new ResizeObserver(() => {
      if (!root.isConnected || !view.clientWidth) return;
      if (fitted || zoom < minScale()) root.fitAll();
      else if (centered) centerUnit(centered);
    });
    resize.observe(view);
    updateTools();
    requestAnimationFrame(() => {
      if (root.isConnected && view.clientWidth) focusRequirements();
    });
    return root;
  };
})();
