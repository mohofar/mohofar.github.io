/* Geometry toolkit for the lab: pure functions on typed arrays (positions in mm, triangle indices).
   Runs in the browser (window.Geo) and in Node for tests (module.exports). No DOM, no three.js. */
(function (root) {
  'use strict';

  function rng(seed) {                       // mulberry32: small, seeded, deterministic
    let a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function bbox(pos) {
    const mn = [Infinity, Infinity, Infinity], mx = [-Infinity, -Infinity, -Infinity];
    for (let i = 0; i < pos.length; i += 3) {
      for (let k = 0; k < 3; k++) {
        const v = pos[i + k];
        if (v < mn[k]) mn[k] = v;
        if (v > mx[k]) mx[k] = v;
      }
    }
    return { min: mn, max: mx };
  }

  /* ---------- topology ---------- */
  function adjacency(n, idx) {                // CSR list of unique vertex neighbours
    const sets = new Array(n);
    for (let i = 0; i < n; i++) sets[i] = [];
    const add = (a, b) => { if (sets[a].indexOf(b) < 0) sets[a].push(b); };
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t], b = idx[t + 1], c = idx[t + 2];
      add(a, b); add(b, a); add(b, c); add(c, b); add(c, a); add(a, c);
    }
    const start = new Int32Array(n + 1);
    for (let i = 0; i < n; i++) start[i + 1] = start[i] + sets[i].length;
    const nbr = new Int32Array(start[n]);
    for (let i = 0; i < n; i++) nbr.set(sets[i], start[i]);
    return { start, nbr };
  }

  function edgeStats(n, idx, pos) {           // open (boundary) edges and their segments
    const count = new Map();
    for (let t = 0; t < idx.length; t += 3) {
      for (let e = 0; e < 3; e++) {
        const a = idx[t + e], b = idx[t + (e + 1) % 3];
        const key = a < b ? a * n + b : b * n + a;
        count.set(key, (count.get(key) || 0) + 1);
      }
    }
    const segs = [];
    let edges = 0;
    count.forEach((c, key) => {
      edges++;
      if (c === 1) {
        const a = Math.floor(key / n), b = key % n;
        segs.push(pos[a * 3], pos[a * 3 + 1], pos[a * 3 + 2], pos[b * 3], pos[b * 3 + 1], pos[b * 3 + 2]);
      }
    });
    return { edges, open: segs.length / 6, openSegs: new Float32Array(segs) };
  }

  function components(n, idx) {
    const p = new Int32Array(n);
    for (let i = 0; i < n; i++) p[i] = i;
    const find = (x) => { while (p[x] !== x) { p[x] = p[p[x]]; x = p[x]; } return x; };
    const unite = (a, b) => { a = find(a); b = find(b); if (a !== b) p[a] = b; };
    const used = new Uint8Array(n);
    for (let t = 0; t < idx.length; t += 3) {
      unite(idx[t], idx[t + 1]); unite(idx[t + 1], idx[t + 2]);
      used[idx[t]] = used[idx[t + 1]] = used[idx[t + 2]] = 1;
    }
    let c = 0;
    for (let i = 0; i < n; i++) if (used[i] && find(i) === i) c++;
    return c;
  }

  function vertexNormals(pos, idx) {
    const nrm = new Float32Array(pos.length);
    for (let t = 0; t < idx.length; t += 3) {
      const a = idx[t] * 3, b = idx[t + 1] * 3, c = idx[t + 2] * 3;
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
      const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const v of [a, b, c]) { nrm[v] += nx; nrm[v + 1] += ny; nrm[v + 2] += nz; }
    }
    for (let i = 0; i < nrm.length; i += 3) {
      const l = Math.hypot(nrm[i], nrm[i + 1], nrm[i + 2]) || 1;
      nrm[i] /= l; nrm[i + 1] /= l; nrm[i + 2] /= l;
    }
    return nrm;
  }

  /* ---------- smoothing, simplification, curvature ---------- */
  function taubin(pos, adj, iters, lam, mu) {   // volume-preserving smoothing (Taubin 1995)
    lam = lam || 0.5; mu = mu || -0.53;
    let p = Float32Array.from(pos), q = new Float32Array(pos.length);
    const n = pos.length / 3;
    for (let it = 0; it < iters; it++) {
      for (const f of [lam, mu]) {
        for (let i = 0; i < n; i++) {
          const s = adj.start[i], e = adj.start[i + 1], k = e - s;
          if (!k) { q[i * 3] = p[i * 3]; q[i * 3 + 1] = p[i * 3 + 1]; q[i * 3 + 2] = p[i * 3 + 2]; continue; }
          let ax = 0, ay = 0, az = 0;
          for (let j = s; j < e; j++) { const v = adj.nbr[j] * 3; ax += p[v]; ay += p[v + 1]; az += p[v + 2]; }
          ax /= k; ay /= k; az /= k;
          q[i * 3] = p[i * 3] + f * (ax - p[i * 3]);
          q[i * 3 + 1] = p[i * 3 + 1] + f * (ay - p[i * 3 + 1]);
          q[i * 3 + 2] = p[i * 3 + 2] + f * (az - p[i * 3 + 2]);
        }
        const tmp = p; p = q; q = tmp;
      }
    }
    return p;
  }

  function cluster(pos, idx, cell) {          // vertex-clustering simplification on a uniform grid
    if (!(cell > 0)) return { pos: Float32Array.from(pos), idx: Uint32Array.from(idx) };
    const n = pos.length / 3, map = new Map(), id = new Int32Array(n), sum = [];
    for (let i = 0; i < n; i++) {
      const ix = Math.floor(pos[i * 3] / cell) + 1024, iy = Math.floor(pos[i * 3 + 1] / cell) + 1024, iz = Math.floor(pos[i * 3 + 2] / cell) + 1024;
      const key = (ix * 2048 + iy) * 2048 + iz;
      let k = map.get(key);
      if (k === undefined) { k = sum.length / 4; map.set(key, k); sum.push(0, 0, 0, 0); }
      id[i] = k;
      sum[k * 4] += pos[i * 3]; sum[k * 4 + 1] += pos[i * 3 + 1]; sum[k * 4 + 2] += pos[i * 3 + 2]; sum[k * 4 + 3]++;
    }
    const m = sum.length / 4, np = new Float32Array(m * 3);
    for (let k = 0; k < m; k++) { const c = sum[k * 4 + 3]; np[k * 3] = sum[k * 4] / c; np[k * 3 + 1] = sum[k * 4 + 1] / c; np[k * 3 + 2] = sum[k * 4 + 2] / c; }
    const seen = new Set(), out = [];
    for (let t = 0; t < idx.length; t += 3) {
      const a = id[idx[t]], b = id[idx[t + 1]], c = id[idx[t + 2]];
      if (a === b || b === c || a === c) continue;
      const s = [a, b, c].sort((x, y) => x - y), key = (s[0] * m + s[1]) * m + s[2];
      if (seen.has(key)) continue;
      seen.add(key); out.push(a, b, c);
    }
    return { pos: np, idx: Uint32Array.from(out) };
  }

  function curvature(pos, nrm, adj) {          // umbrella operator against the normal: + convex, - concave
    const n = pos.length / 3, out = new Float32Array(n);
    for (let i = 0; i < n; i++) {
      const s = adj.start[i], e = adj.start[i + 1], k = e - s;
      if (!k) continue;
      let ax = 0, ay = 0, az = 0, el = 0;
      for (let j = s; j < e; j++) {
        const v = adj.nbr[j] * 3;
        ax += pos[v]; ay += pos[v + 1]; az += pos[v + 2];
        el += Math.hypot(pos[v] - pos[i * 3], pos[v + 1] - pos[i * 3 + 1], pos[v + 2] - pos[i * 3 + 2]);
      }
      ax = ax / k - pos[i * 3]; ay = ay / k - pos[i * 3 + 1]; az = az / k - pos[i * 3 + 2]; el /= k;
      out[i] = -(ax * nrm[i * 3] + ay * nrm[i * 3 + 1] + az * nrm[i * 3 + 2]) / Math.max(el * el, 1e-6);
    }
    return out;
  }

  /* ---------- sampling and nearest neighbours ---------- */
  function sample(pos, idx, n, rand) {        // area-weighted points on the surface
    const nt = idx.length / 3, cum = new Float64Array(nt);
    let tot = 0;
    for (let t = 0; t < nt; t++) {
      const a = idx[t * 3] * 3, b = idx[t * 3 + 1] * 3, c = idx[t * 3 + 2] * 3;
      const ux = pos[b] - pos[a], uy = pos[b + 1] - pos[a + 1], uz = pos[b + 2] - pos[a + 2];
      const vx = pos[c] - pos[a], vy = pos[c + 1] - pos[a + 1], vz = pos[c + 2] - pos[a + 2];
      tot += 0.5 * Math.hypot(uy * vz - uz * vy, uz * vx - ux * vz, ux * vy - uy * vx);
      cum[t] = tot;
    }
    const out = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const r = rand() * tot;
      let lo = 0, hi = nt - 1;
      while (lo < hi) { const mid = (lo + hi) >> 1; if (cum[mid] < r) lo = mid + 1; else hi = mid; }
      const a = idx[lo * 3] * 3, b = idx[lo * 3 + 1] * 3, c = idx[lo * 3 + 2] * 3;
      let u = rand(), v = rand();
      if (u + v > 1) { u = 1 - u; v = 1 - v; }
      for (let k = 0; k < 3; k++) out[i * 3 + k] = pos[a + k] + u * (pos[b + k] - pos[a + k]) + v * (pos[c + k] - pos[a + k]);
    }
    return { pts: out, area: tot };
  }

  function nnBrute(A, B) {                    // for each point of A, index of the nearest point of B
    const na = A.length / 3, nb = B.length / 3, out = new Int32Array(na);
    for (let i = 0; i < na; i++) {
      const x = A[i * 3], y = A[i * 3 + 1], z = A[i * 3 + 2];
      let best = Infinity, bi = 0;
      for (let j = 0; j < nb; j++) {
        const dx = B[j * 3] - x, dy = B[j * 3 + 1] - y, dz = B[j * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz;
        if (d < best) { best = d; bi = j; }
      }
      out[i] = bi;
    }
    return out;
  }

  function PointGrid(P, cell) {               // uniform hash grid over points
    const n = P.length / 3, bb = bbox(P);
    this.P = P; this.cell = cell; this.o = bb.min;
    this.dim = [0, 1, 2].map((k) => Math.max(1, Math.floor((bb.max[k] - bb.min[k]) / cell) + 1));
    const nc = this.dim[0] * this.dim[1] * this.dim[2];
    const cnt = new Int32Array(nc + 1), cid = new Int32Array(n);
    for (let i = 0; i < n; i++) { const c = this.cellOf(P[i * 3], P[i * 3 + 1], P[i * 3 + 2]); cid[i] = c; cnt[c + 1]++; }
    for (let c = 0; c < nc; c++) cnt[c + 1] += cnt[c];
    const fill = cnt.slice(0, nc), items = new Int32Array(n);
    for (let i = 0; i < n; i++) items[fill[cid[i]]++] = i;
    this.start = cnt; this.items = items;
  }
  PointGrid.prototype.cellOf = function (x, y, z) {
    const d = this.dim, c = this.cell, o = this.o;
    const i = Math.min(d[0] - 1, Math.max(0, Math.floor((x - o[0]) / c)));
    const j = Math.min(d[1] - 1, Math.max(0, Math.floor((y - o[1]) / c)));
    const k = Math.min(d[2] - 1, Math.max(0, Math.floor((z - o[2]) / c)));
    return (i * d[1] + j) * d[2] + k;
  };
  PointGrid.prototype.nearest = function (x, y, z) {
    const d = this.dim, c = this.cell, o = this.o, P = this.P;
    const ci = Math.floor((x - o[0]) / c), cj = Math.floor((y - o[1]) / c), ck = Math.floor((z - o[2]) / c);
    let best = Infinity, bi = -1;
    const maxR = Math.max(d[0], d[1], d[2]) + 1;
    for (let r = 0; r <= maxR; r++) {
      for (let i = ci - r; i <= ci + r; i++) {
        if (i < 0 || i >= d[0]) continue;
        for (let j = cj - r; j <= cj + r; j++) {
          if (j < 0 || j >= d[1]) continue;
          for (let k = ck - r; k <= ck + r; k++) {
            if (k < 0 || k >= d[2]) continue;
            if (Math.max(Math.abs(i - ci), Math.abs(j - cj), Math.abs(k - ck)) !== r) continue;   // shell only
            const cc = (i * d[1] + j) * d[2] + k;
            for (let s = this.start[cc]; s < this.start[cc + 1]; s++) {
              const q = this.items[s] * 3, dx = P[q] - x, dy = P[q + 1] - y, dz = P[q + 2] - z, dd = dx * dx + dy * dy + dz * dz;
              if (dd < best) { best = dd; bi = this.items[s]; }
            }
          }
        }
      }
      if (bi >= 0 && Math.sqrt(best) <= r * c) break;     // nothing in an outer shell can be closer
    }
    return bi;
  };
  function nnGrid(A, B, cell) {
    const g = new PointGrid(B, cell), na = A.length / 3, out = new Int32Array(na);
    for (let i = 0; i < na; i++) out[i] = g.nearest(A[i * 3], A[i * 3 + 1], A[i * 3 + 2]);
    return out;
  }

  /* ---------- exact point-to-surface distance (for simplification error) ---------- */
  function closestOnTri(px, py, pz, a, b, c) { // Ericson, Real-Time Collision Detection 5.1.5; returns squared distance
    const abx = b[0] - a[0], aby = b[1] - a[1], abz = b[2] - a[2], acx = c[0] - a[0], acy = c[1] - a[1], acz = c[2] - a[2];
    const apx = px - a[0], apy = py - a[1], apz = pz - a[2];
    const d1 = abx * apx + aby * apy + abz * apz, d2 = acx * apx + acy * apy + acz * apz;
    let qx, qy, qz;
    if (d1 <= 0 && d2 <= 0) { qx = a[0]; qy = a[1]; qz = a[2]; }
    else {
      const bpx = px - b[0], bpy = py - b[1], bpz = pz - b[2];
      const d3 = abx * bpx + aby * bpy + abz * bpz, d4 = acx * bpx + acy * bpy + acz * bpz;
      if (d3 >= 0 && d4 <= d3) { qx = b[0]; qy = b[1]; qz = b[2]; }
      else {
        const vc = d1 * d4 - d3 * d2;
        if (vc <= 0 && d1 >= 0 && d3 <= 0) { const v = d1 / (d1 - d3); qx = a[0] + v * abx; qy = a[1] + v * aby; qz = a[2] + v * abz; }
        else {
          const cpx = px - c[0], cpy = py - c[1], cpz = pz - c[2];
          const d5 = abx * cpx + aby * cpy + abz * cpz, d6 = acx * cpx + acy * cpy + acz * cpz;
          if (d6 >= 0 && d5 <= d6) { qx = c[0]; qy = c[1]; qz = c[2]; }
          else {
            const vb = d5 * d2 - d1 * d6;
            if (vb <= 0 && d2 >= 0 && d6 <= 0) { const w = d2 / (d2 - d6); qx = a[0] + w * acx; qy = a[1] + w * acy; qz = a[2] + w * acz; }
            else {
              const va = d3 * d6 - d5 * d4;
              if (va <= 0 && (d4 - d3) >= 0 && (d5 - d6) >= 0) {
                const w = (d4 - d3) / ((d4 - d3) + (d5 - d6));
                qx = b[0] + w * (c[0] - b[0]); qy = b[1] + w * (c[1] - b[1]); qz = b[2] + w * (c[2] - b[2]);
              } else {
                const den = 1 / (va + vb + vc), v = vb * den, w = vc * den;
                qx = a[0] + abx * v + acx * w; qy = a[1] + aby * v + acy * w; qz = a[2] + abz * v + acz * w;
              }
            }
          }
        }
      }
    }
    const dx = px - qx, dy = py - qy, dz = pz - qz;
    return dx * dx + dy * dy + dz * dz;
  }

  function surfaceError(origPos, pos, idx, cell) { // distance from each original vertex to the new surface
    cell = cell || 4;
    const nt = idx.length / 3, bb = bbox(pos);
    const o = [bb.min[0] - cell, bb.min[1] - cell, bb.min[2] - cell];
    const d = [0, 1, 2].map((k) => Math.floor((bb.max[k] - o[k]) / cell) + 2);
    const cells = new Map();
    const tri = (t, k) => [pos[idx[t * 3 + k] * 3], pos[idx[t * 3 + k] * 3 + 1], pos[idx[t * 3 + k] * 3 + 2]];
    for (let t = 0; t < nt; t++) {
      const v = [tri(t, 0), tri(t, 1), tri(t, 2)];
      const lo = [0, 1, 2].map((k) => Math.floor((Math.min(v[0][k], v[1][k], v[2][k]) - o[k]) / cell));
      const hi = [0, 1, 2].map((k) => Math.floor((Math.max(v[0][k], v[1][k], v[2][k]) - o[k]) / cell));
      for (let i = lo[0]; i <= hi[0]; i++) for (let j = lo[1]; j <= hi[1]; j++) for (let k = lo[2]; k <= hi[2]; k++) {
        const key = (i * d[1] + j) * d[2] + k;
        let arr = cells.get(key);
        if (!arr) { arr = []; cells.set(key, arr); }
        arr.push(t);
      }
    }
    const n = origPos.length / 3, err = new Float32Array(n);
    let sum = 0, mx = 0;
    const stamp = new Int32Array(nt).fill(-1);
    for (let p = 0; p < n; p++) {
      const x = origPos[p * 3], y = origPos[p * 3 + 1], z = origPos[p * 3 + 2];
      const ci = Math.floor((x - o[0]) / cell), cj = Math.floor((y - o[1]) / cell), ck = Math.floor((z - o[2]) / cell);
      let best = Infinity;
      for (let r = 0; r <= 6; r++) {
        for (let i = ci - r; i <= ci + r; i++) for (let j = cj - r; j <= cj + r; j++) for (let k = ck - r; k <= ck + r; k++) {
          if (Math.max(Math.abs(i - ci), Math.abs(j - cj), Math.abs(k - ck)) !== r) continue;
          const arr = cells.get((i * d[1] + j) * d[2] + k);
          if (!arr) continue;
          for (const t of arr) {
            if (stamp[t] === p) continue;
            stamp[t] = p;
            const dd = closestOnTri(x, y, z, tri(t, 0), tri(t, 1), tri(t, 2));
            if (dd < best) best = dd;
          }
        }
        if (best < Infinity && Math.sqrt(best) <= r * cell) break;
      }
      const e = Math.sqrt(best);
      err[p] = e; sum += e; if (e > mx) mx = e;
    }
    return { err, mean: sum / n, max: mx };
  }

  /* ---------- slicing ---------- */
  function section(pos, idx, axis, c) {       // plane axis = c; returns 3D segments and chained loops
    const n = pos.length / 3, nt = idx.length / 3;
    const off = (v) => { const d = pos[v * 3 + axis] - c; return d === 0 ? 1e-7 : d; };
    const keyOf = new Map(), pts = [], segA = [], segB = [];
    const point = (u, v) => {
      if (u > v) { const t = u; u = v; v = t; }
      const key = u * n + v;
      let id = keyOf.get(key);
      if (id !== undefined) return id;
      const du = off(u), dv = off(v), s = du / (du - dv);
      id = pts.length / 3;
      pts.push(pos[u * 3] + s * (pos[v * 3] - pos[u * 3]), pos[u * 3 + 1] + s * (pos[v * 3 + 1] - pos[u * 3 + 1]), pos[u * 3 + 2] + s * (pos[v * 3 + 2] - pos[u * 3 + 2]));
      keyOf.set(key, id);
      return id;
    };
    for (let t = 0; t < nt; t++) {
      const a = idx[t * 3], b = idx[t * 3 + 1], cc = idx[t * 3 + 2];
      const da = off(a) > 0, db = off(b) > 0, dc = off(cc) > 0;
      if (da === db && db === dc) continue;
      const ids = [];
      if (da !== db) ids.push(point(a, b));
      if (db !== dc) ids.push(point(b, cc));
      if (dc !== da) ids.push(point(cc, a));
      if (ids.length === 2) { segA.push(ids[0]); segB.push(ids[1]); }
    }
    const np = pts.length / 3, inc = new Array(np);
    for (let i = 0; i < np; i++) inc[i] = [];
    for (let s = 0; s < segA.length; s++) { inc[segA[s]].push(s); inc[segB[s]].push(s); }
    const used = new Uint8Array(segA.length), loops = [];
    const walk = (startPt, fromSeg, list) => {
      let cur = startPt, prev = fromSeg;
      for (;;) {
        let next = -1;
        for (const s of inc[cur]) if (!used[s] && s !== prev) { next = s; break; }
        if (next < 0) return false;
        used[next] = 1;
        const other = segA[next] === cur ? segB[next] : segA[next];
        if (other === list.first) return true;
        list.push(other); cur = other; prev = next;
      }
    };
    for (let s = 0; s < segA.length; s++) {
      if (used[s]) continue;
      used[s] = 1;
      const list = [segA[s], segB[s]];
      list.first = segA[s];
      const closed = walk(segB[s], s, list);
      if (!closed) {                             // open polyline: extend backwards from the start too
        const back = [];
        back.first = -1;
        walk(segA[s], s, back);
        list.unshift.apply(list, back.reverse());
      }
      loops.push({ ids: list.slice(), closed });
    }
    const P = new Float32Array(pts);
    return {
      pts: P,
      segs: (() => { const o = new Float32Array(segA.length * 6); for (let s = 0; s < segA.length; s++) { o.set(P.subarray(segA[s] * 3, segA[s] * 3 + 3), s * 6); o.set(P.subarray(segB[s] * 3, segB[s] * 3 + 3), s * 6 + 3); } return o; })(),
      loops,
    };
  }

  /* ---------- sphere fit and femoral heads ---------- */
  function solve4(A, b) {                     // Gaussian elimination with partial pivoting
    const M = A.map((row, i) => row.concat([b[i]]));
    for (let c = 0; c < 4; c++) {
      let p = c;
      for (let r = c + 1; r < 4; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-12) return null;
      const t = M[c]; M[c] = M[p]; M[p] = t;
      for (let r = 0; r < 4; r++) {
        if (r === c) continue;
        const f = M[r][c] / M[c][c];
        for (let k = c; k < 5; k++) M[r][k] -= f * M[c][k];
      }
    }
    return M.map((row, i) => row[4] / row[i]);
  }

  function fitSphere(P, ids) {                // algebraic least squares on points P[ids]
    const m = ids.length;
    if (m < 6) return null;
    let mx = 0, my = 0, mz = 0;
    for (const i of ids) { mx += P[i * 3]; my += P[i * 3 + 1]; mz += P[i * 3 + 2]; }
    mx /= m; my /= m; mz /= m;
    const A = [[0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]], b = [0, 0, 0, 0];
    for (const i of ids) {
      const x = P[i * 3] - mx, y = P[i * 3 + 1] - my, z = P[i * 3 + 2] - mz;
      const row = [2 * x, 2 * y, 2 * z, 1], rhs = x * x + y * y + z * z;
      for (let r = 0; r < 4; r++) { b[r] += row[r] * rhs; for (let k = 0; k < 4; k++) A[r][k] += row[r] * row[k]; }
    }
    const s = solve4(A, b);
    if (!s) return null;
    const r2 = s[3] + s[0] * s[0] + s[1] * s[1] + s[2] * s[2];
    if (!(r2 > 0)) return null;
    return { c: [s[0] + mx, s[1] + my, s[2] + mz], r: Math.sqrt(r2) };
  }

  function femoralHeads(femur, pelvis) {      // one sphere per side, seeded where the femur meets the socket
    const F = femur.pos, Pp = pelvis.pos, out = [];
    for (const side of [-1, 1]) {
      const fi = [], pi = [];
      for (let i = 0; i < F.length / 3; i++) if (F[i * 3] * side > 0) fi.push(i);
      for (let i = 0; i < Pp.length / 3; i += 2) if (Pp[i * 3] * side > 0) pi.push(i);
      if (fi.length < 60 || pi.length < 60) continue;
      const dist = fi.map((i) => {
        const x = F[i * 3], y = F[i * 3 + 1], z = F[i * 3 + 2];
        let best = Infinity;
        for (const j of pi) { const dx = Pp[j * 3] - x, dy = Pp[j * 3 + 1] - y, dz = Pp[j * 3 + 2] - z, d = dx * dx + dy * dy + dz * dz; if (d < best) best = d; }
        return best;
      });
      const order = fi.map((_, k) => k).sort((a, b) => dist[a] - dist[b]);
      const seeds = order.slice(0, Math.max(40, Math.round(fi.length * 0.06))).map((k) => fi[k]);
      let fit = fitSphere(F, seeds);
      const sane = (f) => f && f.r > 2 && f.r < 40 && isFinite(f.c[0]);
      if (!sane(fit)) {
        let cx = 0, cy = 0, cz = 0;
        for (const i of seeds) { cx += F[i * 3]; cy += F[i * 3 + 1]; cz += F[i * 3 + 2]; }
        fit = { c: [cx / seeds.length, cy / seeds.length, cz / seeds.length], r: 8 };
      }
      for (let it = 0; it < 6; it++) {
        const band = Math.max(1.0, 0.12 * fit.r), inl = [];
        for (const i of fi) {
          const d = Math.hypot(F[i * 3] - fit.c[0], F[i * 3 + 1] - fit.c[1], F[i * 3 + 2] - fit.c[2]);
          if (Math.abs(d - fit.r) < band) inl.push(i);
        }
        if (inl.length < 25) break;
        const nf = fitSphere(F, inl);
        if (!sane(nf)) break;
        fit = nf;
      }
      out.push({ side, c: fit.c, r: fit.r });
    }
    return out;
  }

  /* ---------- quantisation (engineering room) ---------- */
  function quantize(pos, bits) {
    const bb = bbox(pos), levels = Math.pow(2, bits) - 1, q = new Float32Array(pos.length), err = new Float32Array(pos.length / 3);
    const step = [0, 1, 2].map((k) => (bb.max[k] - bb.min[k]) / levels || 1);
    let sum = 0, mx = 0;
    for (let i = 0; i < pos.length / 3; i++) {
      let e2 = 0;
      for (let k = 0; k < 3; k++) {
        const v = pos[i * 3 + k], qq = bb.min[k] + Math.round((v - bb.min[k]) / step[k]) * step[k];
        q[i * 3 + k] = qq; e2 += (v - qq) * (v - qq);
      }
      const e = Math.sqrt(e2); err[i] = e; sum += e; if (e > mx) mx = e;
    }
    return { pos: q, err, mean: sum / err.length, max: mx, bytes: Math.ceil(pos.length * bits / 8) };
  }

  const Geo = { rng, bbox, adjacency, edgeStats, components, vertexNormals, taubin, cluster, curvature, sample,
    nnBrute, nnGrid, PointGrid, closestOnTri, surfaceError, section, fitSphere, femoralHeads, quantize };
  if (typeof module !== 'undefined' && module.exports) module.exports = Geo;
  else root.Geo = Geo;
})(typeof window !== 'undefined' ? window : globalThis);
