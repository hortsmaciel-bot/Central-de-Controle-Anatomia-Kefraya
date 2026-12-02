/**
 * ============================================================
 *  Backup da Central de Controle Operacional — Grupo Kefraya
 *  Google Apps Script  →  salva no seu Google Drive
 * ============================================================
 *  O que faz a cada execução (pasta "Backups Central Kefraya" no Drive):
 *   1) central-kefraya-dados-AAAA-MM-DD_HHhMM.json   → TODOS os dados de TODAS as abas
 *      (câmaras frias, relatórios, To Do's, quadros… — é o mesmo formato do botão
 *       "Exportar backup", então dá para restaurar em ⋯ → Importar backup)
 *   2) central-kefraya-programa-AAAA-MM-DD_HHhMM.html → cópia do programa (o site publicado)
 *   3) pasta "anexos" → cópia dos arquivos anexados nos cartões (só baixa o que ainda não tem)
 *  Mantém os últimos 30 backups de dados/programa e manda para a lixeira os mais antigos.
 *
 *  COMO USAR (uma vez só) — resumo:
 *   a) Em script.google.com → Novo projeto → apague o código de exemplo e cole ESTE arquivo.
 *   b) Preencha os valores na função configurar() logo abaixo e rode "configurar" (autorize).
 *   c) APAGUE a senha de dentro do código (ela já fica guardada nas propriedades do script).
 *   d) Rode "testarConexao" (confere se tudo está certo) e depois "fazerBackup".
 *   e) Rode "criarGatilhoDiario" para o backup acontecer sozinho todo dia.
 *   f) (Para o botão "Backup no Drive" do app) Rode "configurarAcessoApp", depois
 *      Implantar → Nova implantação → App da Web (Executar como: Eu · Acesso: Qualquer pessoa)
 *      e cole no app o endereço /exec e o código de acesso que aparecer no registro.
 *   g) (Para a aba "Agenda" ler o seu Google Agenda) Rode "autorizarAgenda", aceite a permissão de
 *      calendário e publique uma NOVA VERSÃO da implantação (Implantar → Gerenciar implantações →
 *      lápis → Versão: Nova versão → Implantar). O endereço /exec continua o mesmo.
 * ============================================================ */

// ----- ajustes opcionais -----
const NOME_PASTA = 'Backups Central Kefraya';
const MANTER_ULTIMOS = 30;          // quantos backups de dados/programa manter
const INCLUIR_PROGRAMA = true;      // salvar também uma cópia do site (index.html)
const INCLUIR_ANEXOS = true;        // salvar também os arquivos anexados nos cartões
const HORA_DO_BACKUP_DIARIO = 2;    // 2 = entre 2h e 3h da manhã (fuso do projeto)
const AVISAR_POR_EMAIL_SUCESSO = false; // true = e-mail também quando der certo (falhas sempre avisam)
const LINHA_ID = 'kefraya-anatomia';    // não mude

/** PASSO 1 — preencha e rode UMA vez. Depois apague a senha daqui. */
function configurar() {
  const VALORES = {
    SUPABASE_URL: 'COLE_AQUI',        // Supabase → Project Settings → API → Project URL
    SUPABASE_ANON_KEY: 'COLE_AQUI',   // a chave "anon public" (a mesma colada no index.html)
    BACKUP_EMAIL: 'COLE_AQUI',        // e-mail de uma conta criada em Supabase → Authentication → Users
    BACKUP_PASSWORD: 'COLE_AQUI',     // senha dessa conta (recomendo criar uma conta só para o backup)
    SITE_URL: 'COLE_AQUI',            // endereço do site no Netlify (https://....netlify.app) — ou deixe vazio
  };
  ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'BACKUP_EMAIL', 'BACKUP_PASSWORD'].forEach(function (k) {
    if (!VALORES[k] || VALORES[k].indexOf('COLE_AQUI') !== -1) throw new Error('Preencha o valor de ' + k + ' em configurar().');
  });
  if (VALORES.SITE_URL.indexOf('COLE_AQUI') !== -1) VALORES.SITE_URL = '';
  VALORES.SUPABASE_URL = VALORES.SUPABASE_URL.replace(/\/+$/, '');
  VALORES.SITE_URL = VALORES.SITE_URL.replace(/\/+$/, '');
  PropertiesService.getScriptProperties().setProperties(VALORES, false);
  Logger.log('Configuração salva. Agora APAGUE a senha deste código e rode "testarConexao".');
}

