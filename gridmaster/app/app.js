// SPDX-License-Identifier: MIT
import { iniciar, dados, el, copiar, glossar, falha } from '../../js/core/ui.js';
import { gerarQuestao, emitir, radar, SEMENTES } from '../engine/engine.js';
import { montarSimulador } from './simulador.js';

const $ = (id) => document.getElementById(id);
const aleatorio = (n) => crypto.getRandomValues(new Uint32Array(1))[0] % n;

function baixarCsv(nomeArquivo, linhas) {
  const csv = linhas.map((l) => l.map((v) => `"${String(v ?? '').replaceAll('"', '""')}"`).join(',')).join('\n');
  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = nomeArquivo;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}

function parseProvaSpec(texto) {
  const mapa = new Map();
  if (!texto || !texto.trim()) return mapa;
  let bruto = texto.trim();
  if (bruto.includes('prova=')) {
    try {
      const qs = new URLSearchParams(bruto.includes('?') ? bruto.split('?')[1] : bruto);
      if (qs.get('prova')) bruto = qs.get('prova');
    } catch {}
  }
  for (const par of bruto.split(',').map((p) => p.trim()).filter(Boolean)) {
    const [id, rawSeed] = par.split(':');
    const s = Number(rawSeed);
    if (id && Number.isInteger(s) && s >= 1 && s <= SEMENTES) {
      mapa.set(id.trim(), s);
    }
  }
  return mapa;
}

function renderGuiaRapido() {
  return el('details', { style: 'margin:14px 0 22px;padding:14px;border:1px solid #cbd5e1;border-radius:12px;background:#f8fafc;' },
    el('summary', { style: 'cursor:pointer;font-weight:700;font-size:1.02rem;' }, 'Como funciona o GridMaster? (Guia rápido para alunos e professores)'),
    el('div', { style: 'margin-top:10px;display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;font-size:0.93rem;line-height:1.45;' },
      el('div', {},
        el('strong', {}, '1. Questão vs. Semente (1 a 500)'),
        el('p', { class: 'muted', style: 'margin:4px 0 0;' }, 'A missão (ex.: EL-01) é o molde do problema. A semente (número de 1 a 500) define os valores numéricos e a ordem das alternativas. A mesma semente gera sempre a mesma questão em qualquer dispositivo.')
      ),
      el('div', {},
        el('strong', {}, '2. Trilhas de Sementes'),
        el('p', { class: 'muted', style: 'margin:4px 0 0;' }, 'Agrupam missões em sequência por tema (ex.: RECON Light, Solar, Orçamentos). O aluno pode jogar com números aleatórios ou com a semente fixa passada pelo professor.')
      ),
      el('div', {},
        el('strong', {}, '3. Prova / Simulado por URL (Professor)'),
        el('p', { class: 'muted', style: 'margin:4px 0 0;' }, 'No Montador abaixo, escolha as questões e sementes para gerar um link único. Ao terminar, o aluno copia todos os recibos SHA-256 gerados e envia ao professor (WhatsApp, Classroom ou Forms).')
      ),
      el('div', {},
        el('strong', {}, '4. Radar da Turma & CSV (Zero-PII)'),
        el('p', { class: 'muted', style: 'margin:4px 0 0;' }, 'O professor cola os recibos de toda a turma no Radar para ver acertos, dicas, revisões e erros mais comuns — sem precisar de servidor ou login. É possível conferir se as sementes batem com a prova e baixar um relatório CSV.')
      )
    )
  );
}

