// ===========================================================================
// ALGORITMO DE DIJKSTRA - Caminho Mais Curto
// ---------------------------------------------------------------------------
// Esta e a LOGICA do trabalho (parte avaliada). Nao depende de nada visual:
// nao usa HTML, SVG, nem o navegador. E o algoritmo puro.
//
// O algoritmo de Dijkstra encontra o caminho de menor custo (mais curto) a
// partir de um vertice de origem para todos os outros vertices de um grafo
// com pesos NAO-NEGATIVOS nas arestas.
// ===========================================================================

const INF = Infinity; // representa "distancia ainda desconhecida" (infinito)

// ---------------------------------------------------------------------------
// 1) DADOS DE ENTRADA: o grafo (lista de adjacencia) e o vertice de origem.
//    Cada vertice aponta para seus vizinhos no formato  vizinho => peso.
//    Ex.: de "A" pode-se ir para "B" (custo 4) e para "C" (custo 2).
// ---------------------------------------------------------------------------
const grafo = {
  A: { B: 4, C: 2 },
  B: { A: 4, C: 1, D: 5, E: 10 },
  C: { A: 2, B: 1, D: 8 },
  D: { B: 5, C: 8, E: 2 },
  E: { B: 10, D: 2 },
};
const ORIGEM = 'A';

// ---------------------------------------------------------------------------
// 2) ALGORITMO DE DIJKSTRA (versao pura)
//    Retorna { dist, prev }:
//      - dist[v]: menor custo conhecido da origem ate o vertice v
//      - prev[v]: vertice anterior a v no caminho mais curto (para reconstruir)
// ---------------------------------------------------------------------------
function dijkstra(grafo, origem) {
  const dist = {};      // menor distancia da origem ate cada vertice
  const prev = {};      // de qual vertice chegamos a cada um (rota)
  const visitado = {};  // vertices ja finalizados (distancia definitiva)

  // Inicializa: distancia infinita para todos, 0 para a origem.
  for (const v in grafo) { dist[v] = INF; prev[v] = null; }
  dist[origem] = 0;

  // Repete enquanto houver vertices nao finalizados.
  while (Object.keys(visitado).length < Object.keys(grafo).length) {

    // (a) Escolhe, entre os NAO visitados, o de menor distancia atual.
    let atual = null, menor = INF;
    for (const v in dist) {
      if (!visitado[v] && dist[v] < menor) { menor = dist[v]; atual = v; }
    }
    if (atual === null) break; // restantes inalcancaveis (grafo desconexo)

    // (b) Marca como visitado: a distancia dele agora e definitiva.
    visitado[atual] = true;

    // (c) Relaxamento: tenta melhorar a distancia de cada vizinho.
    for (const viz in grafo[atual]) {
      if (visitado[viz]) continue;
      const novaDistancia = dist[atual] + grafo[atual][viz];
      if (novaDistancia < dist[viz]) {
        dist[viz] = novaDistancia; // achou caminho mais curto
        prev[viz] = atual;
      }
    }
  }

  return { dist, prev };
}

// ---------------------------------------------------------------------------
// 3) RECONSTRUCAO DO CAMINHO
//    Usa o vetor "prev" para montar a rota da origem ate um destino.
// ---------------------------------------------------------------------------
function reconstruirCaminho(prev, destino) {
  const caminho = [];
  let atual = destino;
  while (atual !== null) {     // anda de tras pra frente: destino -> origem
    caminho.unshift(atual);
    atual = prev[atual];
  }
  return caminho;
}

// ---------------------------------------------------------------------------
// 4) VERSAO INSTRUMENTADA (para a visualizacao)
//    E EXATAMENTE o mesmo algoritmo do item 2, mas, alem de calcular, ele
//    GRAVA uma "foto" do estado a cada acao relevante (escolher um vertice,
//    relaxar/verificar uma aresta). Essas fotos sao usadas pela animacao no
//    script.js. A logica de calculo e identica - so foi adicionado o registro
//    dos passos e as mensagens explicativas.
// ---------------------------------------------------------------------------
function gerarPassos(grafo, origem) {
  const dist = {}, prev = {}, visitado = {};
  const passos = [];
  for (const v in grafo) { dist[v] = INF; prev[v] = null; }
  dist[origem] = 0;

  // tira uma copia (foto) do estado atual e anexa dados extras do passo
  const snap = (extra) => ({
    dist: { ...dist }, prev: { ...prev }, visitado: { ...visitado }, ...extra,
  });

  passos.push(snap({ tipo: 'init', msg: `Inicio: distancia de ${origem} = 0, demais = infinito.` }));

  while (Object.keys(visitado).length < Object.keys(grafo).length) {
    // escolhe o nao-visitado de menor distancia
    let atual = null, menor = INF;
    for (const v in dist) {
      if (!visitado[v] && dist[v] < menor) { menor = dist[v]; atual = v; }
    }
    if (atual === null) break;

    visitado[atual] = true;
    passos.push(snap({
      tipo: 'visit', atual,
      msg: `Escolhe o vertice nao visitado de menor distancia: ${atual} (dist = ${dist[atual]}). Marca como finalizado.`,
    }));

    // relaxa as arestas dos vizinhos
    for (const viz in grafo[atual]) {
      if (visitado[viz]) continue;
      const novo = dist[atual] + grafo[atual][viz];
      if (novo < dist[viz]) {
        const antigo = dist[viz] === INF ? '∞' : dist[viz];
        dist[viz] = novo;
        prev[viz] = atual;
        passos.push(snap({
          tipo: 'relax', atual, viz,
          msg: `Relaxa ${atual}→${viz}: ${dist[atual]} + ${grafo[atual][viz]} = ${novo} < ${antigo}. Atualiza dist[${viz}] = ${novo}.`,
        }));
      } else {
        passos.push(snap({
          tipo: 'check', atual, viz,
          msg: `Verifica ${atual}→${viz}: ${dist[atual]} + ${grafo[atual][viz]} = ${novo} ≥ ${dist[viz]}. Mantem.`,
        }));
      }
    }
  }

  passos.push(snap({ tipo: 'done', msg: `Concluido! Todas as menores distancias a partir de ${origem} foram encontradas.` }));
  return passos;
}