/** PASSO 2 — confere login e leitura do banco, sem gravar nada no Drive. */
function testarConexao() {
  const cfg = lerConfig_();
  const token = loginSupabase_(cfg);
  const dados = lerQuadro_(cfg, token);
  const abas = Object.keys(dados.data.sections || {}).length;
  const camaras = (dados.data.camaras && dados.data.camaras.lista || []).length;
  Logger.log('Conexão OK. Dados lidos (atualizados em ' + dados.updated_at + '): ' + abas + ' abas de quadros, ' + camaras + ' câmaras frias.');
  Logger.log(cfg.SITE_URL ? 'Site informado: ' + cfg.SITE_URL : 'Sem SITE_URL: a cópia do programa será ignorada.');
}

/** PASSO 3 — o backup em si. Rode à mão ou deixe o gatilho diário rodar. */
function fazerBackup() {
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) throw new Error('Já existe um backup em andamento. Tente de novo em alguns minutos.');
  try {
    const r = executarBackup_();
    if (AVISAR_POR_EMAIL_SUCESSO) avisar_('Backup Kefraya concluído', r.resumo.join('\n') + '\n\nPasta: ' + r.pastaUrl);
  } finally {
    lock.releaseLock();
  }
}

/** Faz o backup de verdade e devolve um resumo. Em caso de erro, avisa por e-mail e relança o erro. */
function executarBackup_() {
  const inicio = new Date();
  const resumo = [];
  try {
    const cfg = lerConfig_();
    const token = loginSupabase_(cfg);
    const quadro = lerQuadro_(cfg, token);
    const pasta = pastaDeBackup_();
    const carimbo = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd_HH'h'mm");

    pasta.createFile('central-kefraya-dados-' + carimbo + '.json', JSON.stringify(quadro.data, null, 2), 'application/json');
    resumo.push('Dados: salvos (' + carimbo + ').');

    if (INCLUIR_PROGRAMA && cfg.SITE_URL) {
      const r = UrlFetchApp.fetch(cfg.SITE_URL, { muteHttpExceptions: true, followRedirects: true });
      if (r.getResponseCode() === 200) {
        pasta.createFile('central-kefraya-programa-' + carimbo + '.html', r.getContentText(), 'text/html');
        resumo.push('Programa: cópia salva.');
      } else {
        resumo.push('Programa: NÃO salvo (o site respondeu ' + r.getResponseCode() + ').');
      }
    }

    if (INCLUIR_ANEXOS) resumo.push(copiarAnexos_(cfg, token, pasta, inicio));

    limparAntigos_(pasta, 'central-kefraya-dados-');
    limparAntigos_(pasta, 'central-kefraya-programa-');

    PropertiesService.getScriptProperties().setProperty('ULTIMO_BACKUP_MS', String(Date.now()));
    Logger.log(resumo.join('\n'));
    return { resumo: resumo, pastaUrl: pasta.getUrl() };
  } catch (e) {
    const msg = 'O backup da Central Kefraya FALHOU: ' + (e && e.message ? e.message : e) + '\n\n' + resumo.join('\n');
    Logger.log(msg);
    avisar_('FALHA no backup Kefraya', msg);
    throw e;
  }
}

/** PASSO 5 (opcional) — para o botão "Backup no Drive" dentro do app. Rode uma vez e leia o código no registro. */
function configurarAcessoApp() {
  const props = PropertiesService.getScriptProperties();
  let token = props.getProperty('APP_TOKEN');
  if (!token) {
    token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
    props.setProperty('APP_TOKEN', token);
  }
  Logger.log('CÓDIGO DE ACESSO DO APP (cole no app junto com o endereço /exec): ' + token);
  Logger.log('Agora: Implantar → Nova implantação → tipo "App da Web" → Executar como: Eu → Quem tem acesso: Qualquer pessoa.');
}

/**
 * Endereço chamado pelo botão do app. Só funciona com o código de acesso certo.
 * Uso: <URL /exec>?acao=backup&token=<código>
 */