function jogar(missao, catalogo, opts = {}) {
  const semente = opts.sementeFixa ? Number(opts.sementeFixa) : 1 + aleatorio(SEMENTES);
  const q = gerarQuestao(missao, semente);
  const erros = [];
  let dica = false;
  const painel = $('jogo');
  const retorno = el('p', { role: 'alert' });
  const trilhaTag = opts.trilha ? ` · ${opts.trilha.titulo} (${opts.indice + 1}/${opts.trilha.missoes.length})` : '';
  const cartao = el('div', { class: 'card' },
    el('span', { class: 'tag' }, `${catalogo[missao.cartucho]} · ${missao.pmm}${trilhaTag}`),
    el('h2', {}, missao.titulo),
    el('p', { class: 'muted' }, `Semente: #${semente}${opts.sementeFixa ? ' (fixa da turma)' : ' (aleatória)'}`)
  );
  const passo = el('div');
  cartao.append(passo, retorno);
  painel.replaceChildren(cartao);
  painel.hidden = false;

  const alternativas = (lista, escolher) => el('div', { class: 'opcoes' }, lista.map((o) => el('button', { type: 'button', class: 'btn', onclick: (e) => escolher(o, e.currentTarget) }, o.texto)));
  const errar = (codigo, botao, mensagem) => {
    erros.push(codigo);
    botao.disabled = true;
    retorno.textContent = mensagem;
  };

  function seguranca() {
    passo.replaceChildren(el('h3', {}, 'Passo 1 de 2: segurança'), el('p', {}, missao.seguranca.pergunta),
      alternativas(q.seguranca, (o, b) => (o.erro ? errar(o.erro, b, 'Bloqueio de segurança. Pare e escolha a conduta segura.') : calculo())));
  }

  function calculo() {
    retorno.textContent = '';
    const textoDica = el('p', { class: 'aviso', hidden: true }, missao.dica);
    passo.replaceChildren(el('h3', {}, 'Passo 2 de 2: cálculo'), el('p', {}, q.enunciado),
      alternativas(q.opcoes.map((o) => ({ ...o, texto: `${o.texto} ${q.unidade}` })), (o, b) => (o.erro ? errar(o.erro, b, 'Ainda não. Revise o raciocínio e tente de novo.') : fim())),
      el('button', { type: 'button', class: 'btn', onclick: () => { dica = true; textoDica.hidden = false; } }, 'Ver dica'), textoDica);
  }

  function fim() {
    retorno.textContent = '';
    const resultado = erros.length ? 'R' : dica ? 'D' : 'A';
    const nonce = Array.from({ length: 4 }, () => 'abcdefghjkmnpqrstvwxyz23456789'[aleatorio(30)]).join('');
    const linha = emitir({ missao: missao.id, semente, resultado, erros, nonce });
    if (opts.recibosColetados) {
      opts.recibosColetados.push(linha);
    }

    if (opts.prova && !opts.proxima) {
      const bloco = opts.recibosColetados.join('\n');
      passo.replaceChildren(
        el('p', { class: 'tag ok' }, `${opts.trilha.titulo} concluída (${opts.recibosColetados.length} questões)`),
        el('p', {}, 'Recibos desta prova/simulado (copie todas as linhas e envie ao professor):'),
        el('textarea', { readonly: true, rows: Math.max(4, opts.recibosColetados.length + 1), style: 'width:100%;font-family:monospace;padding:8px;border-radius:8px;border:1px solid #cbd5e1;' }, bloco),
        el('div', { class: 'row', style: 'margin-top:10px;' },
          el('button', { type: 'button', class: 'btn pri', onclick: (e) => copiar(e.currentTarget, bloco) }, 'Copiar todos os recibos'),
          el('button', { type: 'button', class: 'btn', onclick: () => { location.href = location.pathname; } }, 'Voltar ao GridMaster')
        )
      );
      return;
    }

    const acoes = [
      el('button', { type: 'button', class: 'btn pri', onclick: (e) => copiar(e.currentTarget, linha) }, 'Copiar recibo'),
      el('button', { type: 'button', class: 'btn', onclick: () => jogar(missao, catalogo, opts) }, 'Jogar outra variação')
    ];
    if (opts.trilha && opts.proxima) {
      acoes.push(el('button', { type: 'button', class: 'btn pri', onclick: () => opts.proxima() }, opts.prova ? 'Próxima questão da prova →' : 'Próxima missão da trilha →'));
    }
    passo.replaceChildren(
      el('p', { class: 'tag ok' }, { A: 'Acerto autônomo', D: 'Acerto com dica', R: 'Concluída após revisão' }[resultado]),
      el('p', {}, el('strong', {}, 'Para discutir em dupla: '), missao.perguntaPares),
      el('p', {}, 'Seu recibo (copie a linha inteira):'), el('p', { class: 'recibo' }, linha),
      el('div', { class: 'row' }, ...acoes));
  }

  seguranca();
  painel.focus();
}

