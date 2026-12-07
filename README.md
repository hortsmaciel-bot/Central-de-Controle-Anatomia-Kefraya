# Central de Controle Operacional — Anatomia · Grupo Kefraya

Versão autônoma (fora do Claude) deste aplicativo, pronta para publicar no Netlify — **site
fechado**: só quem tiver uma conta (criada por você) consegue entrar, tanto para ver quanto para
editar o quadro. Não existe nenhuma tela de cadastro público.

## O que tem nesta pasta

```
index.html          ← o aplicativo inteiro (HTML + CSS + JavaScript, um único arquivo)
supabase-setup.sql  ← script para criar o banco compartilhado (rodar uma vez, no Supabase)
backup-kefraya.gs   ← script do Google (Apps Script): backup no seu Drive e leitura/criação de eventos do Google Agenda
netlify.toml        ← configuração opcional do Netlify (nenhuma é obrigatória)
README.md           ← este arquivo
```

Não existe build nem framework — é um site estático. A configuração necessária é ligar o site a
um banco gratuito (Supabase) com login, feito uma única vez (~15 minutos).

## Passo a passo — 1) criar o banco compartilhado (Supabase)

*(Se você já tinha configurado a versão anterior — com senha única da equipe — pode reaproveitar
o mesmo projeto Supabase; o script abaixo já limpa o mecanismo antigo sozinho.)*