function doGet(e) {
  const p = (e && e.parameter) || {};
  const esperado = PropertiesService.getScriptProperties().getProperty('APP_TOKEN');
  if (!esperado || p.token !== esperado) return resposta_({ ok: false, erro: 'Código de acesso inválido.' });
  if (p.acao === 'ping') return resposta_({ ok: true, mensagem: 'Script ativo.', versao: 3, agenda: true });
  if (p.acao && String(p.acao).indexOf('agenda') === 0) {
    try { return resposta_(tratarAgenda_(p)); }
    catch (err) { return resposta_({ ok: false, erro: String(err && err.message ? err.message : err) }); }
  }
  if (p.acao !== 'backup') return resposta_({ ok: false, erro: 'Ação desconhecida.' });
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(30000)) return resposta_({ ok: false, erro: 'Já existe um backup em andamento. Tente de novo em alguns minutos.' });
  try {
    const ultimo = Number(PropertiesService.getScriptProperties().getProperty('ULTIMO_BACKUP_MS') || 0);
    if (Date.now() - ultimo < 60 * 1000) return resposta_({ ok: true, ignorado: true, resumo: ['Já foi feito um backup há menos de 1 minuto — nada novo a salvar.'] });
    const r = executarBackup_();
    return resposta_({ ok: true, resumo: r.resumo, pasta: r.pastaUrl });
  } catch (err) {
    return resposta_({ ok: false, erro: String(err && err.message ? err.message : err) });
  } finally {
    lock.releaseLock();
  }
}

function resposta_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

/** PASSO 4 — agenda o backup para todos os dias (rode uma vez). */
function criarGatilhoDiario() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'fazerBackup') ScriptApp.deleteTrigger(t);
  });
  ScriptApp.newTrigger('fazerBackup').timeBased().everyDays(1).atHour(HORA_DO_BACKUP_DIARIO).create();
  Logger.log('Backup diário agendado para ~' + HORA_DO_BACKUP_DIARIO + 'h.');
}

/** Para parar o backup automático. */
function removerGatilho() {
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (t.getHandlerFunction() === 'fazerBackup') ScriptApp.deleteTrigger(t);
  });
  Logger.log('Backup automático desligado.');
}

/** PASSO 6 (opcional) — dá ao script permissão para ler/criar eventos no seu Google Agenda. Rode uma vez e autorize. */
function autorizarAgenda() {
  const cals = CalendarApp.getAllCalendars();
  Logger.log('Agenda autorizada. Calendários encontrados: ' + cals.map(function (c) { return c.getName(); }).join(' | '));
  Logger.log('Agora: Implantar → Gerenciar implantações → lápis → Versão: Nova versão → Implantar.');
}

// ===================== Google Agenda (aba "Agenda" do app) =====================
const MAX_EVENTOS_AGENDA = 2500;
const MAX_DIAS_AGENDA = 400;

function tratarAgenda_(p) {
  if (p.acao === 'agenda') return agendaListar_(p);
  if (p.acao === 'agenda_criar') return agendaCriar_(p);
  if (p.acao === 'agenda_editar') return agendaEditar_(p);
  if (p.acao === 'agenda_apagar') return agendaApagar_(p);
  return { ok: false, erro: 'Ação desconhecida.' };
}

function fusoAgenda_() {
  try { return CalendarApp.getDefaultCalendar().getTimeZone() || Session.getScriptTimeZone(); }
  catch (e) { return Session.getScriptTimeZone(); }
}
function dataValida_(s) { return /^\d{4}-\d{2}-\d{2}$/.test(s || ''); }
function horaValida_(s) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(s || ''); }
function paraData_(iso, hhmm, tz) { return Utilities.parseDate(iso + ' ' + (hhmm || '00:00'), tz, 'yyyy-MM-dd HH:mm'); }
function maisUmDia_(iso, tz) { return Utilities.formatDate(new Date(paraData_(iso, '12:00', tz).getTime() + 86400000), tz, 'yyyy-MM-dd'); }
function menosUmDia_(iso, tz) { return Utilities.formatDate(new Date(paraData_(iso, '12:00', tz).getTime() - 86400000), tz, 'yyyy-MM-dd'); }