function painelRadar(missoes, taxonomia, gabaritoInput) {
  const textoRecibos = $('recibos').value;
  const r = radar(textoRecibos);
  const linhas = Object.entries(r.erros).sort((a, b) => b[1] - a[1]);
  const perguntas = Object.keys(r.missoes).map((id) => missoes.find((m) => m.id === id)).filter(Boolean);

  // Conferência opcional de sementes da prova
  const gabarito = gabaritoInput ? parseProvaSpec(gabaritoInput.value) : new Map();
  let sementesOk = 0;
  let sementesDivergentes = 0;
  const recibosValidosLinhas = [];
  if (textoRecibos.trim()) {
    for (const raw of textoRecibos.split(/\r?\n/).map((s) => s.trim()).filter(Boolean)) {
      const partes = raw.split('|');
      if (partes.length >= 4) {
        const idM = partes[2];
        const sM = Number(partes[3]);
        recibosValidosLinhas.push({ raw, idM, sM, res: partes[4] || '' });
        if (gabarito.size && gabarito.has(idM)) {
          if (gabarito.get(idM) === sM) sementesOk += 1;
          else sementesDivergentes += 1;
        }
      }
    }
  }

  const avisoGabarito = gabarito.size
    ? el('p', { class: 'tag', style: 'margin:8px 0;' }, `Conferência da prova: ${sementesOk} recibo(s) com semente esperada · ${sementesDivergentes} com semente diferente`)
    : null;

  const btnCsv = el('button', {
    type: 'button',
    class: 'btn',
    onclick: () => {
      const rows = [
        ['Tipo', 'Item', 'Dimensao/Detalhe', 'Quantidade'],
        ['Resumo', 'Recibos validos', 'Total', r.validos],
        ['Resumo', 'Autonomos (A)', 'Sem erro e sem dica', r.autonomo],
        ['Resumo', 'Com dica (D)', 'Sem erro, com dica', r.comDica],
        ['Resumo', 'Apos revisao (R)', 'Acertou apos erro', r.aposErro],
        ['Resumo', 'Invalidos', 'Hash ou formato invalido', r.invalidos],
        ['Resumo', 'Repetidos', 'Duplicados ignorados', r.repetidos]
      ];
      if (gabarito.size) {
        rows.push(['Conferencia', 'Semente esperada', 'Bate com o link da prova', sementesOk]);
        rows.push(['Conferencia', 'Semente divergente', 'Diferente do link da prova', sementesDivergentes]);
      }
      for (const [c, n] of linhas) {
        rows.push(['Erro', c, taxonomia[c.split('.')[0]] || '', n]);
      }
      baixarCsv('radar-turma-mentorahub.csv', rows);
    }
  }, 'Exportar relatório CSV');

  $('painel').replaceChildren(
    el('p', {}, `${r.validos} recibo(s) válido(s) · ${r.autonomo} autônomo(s) · ${r.comDica} com dica · ${r.aposErro} após erro · ${r.invalidos} inválido(s) · ${r.repetidos} repetido(s)`),
    avisoGabarito,
    el('div', { class: 'row', style: 'margin:8px 0 12px;' }, btnCsv),
    linhas.length ? el('div', { class: 'tabela' }, el('table', {}, el('thead', {}, el('tr', {}, el('th', {}, 'Erro'), el('th', {}, 'Dimensão'), el('th', {}, 'Vezes'))),
      el('tbody', {}, linhas.map(([c, n]) => el('tr', {}, el('td', {}, c.replace('.', ' · ').replaceAll('_', ' ')), el('td', {}, taxonomia[c.split('.')[0]] || '—'), el('td', {}, n)))))) : el('p', {}, 'Nenhum erro registrado.'),
    el('h3', {}, 'Perguntas para as duplas'), el('ul', {}, perguntas.map((m) => el('li', {}, m.perguntaPares))));
}

function renderTrilhas(trilhas, missoes, catalogo, sementeInput) {
  const cont = $('trilhas-gm');
  if (!cont) return;
  const iniciarTrilha = (trilha, idx = 0) => {
    const idMissao = trilha.missoes[idx];
    const m = missoes.find((x) => x.id === idMissao);
    if (!m) return;
    const rawSeed = sementeInput && sementeInput.value ? Number(sementeInput.value) : null;
    const sementeFixa = rawSeed && rawSeed >= 1 && rawSeed <= SEMENTES ? rawSeed : trilha.semente_padrao;
    jogar(m, catalogo, {
      trilha,
      indice: idx,
      sementeFixa,
      proxima: idx + 1 < trilha.missoes.length ? () => iniciarTrilha(trilha, idx + 1) : null
    });
  };

  cont.replaceChildren(...trilhas.map((t) => el('article', { class: 'card' },
    el('span', { class: 'tag' }, `${t.curso} · ${t.missoes.length} missões`),
    el('h3', {}, t.titulo),
    el('p', { class: 'muted' }, t.descricao),
    el('p', { class: 'muted' }, `Sequência: ${t.missoes.join(' → ')}`),
    el('div', { class: 'row' },
      el('button', { type: 'button', class: 'btn pri', onclick: () => iniciarTrilha(t, 0) }, 'Iniciar trilha'),
      t.link_estudo ? el('a', { class: 'btn', href: t.link_estudo }, t.link_label || 'Material de apoio') : null
    )
  )));
}

