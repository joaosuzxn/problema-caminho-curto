// ===========================================================================
// VISUALIZACAO do algoritmo de Dijkstra (desenho + animacao na tela).
// ---------------------------------------------------------------------------
// A LOGICA do algoritmo fica em dijkstra.js (que e carregado ANTES deste
// arquivo no index.html). Daqui usamos apenas:
//   - grafo, ORIGEM, INF  -> dados/constantes definidos em dijkstra.js
//   - gerarPassos(grafo, origem) -> a execucao do algoritmo, passo a passo
// Este arquivo NAO calcula caminho nenhum: so desenha o que o algoritmo
// produziu.
// ===========================================================================

// ---------------------------------------------------------------------------
// 1) POSICOES dos vertices na tela (coordenadas x,y - so para desenhar).
//    Isto e puramente visual; nao influencia no calculo do caminho.
// ---------------------------------------------------------------------------
const pos = {
  A: { x:  80, y: 210 },
  B: { x: 250, y:  80 },
  C: { x: 250, y: 340 },
  D: { x: 430, y: 210 },
  E: { x: 530, y:  80 },
};

// ---------------------------------------------------------------------------
// 2) DESENHO DO GRAFO (SVG)
// ---------------------------------------------------------------------------
const svg = document.getElementById('canvas');
const SVGNS = 'http://www.w3.org/2000/svg';
const edgeEls = {}; // "A-B" -> elemento line

function chaveAresta(a, b) { return [a, b].sort().join('-'); }

function desenharGrafo() {
  svg.innerHTML = '';

  // arestas (sem duplicar A-B / B-A)
  const feitas = new Set();
  for (const a in grafo) {
    for (const b in grafo[a]) {
      const k = chaveAresta(a, b);
      if (feitas.has(k)) continue;
      feitas.add(k);

      const line = document.createElementNS(SVGNS, 'line');
      line.setAttribute('x1', pos[a].x); line.setAttribute('y1', pos[a].y);
      line.setAttribute('x2', pos[b].x); line.setAttribute('y2', pos[b].y);
      line.setAttribute('class', 'edge');
      svg.appendChild(line);
      edgeEls[k] = line;

      const mx = (pos[a].x + pos[b].x) / 2;
      const my = (pos[a].y + pos[b].y) / 2;
      const t = document.createElementNS(SVGNS, 'text');
      t.setAttribute('x', mx); t.setAttribute('y', my - 4);
      t.setAttribute('class', 'edge-label'); t.setAttribute('text-anchor', 'middle');
      t.textContent = grafo[a][b];
      svg.appendChild(t);
    }
  }

  // nos
  for (const v in pos) {
    const g = document.createElementNS(SVGNS, 'g');
    g.dataset.node = v;

    const c = document.createElementNS(SVGNS, 'circle');
    c.setAttribute('cx', pos[v].x); c.setAttribute('cy', pos[v].y);
    c.setAttribute('r', 26); c.setAttribute('class', 'node-circle');
    g.appendChild(c);

    const lbl = document.createElementNS(SVGNS, 'text');
    lbl.setAttribute('x', pos[v].x); lbl.setAttribute('y', pos[v].y + 6);
    lbl.setAttribute('class', 'node-label');
    lbl.textContent = v;
    g.appendChild(lbl);

    const d = document.createElementNS(SVGNS, 'text');
    d.setAttribute('x', pos[v].x); d.setAttribute('y', pos[v].y - 34);
    d.setAttribute('class', 'node-dist');
    d.dataset.dist = v;
    g.appendChild(d);

    svg.appendChild(g);
  }
}

// ---------------------------------------------------------------------------
// 4) RENDERIZA UM PASSO
// ---------------------------------------------------------------------------
function render(p) {
  // reset visual das arestas
  for (const k in edgeEls) edgeEls[k].setAttribute('class', 'edge');

  // nos
  document.querySelectorAll('[data-node]').forEach(g => {
    const v = g.dataset.node;
    const circ = g.querySelector('.node-circle');
    let cls = 'node-circle';
    if (v === ORIGEM) cls += ' origin';
    if (p.visitado[v]) cls += ' visited';
    if (p.atual === v && p.tipo !== 'done') cls += ' current';
    circ.setAttribute('class', cls);

    const dEl = g.querySelector('[data-dist]');
    dEl.textContent = p.dist[v] === INF ? '∞' : p.dist[v];
  });

  // caminho definitivo: so marca de verde a aresta de um vertice ja
  // FINALIZADO (visitado). Como a distancia dele nao muda mais, o verde
  // fica fixo - nao "pula" durante os relaxamentos tentativos.
  for (const v in grafo) {
    if (v === ORIGEM || p.prev[v] === null || !p.visitado[v]) continue;
    edgeEls[chaveAresta(v, p.prev[v])].setAttribute('class', 'edge path');
  }

  // aresta sendo avaliada agora (amarela), desenhada por cima do verde
  if (p.tipo === 'relax' || p.tipo === 'check') {
    edgeEls[chaveAresta(p.atual, p.viz)].setAttribute('class', 'edge relax');
  }

  // tabela
  renderTabela(p);

  // log
  document.getElementById('log').innerHTML = p.msg;
}

function renderTabela(p) {
  const tbody = document.querySelector('#distTable tbody');
  tbody.innerHTML = '';
  for (const v in grafo) {
    const tr = document.createElement('tr');
    if (p.atual === v && p.tipo !== 'done') tr.className = 'current-row';
    else if (p.visitado[v]) tr.className = 'visited-row';

    const status = p.visitado[v]
      ? '<span class="badge visited">final</span>'
      : (p.atual === v ? '<span class="badge current">atual</span>' : '—');

    tr.innerHTML = `
      <td><b>${v}</b></td>
      <td>${p.dist[v] === INF ? '∞' : p.dist[v]}</td>
      <td>${p.prev[v] ?? '—'}</td>
      <td>${status}</td>`;
    tbody.appendChild(tr);
  }
}

// ---------------------------------------------------------------------------
// 5) CONTROLES
// ---------------------------------------------------------------------------
let passos = [], idx = 0, timer = null;
const btnPlay = document.getElementById('btnPlay');
const btnReset = document.getElementById('btnReset');
const VELOCIDADE = 1100; // ms entre cada passo da animacao

// avanca um passo da animacao
function proximo() {
  if (idx < passos.length - 1) {
    idx++;
    render(passos[idx]);
  }
  // chegou ao fim: para o cronometro
  if (idx >= passos.length - 1) {
    pausar();
  }
}

// inicia/retoma a animacao automatica
function tocar() {
  if (timer) return;                       // ja esta rodando
  if (idx >= passos.length - 1) prepara(); // se ja terminou, recomeca
  btnPlay.textContent = 'Pausar';
  timer = setInterval(proximo, VELOCIDADE);
}

function pausar() {
  clearInterval(timer); timer = null;
  btnPlay.textContent = idx >= passos.length - 1 ? 'Rodar de novo' : 'Continuar';
}

// (re)prepara o algoritmo do zero, sem comecar a tocar
function prepara() {
  clearInterval(timer); timer = null;
  passos = gerarPassos(grafo, ORIGEM);
  idx = 0;
  desenharGrafo();
  render(passos[0]);
}

btnPlay.addEventListener('click', () => { timer ? pausar() : tocar(); });
btnReset.addEventListener('click', () => { prepara(); tocar(); });

// ---------------------------------------------------------------------------
// 6) INICIO: apenas desenha o grafo no estado inicial (tudo infinito).
//    A comparacao so comeca quando o usuario clica em "Iniciar".
// ---------------------------------------------------------------------------
prepara();