/** Lista os eventos de TODOS os seus calendários entre p.de e p.ate (AAAA-MM-DD). Só leitura. */
function agendaListar_(p) {
  if (!dataValida_(p.de) || !dataValida_(p.ate)) return { ok: false, erro: 'Datas inválidas (use AAAA-MM-DD).' };
  const tz = fusoAgenda_();
  const ini = paraData_(p.de, '00:00', tz), fim = paraData_(p.ate, '23:59', tz);
  if (fim < ini || (fim - ini) / 86400000 > MAX_DIAS_AGENDA) return { ok: false, erro: 'Período inválido ou grande demais (máx. ' + MAX_DIAS_AGENDA + ' dias).' };
  const calendarios = [], eventos = [];
  let truncado = false;
  CalendarApp.getAllCalendars().forEach(function (cal) {
    let cor = '', principal = false;
    try { cor = cal.getColor() || ''; } catch (e) {}
    try { principal = !!cal.isMyPrimaryCalendar(); } catch (e) {}
    calendarios.push({ id: cal.getId(), nome: cal.getName(), cor: cor, principal: principal });
    if (eventos.length >= MAX_EVENTOS_AGENDA) { truncado = true; return; }
    let lista = [];
    try { lista = cal.getEvents(ini, fim); } catch (e) { return; }
    lista.forEach(function (ev) {
      if (eventos.length >= MAX_EVENTOS_AGENDA) { truncado = true; return; }
      try {
        if (ev.getMyStatus && ev.getMyStatus() === CalendarApp.GuestStatus.NO) return;   // convite recusado
        const o = { id: cal.getId() + '|' + ev.getId() + '|' + ev.getStartTime().getTime(), calId: cal.getId(), titulo: ev.getTitle() || '', local: ev.getLocation() || '', recorrente: false };
        try { o.recorrente = !!ev.isRecurringEvent(); } catch (e) {}
        if (ev.isAllDayEvent()) {
          const d1 = dataIsoDe_(ev.getAllDayStartDate(), tz);
          const d2 = menosUmDia_(dataIsoDe_(ev.getAllDayEndDate(), tz), tz);    // o fim do Google é "exclusivo"
          o.data = d1; o.dataFim = d2 > d1 ? d2 : ''; o.horaIni = ''; o.horaFim = '';
        } else {
          const ini2 = ev.getStartTime(), fim2 = ev.getEndTime();
          o.data = dataIsoDe_(ini2, tz); o.horaIni = Utilities.formatDate(ini2, tz, 'HH:mm');
          let df = dataIsoDe_(fim2, tz), hf = Utilities.formatDate(fim2, tz, 'HH:mm');
          if (hf === '00:00' && df > o.data) { df = menosUmDia_(df, tz); hf = '23:59'; }   // termina à meia-noite
          o.dataFim = df > o.data ? df : ''; o.horaFim = hf;
        }
        eventos.push(o);
      } catch (e) { /* ignora um evento problemático */ }
    });
  });
  return { ok: true, tz: tz, calendarios: calendarios, eventos: eventos, truncado: truncado };
}
function dataIsoDe_(d, tz) { return Utilities.formatDate(d, tz, 'yyyy-MM-dd'); }

function lerCamposEvento_(p, tz) {
  const titulo = String(p.titulo || '').trim();
  if (!titulo) throw new Error('Falta o título.');
  if (!dataValida_(p.data)) throw new Error('Data inválida.');
  const dataFim = dataValida_(p.dataFim) && p.dataFim > p.data ? p.dataFim : '';
  const diaInteiro = p.diaInteiro === '1' || !horaValida_(p.horaIni);
  const opts = { location: String(p.local || ''), description: String(p.notas || '') };
  if (diaInteiro) {
    return { titulo: titulo, opts: opts, diaInteiro: true, ini: paraData_(p.data, '00:00', tz), fimExclusivo: paraData_(maisUmDia_(dataFim || p.data, tz), '00:00', tz), multi: !!dataFim };
  }
  const ini = paraData_(p.data, p.horaIni, tz);
  let fim = horaValida_(p.horaFim) ? paraData_(dataFim || p.data, p.horaFim, tz) : new Date(ini.getTime() + 3600000);
  if (fim <= ini) fim = new Date(ini.getTime() + 3600000);
  return { titulo: titulo, opts: opts, diaInteiro: false, ini: ini, fim: fim };
}