function renderMontadorProva(missoes) {
  const tituloInput = el('input', {
    type: 'text',
    placeholder: 'Título da prova/simulado (ex.: Simulado Turma B)',
    style: 'width:100%;max-width:420px;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;'
  });
  const saidaLink = el('input', {
    type: 'text',
    readonly: true,
    placeholder: 'O link único gerado aparecerá aqui...',
    style: 'width:100%;font-family:monospace;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;margin-top:8px;'
  });
  const aviso = el('p', { class: 'muted', style: 'margin-top:6px;' }, 'Selecione as missões desejadas e informe uma semente de 1 a 500 para cada uma.');
  const checks = [];

  const lista = el('div', { style: 'display:grid;grid-template-columns:repeat(auto-fill,minmax(260px,1fr));gap:8px;margin:12px 0;' },
    missoes.map((m) => {
      const cb = el('input', { type: 'checkbox', id: `mp-${m.id}` });
      const sd = el('input', {
        type: 'number',
        min: 1,
        max: SEMENTES,
        value: String(1 + aleatorio(SEMENTES)),
        style: 'width:76px;padding:4px 6px;border-radius:6px;border:1px solid #cbd5e1;'
      });
      checks.push({ m, cb, sd });
      return el('label', { style: 'display:flex;align-items:center;justify-content:space-between;gap:8px;padding:8px;border:1px solid #e2e8f0;border-radius:8px;background:#fff;' },
        el('span', { style: 'display:flex;align-items:center;gap:6px;font-size:0.9rem;' }, cb, el('strong', {}, m.id), ` ${m.titulo}`),
        sd
      );
    })
  );

  const gerarUrl = () => {
    const itens = [];
    for (const { m, cb, sd } of checks) {
      if (!cb.checked) continue;
      let s = Number(sd.value);
      if (!Number.isInteger(s) || s < 1 || s > SEMENTES) s = 1;
      itens.push(`${m.id}:${s}`);
    }
    if (!itens.length) {
      aviso.textContent = 'Marque pelo menos 1 questão para gerar o link.';
      saidaLink.value = '';
      return '';
    }
    const base = `${location.origin}${location.pathname}`;
    const params = new URLSearchParams();
    params.set('prova', itens.join(','));
    if (tituloInput.value.trim()) params.set('titulo', tituloInput.value.trim());
    const url = `${base}?${params.toString()}`;
    saidaLink.value = url;
    aviso.textContent = `Link gerado com ${itens.length} questão(ões). Qualquer aluno que abrir verá exatamente os mesmos números e ordem.`;
    return url;
  };

  const sortearSementes = () => {
    for (const { sd } of checks) sd.value = String(1 + aleatorio(SEMENTES));
    aviso.textContent = 'Novas sementes sorteadas (1 a 500). Clique em "Gerar link da prova".';
  };

  return el('details', { style: 'margin:18px 0 26px;padding:14px;border:1px solid #cbd5e1;border-radius:12px;background:#f8fafc;' },
    el('summary', { style: 'cursor:pointer;font-weight:700;font-size:1.05rem;' }, 'Montador de Prova / Simulado por URL (Professor)'),
    el('div', { style: 'margin-top:12px;' },
      el('p', { class: 'muted', style: 'margin:0 0 10px;' }, 'Monte uma prova personalizada sem servidor nem login. Envie o link gerado no WhatsApp ou Google Classroom.'),
      tituloInput,
      lista,
      el('div', { class: 'row', style: 'flex-wrap:wrap;gap:8px;' },
        el('button', { type: 'button', class: 'btn pri', onclick: gerarUrl }, 'Gerar link da prova'),
        el('button', { type: 'button', class: 'btn', onclick: (e) => { const u = gerarUrl(); if (u) copiar(e.currentTarget, u); } }, 'Copiar link da prova'),
        el('button', { type: 'button', class: 'btn', onclick: sortearSementes }, 'Sortear sementes')
      ),
      saidaLink,
      aviso
    )
  );
}

