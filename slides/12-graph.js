/* Technical backup: the knowledge graph. Left, the whole graph at type level: one circle per kind of node (area = how
   many there are), one line per kind of link with its count. Right, one real path read from the graph. Every count and
   name comes from TECH_DATA.graph (build_tech_data.py reads data/local/elia_kg.duckdb, built 10 December 2026). */
(function () {
  'use strict';
  const G = (window.TECH_DATA || {}).graph;
  if (!G) { console.error('[deck] tech_data.js is missing: run build_tech_data.py'); return; }
  const fmt = n => Number(n).toLocaleString('en-GB');
  const r = n => Math.max(15, Math.round(5.2 * Math.sqrt(n)));
  const N = {
    Asset: { x: 170, y: 250, name: 'Plants and lines', lx: 0, ly: -1 },
    Area: { x: 170, y: 520, name: 'Zones', lx: 1, ly: 0 },
    Company: { x: 560, y: 290, name: 'Companies', lx: 0, ly: 1 },
    Role: { x: 640, y: 40, name: 'Roles', lx: 1, ly: 0 },
    Document: { x: 960, y: 200, name: 'Meeting minutes', lx: 0, ly: -1 },
    Topic: { x: 840, y: 510, name: 'Topics', lx: 1, ly: 0 },
  };
  Object.keys(N).forEach(k => { N[k].n = G.nodes[k]; N[k].r = r(G.nodes[k]); });
  const E = [
    ['Company', 'Asset', [`owns ${G.edges.OWNS}`, `operates ${G.edges.OPERATES}`, `balances ${G.edges.RESPONSIBLE_FOR}`]],
    ['Asset', 'Area', [`connects ${G.edges.CONNECTS}`]],
    ['Company', 'Role', [`has a role ${G.edges.HAS_ROLE}`]],
    ['Document', 'Company', [`names ${G.mentions.Company}`]],
    ['Document', 'Topic', [`discusses ${G.mentions.Topic}`]],
    ['Company', 'Topic', [`takes a position ${G.edges.POSITION_ON}`], 0.72],
  ];
  const edge = ([a, b, labels, t = 0.5]) => {
    const A = N[a], B = N[b], mx = A.x + (B.x - A.x) * t, my = A.y + (B.y - A.y) * t;
    const vertical = Math.abs(A.x - B.x) < 40;
    const text = labels.map((t, i) => {
      const x = vertical ? mx + 16 : mx, y = vertical ? my + 7 + (i - (labels.length - 1) / 2) * 26 : my - 14 - (labels.length - 1 - i) * 26;
      return `<text class="gr-el${vertical ? '' : ' mid'}" x="${x}" y="${y}">${t.replace(/ (\d+)$/, ' <tspan class="n">$1</tspan>')}</text>`;
    }).join('');
    return `<path class="gr-e" d="M${A.x} ${A.y}L${B.x} ${B.y}"/>${text}`;
  };
  const node = k => {
    const o = N[k], big = o.r >= 26;
    const lab = o.lx ? `<text class="gr-nl" x="${o.x + o.r + 26}" y="${o.y + 9}">${o.name}${big ? '' : ` <tspan class="n">${o.n}</tspan>`}</text>`
      : `<text class="gr-nl mid" x="${o.x}" y="${o.ly > 0 ? o.y + o.r + 46 : o.y - o.r - 22}">${o.name}</text>`;
    return `<g class="gr-n" data-k="${k}"><circle class="ring" cx="${o.x}" cy="${o.y}" r="${o.r + 9}"/><circle class="dot" cx="${o.x}" cy="${o.y}" r="${o.r}"/>${big ? `<text class="gr-nn" x="${o.x}" y="${o.y + 11}">${o.n}</text>` : ''}${lab}</g>`;
  };
  const X = G.example, PX = 1250;                              // the real path, drawn top to bottom
  const src = t => (/EIC/.test(t) ? 'ENTSO-E EIC register' : t.split(',')[0] + ' article');
  const rel = { OWNS: 'owned by', OPERATES: 'operated by', RESPONSIBLE_FOR: 'balanced by' };
  const short = t => t.replace(/ \(.*\)/, '');

  Deck.register({
    id: 'graph', order: 92, hidden: true, title: 'Knowledge graph', tag: 'Technical', steps: 3,
    notes: {
      title: 'Technical backup: the knowledge graph',
      script: `The graph answers one question the data alone cannot: who is behind an installation. It holds ${fmt(G.n_nodes)} nodes and ${fmt(G.n_edges)} links: companies, power plants and tie-lines, bidding zones, market roles, topics, and the public minutes of Elia's Users Group. One real path: ${X.asset} is owned and balanced by ${X.company}, which is a balance responsible party and a balancing service provider, took ${X.positions} positions and is named in ${X.mentions} minutes. Every link names the public source it was read from.`,
      notes: [
        `Counts read from the graph file built ${G.built_utc}: ${Object.entries(G.nodes).map(([k, v]) => `${k} ${v}`).join(', ')}. Links: ${Object.entries(G.edges).map(([k, v]) => `${k} ${v}`).join(', ')}. Links without a named source: ${G.edges_without_source}.`,
        '"Balances" is the responsible party in the ENTSO-E EIC register, usually the balance responsible party, which is not always the owner.',
        'The loader refuses a node or a link without source name, address, date, retrieval time and evidence level. There is no node type for persons, and no cause-and-effect link: the app only says an outage "coincided with" a price.',
        'Where the app uses it: the "parties involved" lanes of an answer (installation, then who owns, operates and balances it), the panel "from outage to party" of a day, and the technology of a unit as a fact for the rules.',
        'Honest limits: the documents in the graph today are Users Group minutes, not news. On 7 December the stored answer shows no company, because the outage table was not in the local copy of the data. The path on this slide is read from the graph, not from that answer, and says nothing about the price.',
        'Storage: one DuckDB file with two tables (nodes and links), rebuilt from reference files; the app only reads it.',
      ],
    },
    html: `
      <h2 class="title" data-b="0">Every link in the graph<br>names its source.</h2>
      <p class="gr-count label" data-b="0"><b>${fmt(G.n_nodes)}</b> nodes · <b>${fmt(G.n_edges)}</b> links · <b>${G.edges_without_source}</b> without a source</p>
      <svg class="gr-svg" width="1728" height="620" viewBox="0 0 1728 620">
        <g data-b="0">${E.map(edge).join('')}${Object.keys(N).map(node).join('')}</g>
        <g data-b="1">
          <path class="gr-div" d="M1150 0V600"/>
          <text class="gr-k" x="${PX - 20}" y="14">ONE REAL PATH</text>
          <path class="gr-pe" d="M${PX} 86V600M${PX} 300H${PX + 44}M${PX} 430H${PX + 44}M${PX} 515H${PX + 44}M${PX} 600H${PX + 44}"/>
          <circle class="gr-pd" cx="${PX}" cy="86" r="17"/>
          <text class="gr-pn" x="${PX + 40}" y="80">${X.asset}</text>
          <text class="gr-ps" x="${PX + 40}" y="112">${X.technology.toLowerCase()}, ${fmt(X.mw)} MW</text>
          ${X.links.map((l, i) => `<text class="gr-pl" x="${PX + 40}" y="${178 + i * 62}">${rel[l.rel]}</text><text class="gr-src caption" x="${PX + 40}" y="${204 + i * 62}">source: ${src(l.source)}</text>`).join('')}
          <circle class="gr-pd" cx="${PX + 44}" cy="300" r="17"/>
          <text class="gr-pn" x="${PX + 78}" y="310">${X.company}</text>
          <circle class="gr-pd s" cx="${PX + 44}" cy="430" r="10"/>
          <text class="gr-pl" x="${PX + 78}" y="426">roles</text><text class="gr-ps" x="${PX + 78}" y="456">${X.roles.map(short).join(', ')}</text>
          <circle class="gr-pd s" cx="${PX + 44}" cy="515" r="10"/>
          <text class="gr-pl" x="${PX + 78}" y="523"><tspan class="n">${X.positions}</tspan> positions on topics</text>
          <circle class="gr-pd s" cx="${PX + 44}" cy="600" r="10"/>
          <text class="gr-pl" x="${PX + 78}" y="608">named in <tspan class="n">${X.mentions}</tspan> minutes</text>
        </g>
      </svg>
      <p class="gr-lead lead" data-b="2">No source, no link. No persons. No cause-and-effect links.</p>
      <p class="src">Evidence Desk knowledge graph (data/local/elia_kg.duckdb), built ${G.built_utc.slice(0, 10)} from public registers and documents · circle area = number of nodes</p>`,
  });
})();