/** Cria um compromisso no calendário principal e devolve o id ("calendario|evento"). */
function agendaCriar_(p) {
  const tz = fusoAgenda_();
  const c = lerCamposEvento_(p, tz);
  const cal = CalendarApp.getDefaultCalendar();
  let ev;
  if (c.diaInteiro) ev = c.multi ? cal.createAllDayEvent(c.titulo, c.ini, c.fimExclusivo, c.opts) : cal.createAllDayEvent(c.titulo, c.ini, c.opts);
  else ev = cal.createEvent(c.titulo, c.ini, c.fim, c.opts);
  return { ok: true, id: cal.getId() + '|' + ev.getId() };
}

function acharEvento_(id) {
  const partes = String(id || '').split('|');
  if (partes.length < 2 || !partes[0] || !partes[1]) throw new Error('Identificador do evento inválido.');
  const cal = CalendarApp.getCalendarById(partes[0]);
  if (!cal) throw new Error('Calendário não encontrado.');
  return cal.getEventById(partes[1]);
}

const MSG_RECORRENTE_ = 'Este evento se repete (é uma série). Para não mexer na série inteira sem querer, altere-o direto no Google Agenda.';
function eventoRecorrente_(ev) { try { return !!ev.isRecurringEvent(); } catch (e) { return false; } }

/** Atualiza um evento (criado pelo app ou já existente no Google). Eventos recorrentes são recusados. */
function agendaEditar_(p) {
  const ev = acharEvento_(p.id);
  if (!ev) throw new Error('Não achei esse evento no Google Agenda (talvez já tenha sido apagado lá).');
  if (eventoRecorrente_(ev)) throw new Error(MSG_RECORRENTE_);
  const tz = fusoAgenda_();
  const c = lerCamposEvento_(p, tz);
  ev.setTitle(c.titulo);
  ev.setLocation(c.opts.location);
  if (p.semNotas !== '1') ev.setDescription(c.opts.description);   // semNotas=1: preserva a descrição que já existe no Google
  if (c.diaInteiro) { if (c.multi) ev.setAllDayDates(c.ini, c.fimExclusivo); else ev.setAllDayDate(c.ini); }
  else ev.setTime(c.ini, c.fim);
  return { ok: true, id: p.id };
}

/** Apaga um evento (se ele já não existir, considera feito). */
function agendaApagar_(p) {
  const ev = acharEvento_(p.id);
  if (ev && eventoRecorrente_(ev)) throw new Error(MSG_RECORRENTE_);
  if (ev) ev.deleteEvent();
  return { ok: true };
}

// ===================== internos =====================
function lerConfig_() {
  const c = PropertiesService.getScriptProperties().getProperties();
  ['SUPABASE_URL', 'SUPABASE_ANON_KEY', 'BACKUP_EMAIL', 'BACKUP_PASSWORD'].forEach(function (k) {
    if (!c[k]) throw new Error('Falta configurar ' + k + '. Rode a função "configurar".');
  });
  c.SITE_URL = c.SITE_URL || '';
  return c;
}

function cabecalhos_(cfg, token) {
  return { apikey: cfg.SUPABASE_ANON_KEY, Authorization: 'Bearer ' + token };
}

function loginSupabase_(cfg) {
  const r = UrlFetchApp.fetch(cfg.SUPABASE_URL + '/auth/v1/token?grant_type=password', {
    method: 'post',
    contentType: 'application/json',
    headers: { apikey: cfg.SUPABASE_ANON_KEY },
    payload: JSON.stringify({ email: cfg.BACKUP_EMAIL, password: cfg.BACKUP_PASSWORD }),
    muteHttpExceptions: true,
  });
  const corpo = JSON.parse(r.getContentText() || '{}');
  if (r.getResponseCode() !== 200 || !corpo.access_token) {
    throw new Error('Login no Supabase recusado (' + r.getResponseCode() + '): ' + (corpo.error_description || corpo.msg || corpo.message || 'confira e-mail e senha'));
  }
  return corpo.access_token;
}