1. Crie uma conta gratuita em [supabase.com](https://supabase.com) e clique em **"New project"**
   (sem cartão de crédito). Espere o projeto terminar de ser criado (1–2 minutos).
2. No menu lateral, abra **SQL Editor** → **New query**, cole o conteúdo do arquivo
   `supabase-setup.sql` (desta pasta) e clique em **Run**.
3. No menu lateral, abra **Project Settings** → **API**. Copie dois valores:
   - **Project URL** (algo como `https://xxxxxxxxxxxx.supabase.co`)
   - **anon public** key (uma chave longa — é pública por design, protegida pelas regras que o
     script já configurou)

## Passo a passo — 2) criar as contas da equipe (login pessoal)

1. No menu lateral, abra **Authentication → Users** → **Add user**.
2. Para cada pessoa que deve ter acesso, preencha **e-mail** e uma **senha temporária**, e marque
   **"Auto Confirm User"** (assim a pessoa já consegue entrar na hora, sem precisar confirmar
   e-mail). Repita para cada integrante da equipe.
3. Avise cada pessoa o e-mail e a senha que você definiu para ela. Não existe "esqueci minha
   senha" nesta versão — se alguém esquecer, você define uma nova para ela aqui mesmo, clicando
   no usuário → **"Reset password"**.
4. **Importante — feche o cadastro público:** vá em **Authentication → Sign In / Providers**
   (o nome exato da seção varia um pouco conforme a versão do painel do Supabase — procure por
   algo como "Allow new users to sign up" ou "Enable sign ups") e **desligue** essa opção. Sem
   isso, embora o site não tenha um formulário de cadastro, alguém tecnicamente capaz poderia
   criar uma conta própria direto pela API pública do Supabase — desligar essa chave fecha essa
   porta.

Para adicionar alguém novo à equipe depois, ou remover o acesso de alguém, é só voltar em
**Authentication → Users** e adicionar ou excluir a conta da pessoa — não precisa mexer no site
nem republicar nada no Netlify.

## Passo a passo — 3) ligar o site ao banco

1. Abra `index.html` num editor de texto e procure por (perto do topo do `<script>`):
   ```js
   const SUPABASE_URL = 'COLE_AQUI_A_URL_DO_SEU_PROJETO_SUPABASE';
   const SUPABASE_ANON_KEY = 'COLE_AQUI_A_CHAVE_ANON_PUBLICA_DO_SUPABASE';
   ```
2. Substitua pelos dois valores copiados no passo 1 (mantendo as aspas). Salve o arquivo.

## Passo a passo — 4) publicar no Netlify

**Opção mais simples — arrastar e soltar:**
1. Acesse [app.netlify.com/drop](https://app.netlify.com/drop).
2. Arraste esta pasta inteira (com o `index.html` já editado) para a área indicada.
3. Pronto — o Netlify te dá uma URL pública (`nome-aleatorio.netlify.app`) em segundos. Esse é o
   link que você compartilha com a equipe — mas sem uma conta, ninguém consegue ver nada além da
   tela de login.

**Opção via Git (se quiser deploys automáticos a cada alteração):**
1. Suba esta pasta para um repositório (GitHub, GitLab ou Bitbucket).
2. No Netlify: "Add new site" → "Import an existing project" → conecte o repositório.
3. **Build command:** deixe em branco. **Publish directory:** `.` (raiz do repositório).
4. Clique em "Deploy site".

## Como funciona o acesso

- **Ao abrir o link**, a pessoa cai direto numa tela de login (e-mail + senha) — nada do quadro é
  carregado ou aparece antes disso.
- **Sem conta**, não dá para ver nem editar nada — a conferência de quem pode ler e escrever
  acontece dentro do próprio banco (regras de segurança do Postgres), não só na tela: mesmo
  alguém tentando "conversar direto" com a API do Supabase, sem estar logado, é recusado.
- **Uma vez logada**, a pessoa fica conectada naquele navegador (não precisa entrar de novo toda
  hora) e pode ver e editar o quadro normalmente — as alterações são publicadas em tempo real
  para todo mundo que também estiver com a página aberta.
- **Sair**: menu "⋯" → "🚪 Sair" encerra a sessão naquele navegador e volta para a tela de login.
  O menu também mostra com qual e-mail a pessoa está conectada.
- **Indicador no cabeçalho**: `☁ Publicado na nuvem` (tudo certo), `⚠ Falha ao publicar`
  (problema temporário de conexão — tenta de novo sozinho) ou `⚠ Site não configurado` (os
  valores do Supabase ainda não foram preenchidos no `index.html`).

## Personalizando as abas do menu (sem precisar de código)

O **"⚙️ Gerenciar abas do menu"** lista **todas** as abas (Visão geral, as de quadro, Câmaras Frias, To Do's, Agenda, Capacitação e Desenvolvimento e Relatórios): dá para **mudar a ordem de qualquer uma com ▲▼** e **ocultar/mostrar** as que não usa (ocultar não apaga nada; só a "Visão geral" não pode ser ocultada). As abas de quadro ("ITC Belo Horizonte", "Transportes" etc.) ainda podem ser adicionadas, editadas e removidas, direto pelo site, sem editar nenhum arquivo:

1. Clique no menu **"⋯"** (canto superior direito) → **"⚙️ Gerenciar abas do menu"**.
2. Nessa janela dá para:
   - **Adicionar** uma aba nova ("+ Adicionar aba") — escolha um ícone (emoji), o nome, os nomes
     das duas colunas do quadro (ex.: "Em andamento" / "Concluídas") e se os cartões daquela aba
     têm prazo (sem data, uma data só, ou um período com início e fim).
   - **Editar** uma aba existente (nome, ícone, nomes das colunas, tipo de prazo).
   - **Reordenar** com as setinhas ▲▼ — a ordem ali é a mesma ordem das abas no cabeçalho.
   - **Remover** uma aba — pede confirmação, porque apaga também todos os cartões daquela aba.
3. As alterações ficam salvas na hora (no navegador e, se o site estiver configurado com o banco
   compartilhado, também publicadas na nuvem para toda a equipe).

As abas **"Visão geral"**, **"To Do's"** e **"Relatórios"** são fixas e não
aparecem nessa lista — elas têm uma função própria no site (painel-resumo, organização de eventos
e geração de PDFs), diferente de um quadro comum.

**Importante:** essa personalização não exige nenhum passo extra no GitHub, no Supabase ou no
Netlify. As abas ficam guardadas junto com o resto dos dados do quadro (o mesmo lugar onde já
ficam os cartões), então continuam funcionando normalmente com a configuração que você já tem —
só é preciso atualizar o arquivo `index.html` (ver "Passo a passo — 3" e a seção seguinte) para
que o botão "⚙️ Gerenciar abas do menu" apareça no site.

## O que funciona igual, fora do Claude

- Os quadros (kanban), os cartões, a aba de To Do's, a aba de Relatórios, busca,
  tema claro/escuro.
- **Exportação em PDF** (Relatório Final de Utilização de Peças, Termo de Utilização, Protocolo de
  Transporte, Ações Semanais, Conferência de Peças, lista de retirada de peças): geração de
  PDF em JavaScript puro, sem depender de biblioteca nenhuma — inclusive as imagens (logo e
  certificados) são embutidas diretamente, sem nenhum serviço externo.
- **Backup/Restaurar (`.json`)**: continua funcionando — bom para uma cópia de segurança extra,
  além do banco compartilhado.

## Aba "✅ To Do's" — gestão dos seus projetos

A antiga aba "Planejamento de Eventos" foi substituída por uma lista de tarefas organizada por
projeto (os dados antigos de eventos foram descartados, a pedido).

- **Novo projeto:** escreva o nome no topo, escolha a prioridade (alta, média, baixa) e aperte
  Enter. Cada projeto vira um cartão com cor da prioridade, **prazo**, barra de progresso e um
  campo de **notas**.
- **Tarefas:** dentro do projeto, escreva a tarefa e aperte Enter. Marque a caixinha quando
  fizer (fica riscada). Cada tarefa tem sua própria **prioridade** (clique na etiqueta para
  alternar alta → média → baixa) e **prazo** — prazos vencidos ficam em vermelho.
- **Ordenar projetos:** por prioridade (padrão), prazo, mais recentes, nome ou **manual** (setas
  ▲ ▼). Projetos concluídos vão para o fim automaticamente.
- **Ordenar tarefas:** setas ▲ ▼ em cada tarefa, ou o botão "⇅ Ordenar tarefas por prioridade".
- **Filtros:** Todos / Em andamento / Concluídos, e "Ocultar tarefas concluídas". O número na
  aba mostra quantas tarefas ainda estão abertas.
- Dá para recolher um projeto (▾), limpar as tarefas concluídas ou excluir o projeto inteiro.

**Importante:** isso não exige nenhuma alteração no Supabase, no GitHub ou no Netlify — os
projetos ficam guardados junto com o resto do quadro (o mesmo banco que você já configurou). Só é
preciso publicar esta versão atualizada do `index.html`.

## Novo tipo de relatório: Protocolo de Transporte

Na aba **Relatórios**, agora existe também **"🚑 Protocolo de Transporte"** — gera o PDF de 5
páginas (capa do protocolo, lista de transporte, declaração de conformidade, Anexo I — certificado
de acreditação AATB, Anexo II — carta de acompanhamento AATB) no mesmo molde do documento modelo
que você enviou, com todo o texto fixo (parágrafos de conformidade, declaração, assinaturas,
cabeçalho/rodapé, as duas imagens do anexo AATB) exatamente igual em todo PDF gerado.

Como funciona:

- **Campos editáveis** (equivalentes ao que estava destacado em amarelo no documento modelo):
  unidade (campo livre — digite só o nome, ex.: "BH" ou "Recife"; o "ITC" entra sozinho — e as
  unidades já usadas ficam salvas como botões para escolher com 1 clique, com "✕" para remover da
  lista), CNPJ, datas de emissão e da declaração, pessoa de contato, a **rota do transporte**
  (etapas com data e endereço) e a **lista de transporte** (tipo de material e os códigos de
  identificação — um por linha; a quantidade é contada sozinha a partir de quantos códigos você
  digitar).
- **Numeração do transporte** (o que estava em vermelho no documento modelo): é um número que **só
  avança sozinho, em ordem crescente**, no exato momento em que você clica em "Gerar PDF" pela
  primeira vez para aquele transporte. O formulário sempre mostra, antes de gerar, qual vai ser o
  próximo número. Baixar de novo um protocolo do histórico **não** consome um número novo — ele
  reaproveita o número já emitido daquele transporte. Já o botão "↺ Carregar" (que traz os dados de
  um protocolo antigo de volta ao formulário, como ponto de partida para um transporte novo) limpa
  o número, para que o próximo "Gerar PDF" emita um número novo, e não repita o anterior.
- **Visual do PDF:** os campos que mudam a cada transporte e o código saem em **preto** (ou **branco**
  quando o fundo é verde-escuro). **Todos os PDFs do app** (este, Utilização, Termo e os demais) usam a mesma fonte, embutida no próprio arquivo — então aparece igual em qualquer
  computador ou celular. A fonte usada hoje é a *Instrument Sans* (gratuita), parecida com a
  Avenir; a Avenir original é licenciada e o arquivo dela precisaria ser fornecido.
- O histórico de protocolos já emitidos fica logo abaixo do formulário, com opção de carregar como
  modelo, baixar de novo ou excluir.

**Importante:** essa funcionalidade também não exige nenhuma alteração no Supabase, no GitHub ou
no Netlify — os protocolos e o contador da numeração ficam guardados junto com o resto do quadro
(o mesmo banco que você já configurou). Só é preciso publicar esta versão atualizada do
`index.html`.

## Novidades em Relatórios: assinatura, técnico local e Ações Semanais

**Assinatura digitalizada.** O *Relatório Final de Utilização* e o *Termo de Utilização* agora saem com a
sua assinatura (sem fundo, em tamanho pequeno e proporcional) sobre a linha de assinatura. Em cada um
desses dois formulários há a opção **"Incluir minha assinatura digitalizada no PDF"** — desmarque quando
outra pessoa for assinar. A assinatura também aparece no relatório de Ações Semanais.

**Termo de Utilização — técnico(a) de laboratório local.** O PDF ganhou um segundo bloco de assinatura,
em branco, com linha para nome legível/unidade e data — cada unidade preenche o nome do seu técnico
no próprio papel e ele assina in loco.

**🗓️ Ações Semanais do Técnico** (novo tipo, em Relatórios). Um relatório por unidade e por semana:
- **Cursos**: um cartão por curso (nome, data, horário, coordenação) com a lista de peças destinadas a ele
  e o **dia de descongelamento** de cada peça. Atalho: informe "descongelar N dias antes do curso" e clique
  em *Preencher datas vazias* (não altera datas que você já escolheu).
- Cursos que duram mais de um dia: informe o **"Último dia"** — o curso aparece em cada dia no calendário ("Dia 1 de 3") e o período sai no cabeçalho do curso.
- **Dias bloqueados**: marque dias (ou períodos) em que a unidade não pode receber atividades — obras, manutenção,
  feriado. Aparecem em cinza no calendário (com o motivo) e numa seção própria do PDF. Se houver curso, ação ou
  descongelamento num dia bloqueado, o app avisa antes de gerar o PDF.
- **Ações extra lab**: ação, data, horário, **que horas o transporte chega**, local, **peças a levar**
  (uma por linha), observações e o **descongelamento** das peças da ação (data e horário, ou "dias antes da ação" + Calcular data) — marcado no calendário.
- O PDF abre com um **calendário da semana** (dia a dia, com os cursos, as ações extra lab e os dias de
  descongelamento marcados por cor) e depois traz os detalhes: os cursos (com o dia de descongelamento de cada peça), as ações extra lab, observações gerais e
  somente a sua assinatura.
- Fica salvo no histórico (Carregar / Baixar de novo / Excluir), igual aos outros relatórios.

Nada muda no Supabase, no Netlify nem no GitHub: os dados novos são guardados no mesmo registro que o app já usa.

## 🔎 Novo tipo de relatório: Conferência de Peças

Em **Relatórios → 🔎 Conferência de Peças** você emite um termo (PDF A4) certificando que o cliente conferiu,
antes do curso, as peças destinadas a ele.

- **Preencha**: unidade, cliente/empresa, curso e data do curso, **dia (e horário) da visita**, as **peças
  selecionadas** (código, tipo, observação e a caixinha "Conferida"), **observações importantes**, **quem
  conferiu** (uma ou mais pessoas do cliente) e **quem do ITC estava presente**.
- Dá para **colar uma lista** de peças (uma por linha, "código — tipo") e **marcar todas como conferidas**.
  Peça desmarcada sai com o quadradinho vazio, para o cliente marcar a caneta na visita.
- O PDF traz: dados da visita, tabela de peças, observações (ou linhas em branco para escrever à mão),
  declaração automática, **um espaço de assinatura para cada pessoa do cliente** e o **espaço de assinatura do
  ITC presente** com data. Listas grandes continuam em outra página com o cabeçalho repetido.
- Cada PDF emitido fica no **histórico** (Carregar / Baixar de novo / Excluir). Não precisa de nenhuma
  alteração no Supabase, Netlify ou GitHub.

## 🌡️ Câmaras Frias (nova aba operacional)

Controle de temperatura das câmaras frias das unidades ITC, com **duas leituras por dia (manhã e tarde)**.
- Na primeira vez, clique em *Criar 1 câmara refrigerada por unidade* (ou cadastre à mão em *Gerenciar câmaras*).
  Cada câmara tem nome, unidade, tipo e **faixa de temperatura** — os valores iniciais são sugestões
  (refrigerada 2 a 8 °C; congelada −25 a −15 °C). **Ajuste conforme o procedimento do setor.**
- **Registro do dia**: digite a temperatura de cada câmara na manhã e na tarde (o horário é preenchido sozinho).
  Dá para voltar a dias anteriores para completar registros esquecidos.
- **Monitoramento automático** — cada câmara recebe um status:
  - **Alerta**: as 2 últimas leituras fora da faixa, ou a última mais de 3 °C fora da faixa (possível defeito).
  - **Atenção**: leitura isolada fora da faixa; tendência de subida (ou queda, em refrigerada) de 1,5 °C ou mais
    na média das últimas 4 leituras; diferença de mais de 4 °C entre manhã e tarde; ou leituras pendentes nos últimos 3 dias.
- Cada câmara tem um gráfico (7, 14 ou 30 dias) com a faixa ideal sombreada, estatísticas e a tabela dos últimos 7 dias.
- O número de câmaras com problema aparece na aba (⚠) e como aviso na *Visão geral*.
- Os dados ficam no mesmo registro do Supabase e entram em todos os backups.

## ☁ Backup do programa inteiro no Google Drive (via Google Apps Script)

O backup é feito por um **script do Google** (arquivo `backup-kefraya.gs`, nesta pasta) que roda na sua conta Google.
A cada execução ele cria/usa a pasta **Backups Central Kefraya** no seu Drive e salva:
- `central-kefraya-dados-AAAA-MM-DD_HHhMM.json` — todos os dados de todas as abas (restaure em *⋯ → Importar backup*);
- `central-kefraya-programa-….html` — cópia do programa (o site publicado no Netlify);
- pasta `anexos` — cópia dos arquivos anexados nos cartões (só baixa os novos).
Mantém os últimos 30 backups; falhas chegam por e-mail.

**Instalação (uma vez):**
1. No Supabase (*Authentication → Users*), crie uma conta só para o backup (e-mail + senha, "Auto Confirm User").
2. Em script.google.com, crie um projeto, cole o conteúdo de `backup-kefraya.gs`, preencha os valores em `configurar()`
   (URL e chave anon do Supabase, e-mail/senha da conta do backup, endereço do site) e rode **configurar**.
   Depois **apague a senha do código**. Rode **testarConexao** e **fazerBackup** para conferir.
3. Rode **criarGatilhoDiario** para o backup acontecer sozinho todo dia (~2h da manhã).

**Ligar o botão "Backup no Drive" do app ao script:**
1. No Apps Script, rode **configurarAcessoApp** e copie o *código de acesso* que aparece no registro de execução.
2. *Implantar → Nova implantação → App da Web*; **Executar como: Eu**; **Quem tem acesso: Qualquer pessoa**.
   Copie o endereço que termina em `/exec`. (O acesso "Qualquer pessoa" é seguro porque o script só responde com o
   código de acesso certo.)
3. No app, clique em **Backup no Drive** (ou *⋯ → Configurar backup no Drive*), cole o endereço e o código e clique em *Testar e salvar*.
   A partir daí, o botão faz o backup com um clique.
4. Sempre que você editar o código do script, faça *Implantar → Gerenciar implantações → editar → Nova versão*
   para a mudança valer no botão do app (o endereço continua o mesmo).

## 📅 Agenda (nova aba) — calendário + prazos do To Do's + Google Agenda

A aba **📅 Agenda** reúne, num calendário só (visões **Mês**, **Semana** e **Lista**):

- seus **compromissos e tarefas do dia** (botão **+ Novo**, ou o campo "Adicionar neste dia…" ao lado do calendário — a tarefa tem caixinha para marcar como feita);
- **tudo do To Do's que tiver prazo** (tarefas e projetos), automaticamente — marcar a caixinha na agenda marca também no To Do's;
- os **prazos dos cartões das unidades** (início/fim de cursos, transportes, vistorias…);
- os eventos do seu **Google Agenda** (veja abaixo).

**Cores:** em **🎨 Categorias e cores** você cria categorias (ITC Jardins, Lapidário, Pessoal… já vêm prontas) e escolhe a cor de cada uma. As **palavras-chave** pintam sozinhas: tudo que tiver "jardins" no título (evento do Google, projeto do To Do's) vai para a categoria ITC Jardins. Cada projeto do To Do's também tem um seletor de categoria. Dá para ligar/desligar fontes e categorias nos botões acima do calendário.

**Painel na Visão geral — "Agenda de hoje":** atrasados (em vermelho), hoje, amanhã e próximos 7 dias; o próximo compromisso ("em 40 min"), aviso de **conflito de horário** e caixinhas para dar baixa direto ali. A aba Agenda no menu mostra ⚠ quando há algo atrasado, ou quantos itens pendentes há hoje.

### Ligar o Google Agenda (uma vez só, ~5 minutos)

O app usa o **mesmo script do Google do backup** (`backup-kefraya.gs`) — não precisa de nenhum cadastro novo.

1. Abra o seu projeto em **script.google.com**, apague todo o código do arquivo e cole o **novo** `backup-kefraya.gs` (desta pasta). Não rode `configurar` de novo — suas configurações já estão guardadas.
2. No menu de funções (topo), escolha **autorizarAgenda** e clique em **Executar**. O Google vai pedir permissão para acessar o calendário: *Revisar permissões → sua conta → Avançado → Acessar (não seguro) → Permitir*. (Aparece o aviso "não verificado" porque o script é seu, não de uma empresa.)
3. Clique em **Implantar → Gerenciar implantações →** lápis ✎ **→ Versão: Nova versão → Implantar**. O endereço `/exec` continua o mesmo.
4. No app, abra a aba **Agenda** e clique **⟳ Sincronizar**. Pronto: seus calendários aparecem (de 45 dias atrás a 180 dias à frente) e o app atualiza sozinho a cada 15 minutos enquanto estiver aberto.

Se o botão "Backup no Drive" já funciona, o endereço e o código de acesso já estão no app. Se a mensagem disser que o script é a "versão antiga", repita os passos 1 a 3.

**Criar no Google:** ao criar um compromisso, marque **"Também criar no Google Agenda"** — ele nasce no seu calendário principal e, depois, editar/excluir aqui também atualiza lá. Eventos que já existiam no Google também podem ser **editados (✎) e excluídos (🗑) pelo app**: título, data, hora e local são gravados direto no Google (a descrição e os convidados não são mexidos). Eventos que **se repetem** (séries) aparecem com 🔁 e só podem ser alterados no próprio Google, para você não mexer na série inteira sem querer. Agendas somente leitura (como as assinadas por link) não aceitam alteração — o app avisa.

*Atualizou o app mas o ✎ dá erro?* O script do Google também precisa ser atualizado: cole o novo `backup-kefraya.gs` e crie uma **nova versão** da implantação (teste: `…/exec?acao=ping&token=SEU_CODIGO` deve mostrar `"versao":3`).

**Privacidade:** os eventos lidos do Google ficam guardados **só no navegador** de quem sincronizou (não vão para o quadro compartilhado). Já os compromissos criados no app e o endereço/código do script ficam no quadro compartilhado — quem entra com login na Central enxerga isso, então só use a ligação com o Google se todo mundo que tem login puder ver a sua agenda por ali.

### Novidades da Agenda (v17)

- **Semana por hora:** na visão **Semana** os compromissos aparecem numa grade de horas compacta, ocupando o tempo real (um evento das 9h às 18h ocupa todas essas horas). Itens que se sobrepõem ficam **lado a lado**, como no Google Agenda, para dar para ler todos; passe o mouse num bloco estreito para ele abrir inteiro. O botão **⤢ Ampliar semana** esconde o painel do dia e deixa a grade mais larga. Itens sem horário ficam na faixa **"dia todo"** no alto. A linha vermelha marca a hora de agora. **Dois cliques** num horário vazio cria um item ali.
- **Hora de término também nas tarefas:** no formulário (e no "Adicionar neste dia…", campo **até**) tarefas aceitam início e fim, como os compromissos.
- **Ações direto no calendário:** clique num item (no mês, na semana ou na lista) para **abrir/editar**; as tarefas têm uma **caixinha** para marcar como feita ali mesmo. Itens vindos do To Do's/cartões abrem um resumo com "marcar como feita" e "abrir onde foi cadastrado".
- **Cores mais vivas:** nova paleta e itens preenchidos com a cor da categoria. Categorias que ainda usavam as cores escuras antigas foram trocadas automaticamente pelas novas; cores que você escolheu por fora da paleta ficam como estão.

- **Tarefas do To Do's com horário e cor própria:** na aba To Do's, assim que a tarefa tem **prazo**, aparecem os campos de **hora de início e término** (opcionais) e uma **caixinha de cor** (o ↺ volta à cor da categoria do projeto). Com horário, a tarefa vai para a grade da semana no horário certo, em vez de ficar na faixa "dia todo". Também dá para ajustar tudo clicando na tarefa **direto no calendário** (botão "Salvar horário e cor").

## ⏱️ Relatórios → Tempos e Movimentos do Evento (novo)

Informativo operacional de **1 página** para a gestão geral do prédio. Você preenche: unidade, para quem é, evento, empresa, data(s), local/salas, participantes, **responsável da empresa** (e contato), responsável ITC, o **cronograma** (etapa por etapa, com horário, local e responsável) e o **apoio necessário do prédio/equipe** (abertura, montagem, limpeza, segurança, carga e descarga… com atalhos de um clique e horário de cada um), mais observações importantes. O PDF mostra sozinho a **janela de uso do prédio** (do primeiro ao último horário, incluindo montagem e limpeza). Se houver muitas linhas, a letra diminui um pouco para caber em 1 página; se ainda assim não couber, o PDF segue em mais páginas com o cabeçalho da tabela repetido. O PDF **sempre ordena por dia e horário**, mesmo que você digite as linhas fora de ordem (linha com o "dia" em branco usa o dia da linha de cima; a primeira usa a data inicial do evento; linha sem horário fica colada na de cima; "8:30" e "08:30" valem igual). **Quando o evento tem mais de um dia** (campo "dia" nas linhas), o PDF coloca uma **faixa escura com o dia da semana e a data** (ex.: "QUINTA-FEIRA · 10/12/2026") a cada mudança de dia, nas duas tabelas; as linhas só mostram o horário, e a faixa se repete ("continuação") se o dia passar para outra página. As colunas ganharam divisórias para ficar mais fácil de ler. Cada linha das tabelas pode ter uma **cor** (amarelo, verde, azul, rosa, laranja, roxo) para destacar momentos separados do evento; a cor sai no PDF como faixa na linha. Fica um histórico para recarregar/baixar de novo. (Este é um relatório novo; o antigo "Tempos e Movimentos" de outro setor continua removido.)

## 🎓 Capacitação e Desenvolvimento (nova aba)

Para planejar a formação do seu time de técnicos. Para cada técnico: **nome**, **unidade**, **desde quando está na unidade** (o app calcula o "há 2 anos e 3 meses") e a lista de **skills** que você vai treinar com ele. Cada skill tem uma **caixinha "já treinei"** e o **dia** em que o treinamento aconteceu (marcar a caixinha preenche com a data de hoje; dá para trocar), mais uma observação opcional. Há barra de progresso por técnico, filtro por unidade, busca por nome e o botão **"+ Skill para vários técnicos"** para criar a mesma skill em quem você escolher. Os dados ficam no quadro compartilhado, como o resto.

## Anexar arquivos do computador

O botão **"📎 Anexar arquivo do computador"**, dentro de cada cartão, envia o arquivo para um
espaço de armazenamento privado no seu próprio Supabase (recurso chamado *Storage*), no mesmo
projeto onde já fica o quadro — não depende de nada do Claude.

- **Continua fechado:** só quem tem login consegue enviar, ver ou baixar os arquivos anexados —
  a mesma regra que já protege o resto do quadro.
- **Limite de 20 MB** por arquivo.
- Ao clicar em "↗" para abrir um anexo, o site pede ao Supabase um link válido só por 60 segundos
  — por isso não existe um link fixo e permanente para cada arquivo (mais seguro: mesmo que
  alguém veja esse link, ele expira rapidinho).
- Colar um **link** (por exemplo, do Google Drive), no campo ao lado, continua funcionando
  normalmente — é útil para arquivos que já estão salvos em outro lugar.

Isso já vem configurado no `supabase-setup.sql` desta pasta (passo 6 do script, seção "Espaço de
anexos"). Se você configurou o banco compartilhado **antes** dessa funcionalidade existir, basta
rodar o `supabase-setup.sql` atualizado de novo no SQL Editor do seu projeto — o script inteiro é
seguro para rodar mais de uma vez (ele não apaga nada que já existe, só garante que o espaço de
anexos e as regras dele estejam corretos).

---

Qualquer ajuste que quiser fazer depois — cores, novos campos, nova aba — é só me pedir aqui,
como sempre. Só não esqueça de sempre me mandar a versão mais atual se você já tiver editado o
`index.html` por fora, para eu não perder nenhuma mudança sua.