function executarProvaUrl(provaParam, tituloParam, missoes, catalogo) {
  const pares = provaParam.split(',').map((p) => p.trim()).filter(Boolean);
  const fila = [];
  for (const par of pares) {
    const [id, rawSeed] = par.split(':');
    const m = missoes.find((x) => x.id === id);
    const s = Number(rawSeed);
    if (m && Number.isInteger(s) && s >= 1 && s <= SEMENTES) {
      fila.push({ missao: m, semente: s });
    }
  }
  if (!fila.length) return false;

  const titulo = tituloParam || 'Prova / Simulado';
  const recibosColetados = [];
  const trilhaObj = { titulo, missoes: fila.map((f) => f.missao.id) };

  const rodar = (idx) => {
    const item = fila[idx];
    jogar(item.missao, catalogo, {
      trilha: trilhaObj,
      indice: idx,
      sementeFixa: item.semente,
      prova: true,
      recibosColetados,
      proxima: idx + 1 < fila.length ? () => rodar(idx + 1) : null
    });
  };
  rodar(0);
  return true;
}

try {
  if (await iniciar('gridmaster')) {
    const banco = await dados('data/gridmaster-missions.json');
    let trilhasInfo = { trilhas: [] };
    try { trilhasInfo = await dados('data/gridmaster-trilhas.json'); } catch {}

    const qs = new URLSearchParams(location.search);
    const provaParam = qs.get('prova');
    const tituloParam = qs.get('titulo');
    if (provaParam) {
      executarProvaUrl(provaParam, tituloParam, banco.missoes, banco.cartuchos);
    }

    const pedido = qs.get('cartucho');
    let ativo = Object.hasOwn(banco.cartuchos, pedido) ? pedido : 'todos';
    if (pedido && ativo === 'todos') $('estado').textContent = 'Cartucho não encontrado. Mostrando todas as missões.';

    const secaoMissoes = $('missoes');
    if (secaoMissoes) {
      secaoMissoes.parentNode.insertBefore(renderGuiaRapido(), $('filtros'));
      const montador = renderMontadorProva(banco.missoes);
      secaoMissoes.parentNode.insertBefore(montador, $('filtros'));
    }

    if (trilhasInfo.trilhas && trilhasInfo.trilhas.length && secaoMissoes) {
      const seedInput = el('input', { type: 'number', min: 1, max: SEMENTES, placeholder: 'Semente fixa opcional (1 a 500, ex.: 42)', style: 'max-width:260px;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;' });
      const bloco = el('section', { style: 'margin:18px 0 26px;' },
        el('div', { class: 'row', style: 'align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:12px;' },
          el('h2', { style: 'margin:0;' }, 'Trilhas de Sementes (Sequências)'),
          seedInput
        ),
        el('div', { id: 'trilhas-gm', class: 'grid' })
      );
      secaoMissoes.parentNode.insertBefore(bloco, $('filtros'));
      renderTrilhas(trilhasInfo.trilhas, banco.missoes, banco.cartuchos, seedInput);
    }

    // Campo opcional de conferência de sementes no Radar da Turma
    let gabaritoInput = null;
    const areaRecibos = $('recibos');
    if (areaRecibos && areaRecibos.parentNode) {
      gabaritoInput = el('input', {
        type: 'text',
        placeholder: 'Opcional: cole o link ou código da prova (ex.: EL-01:42,RL-01:108) para conferir sementes',
        style: 'width:100%;margin:0 0 10px;padding:8px 10px;border-radius:8px;border:1px solid #cbd5e1;'
      });
      areaRecibos.parentNode.insertBefore(gabaritoInput, areaRecibos);
    }

    const desenhar = () => {
      $('filtros').replaceChildren(...Object.entries({ todos: 'Todos', ...banco.cartuchos }).map(([k, nome]) =>
        el('button', { type: 'button', class: 'btn', 'aria-pressed': String(k === ativo), onclick: () => { ativo = k; desenhar(); } }, nome)));
      $('missoes').replaceChildren(...banco.missoes.filter((m) => ativo === 'todos' || m.cartucho === ativo).map((m) => el('article', { class: 'card' },
        el('span', { class: 'tag' }, m.id), el('h3', {}, m.titulo), el('p', { class: 'muted' }, banco.cartuchos[m.cartucho]),
        m.status === 'publicada' ? null : el('p', { class: 'tag warn' }, 'Rascunho: aguarda revisão docente'),
        el('div', { class: 'row' }, el('button', { type: 'button', class: 'btn pri', 'aria-label': `Começar ${m.titulo}`, onclick: () => jogar(m, banco.cartuchos) }, 'Começar')))));
    };
    desenhar();
    montarSimulador($('form-solar'), $('resultado-solar'));
    $('analisar').addEventListener('click', () => painelRadar(banco.missoes, banco.taxonomia, gabaritoInput));
    glossar(document.querySelector('main'));
  }
} catch (e) { falha(e); }