function lerQuadro_(cfg, token) {
  const url = cfg.SUPABASE_URL + '/rest/v1/board_state?id=eq.' + encodeURIComponent(LINHA_ID) + '&select=data,updated_at';
  const r = UrlFetchApp.fetch(url, { headers: cabecalhos_(cfg, token), muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) throw new Error('Não consegui ler o quadro (' + r.getResponseCode() + '): ' + r.getContentText());
  const linhas = JSON.parse(r.getContentText());
  // Segurança: nunca grava um backup "vazio" por engano
  if (!linhas.length || !linhas[0].data || !linhas[0].data.sections) throw new Error('O quadro veio vazio — backup cancelado para não guardar uma cópia vazia.');
  return linhas[0];
}

function pastaDeBackup_() {
  const it = DriveApp.getFoldersByName(NOME_PASTA);
  return it.hasNext() ? it.next() : DriveApp.createFolder(NOME_PASTA);
}

function limparAntigos_(pasta, prefixo) {
  const arquivos = [];
  const it = pasta.getFiles();
  while (it.hasNext()) {
    const f = it.next();
    if (f.getName().indexOf(prefixo) === 0) arquivos.push(f);
  }
  arquivos.sort(function (a, b) { return a.getName() < b.getName() ? 1 : -1; }); // mais novos primeiro
  arquivos.slice(MANTER_ULTIMOS).forEach(function (f) { f.setTrashed(true); });
}

function listarAnexos_(cfg, token, prefixo, saida) {
  let offset = 0;
  while (true) {
    const r = UrlFetchApp.fetch(cfg.SUPABASE_URL + '/storage/v1/object/list/anexos', {
      method: 'post',
      contentType: 'application/json',
      headers: cabecalhos_(cfg, token),
      payload: JSON.stringify({ prefix: prefixo, limit: 100, offset: offset, sortBy: { column: 'name', order: 'asc' } }),
      muteHttpExceptions: true,
    });
    if (r.getResponseCode() !== 200) throw new Error('Não consegui listar os anexos (' + r.getResponseCode() + '): ' + r.getContentText());
    const itens = JSON.parse(r.getContentText());
    itens.forEach(function (it) {
      const caminho = prefixo ? prefixo + '/' + it.name : it.name;
      if (it.id === null || it.id === undefined) listarAnexos_(cfg, token, caminho, saida); // é uma pasta
      else saida.push({ caminho: caminho, tamanho: (it.metadata && it.metadata.size) || 0 });
    });
    if (itens.length < 100) break;
    offset += 100;
  }
}

function copiarAnexos_(cfg, token, pasta, inicio) {
  const lista = [];
  listarAnexos_(cfg, token, '', lista);
  const itPasta = pasta.getFoldersByName('anexos');
  const pastaAnexos = itPasta.hasNext() ? itPasta.next() : pasta.createFolder('anexos');
  let novos = 0, jaTinha = 0, pulados = 0, pendentes = 0;
  lista.forEach(function (a) {
    const nome = a.caminho.replace(/\//g, '__');
    if (pastaAnexos.getFilesByName(nome).hasNext()) { jaTinha++; return; }
    if (new Date() - inicio > 4.5 * 60 * 1000) { pendentes++; return; }   // limite de 6 min do Google
    if (a.tamanho > 45 * 1024 * 1024) { pulados++; return; }              // limite de download do Apps Script
    const url = cfg.SUPABASE_URL + '/storage/v1/object/authenticated/anexos/' + a.caminho.split('/').map(encodeURIComponent).join('/');
    const r = UrlFetchApp.fetch(url, { headers: cabecalhos_(cfg, token), muteHttpExceptions: true });
    if (r.getResponseCode() !== 200) { pulados++; return; }
    pastaAnexos.createFile(r.getBlob().setName(nome));
    novos++;
  });
  return 'Anexos: ' + novos + ' novo(s), ' + jaTinha + ' já estavam salvos' +
    (pulados ? ', ' + pulados + ' não copiado(s) (grandes demais ou erro)' : '') +
    (pendentes ? ', ' + pendentes + ' pendente(s) — continuam na próxima execução' : '') + '.';
}

function avisar_(assunto, texto) {
  try { MailApp.sendEmail(Session.getEffectiveUser().getEmail(), assunto, texto); } catch (e) { Logger.log('Não consegui enviar e-mail: ' + e); }
}
