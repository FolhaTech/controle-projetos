export const MARKUP = `
<header>
  <div class="top">
    <div class="brand">Projetos <b>&amp;</b> ROI</div>
    <nav>
      <a href="#painel" data-v="painel">Painel</a>
      <a href="#projetos" data-v="projetos">Projetos</a>
      <a href="#parametros" data-v="parametros">Parâmetros</a>
      <a href="#configuracoes" data-v="configuracoes">Configurações</a>
    </nav>
    <button id="b-logout" class="ghost">Sair</button>
  </div>
</header>

<main class="wrap">
  <p class="status-line" id="st" role="status">Carregando dados…</p>

  <section id="v-painel" hidden>
    <h1 id="p-title">Portfólio de projetos</h1>
    <p class="note" id="p-sub"></p>
    <div class="kpis" id="p-kpis"></div>
    <div class="grid2">
      <div class="panel"><h2>Economia líquida anual por projeto</h2><div class="bars" id="p-rank"></div></div>
      <div class="panel">
        <h2>Projetos por status</h2><div class="pipe" id="p-pipe"></div>
        <h2 style="margin-top:24px">Economia líquida anual por área</h2><div class="bars" id="p-area"></div>
      </div>
    </div>
    <div class="panel" style="margin-top:20px">
      <h2>Prazos</h2>
      <div class="scroll"><table class="stack" id="p-prazos"><thead><tr><th>Projeto</th><th>Status</th><th>Responsável</th><th>Entrega prevista</th><th>Situação</th></tr></thead><tbody></tbody></table></div>
    </div>
  </section>

  <section id="v-projetos" hidden>
    <div class="headrow">
      <h1>Projetos</h1>
      <div class="acts">
        <button id="b-export" class="ghost">Exportar para Excel</button>
        <button id="b-new" class="pri">Novo projeto</button>
      </div>
    </div>
    <div class="filters">
      <div class="q"><label for="f-q">Buscar</label><input id="f-q" type="search" placeholder="Nome, código, cliente, responsável…"></div>
      <div><label for="f-status">Status</label><select id="f-status"></select></div>
      <div><label for="f-area">Área</label><select id="f-area"></select></div>
      <div><label for="f-tipo">Tipo</label><select id="f-tipo"></select></div>
      <div><button id="f-clear" class="ghost">Limpar</button></div>
    </div>
    <div class="tablebox scroll"><table class="stack" id="t-list"><thead></thead><tbody></tbody></table></div>
    <p class="note" id="l-count"></p>
  </section>

  <section id="v-parametros" hidden class="cfg">
    <h1>Parâmetros de cálculo</h1>
    <p class="note">Valem para todos os projetos. Cada projeto pode sobrescrever o fator de encargos e as horas por mês.</p>
    <fieldset>
      <legend>Premissas gerais</legend>
      <div class="f">
        <div><label for="c-encargos">Fator de encargos</label><input id="c-encargos" type="number" step="0.05" min="1"><div class="hint">1,0 = só salário. CLT costuma ficar entre 1,7 e 2,0.</div></div>
        <div><label for="c-horas">Horas de trabalho por mês</label><input id="c-horas" type="number" step="1" min="1"></div>
        <div><label for="c-taxa">Taxa de desconto anual (%)</label><input id="c-taxa" type="number" step="0.25" min="0"><div class="hint">Usada no VPL. Ex.: Selic ou custo de capital.</div></div>
        <div><label for="c-horiz">Horizonte de análise (meses)</label><input id="c-horiz" type="number" step="1" min="1"><div class="hint">Período usado no ROI e no VPL.</div></div>
      </div>
    </fieldset>
    <div class="edbar"><button id="c-save" class="pri">Salvar parâmetros</button></div>
  </section>

  <section id="v-configuracoes" hidden class="cfg">
    <h1>Configurações</h1>
    <fieldset>
      <legend>Minha senha</legend>
      <p class="note" id="cf-quem"></p>
      <div class="f">
        <div><label for="cf-atual">Senha atual</label><input id="cf-atual" type="password" autocomplete="current-password"></div>
        <div><label for="cf-nova">Nova senha</label><input id="cf-nova" type="password" autocomplete="new-password"><div class="hint">Mínimo de 8 caracteres.</div></div>
        <div><label for="cf-nova2">Repita a nova senha</label><input id="cf-nova2" type="password" autocomplete="new-password"></div>
      </div>
      <div class="edbar"><button id="cf-trocar" class="pri">Alterar minha senha</button></div>
    </fieldset>
    <div id="cf-admin" hidden>
      <fieldset>
        <legend>Novo usuário</legend>
        <div class="f">
          <div><label for="nu-email">E-mail</label><input id="nu-email" type="email" autocomplete="off"></div>
          <div><label for="nu-senha">Senha inicial</label><input id="nu-senha" type="text" autocomplete="off"><div class="hint">Mínimo de 8 caracteres. Repasse à pessoa; ela pode trocar depois.</div></div>
          <div><label for="nu-admin">Perfil</label><select id="nu-admin"><option value="0">Usuário comum</option><option value="1">Administrador</option></select></div>
        </div>
        <div class="edbar"><button id="nu-gerar" class="ghost" type="button">Gerar senha</button><button id="nu-criar" class="pri">Criar usuário</button></div>
      </fieldset>
      <fieldset>
        <legend>Usuários</legend>
        <div class="tablebox scroll"><table class="stack" id="cf-lista"><thead><tr><th>E-mail</th><th>Perfil</th><th>Situação</th><th>Ações</th></tr></thead><tbody></tbody></table></div>
      </fieldset>
    </div>
  </section>

  <section id="v-editor" hidden>
    <div class="edbar">
      <h1 id="e-title">Novo projeto</h1>
      <button id="e-cancel" class="ghost">Voltar</button>
      <button id="e-del" class="danger ghost" hidden>Excluir</button>
      <button id="e-save" class="pri">Salvar</button>
    </div>
    <form id="ef" class="ed" novalidate>
      <div>
        <fieldset>
          <legend>Identificação</legend>
          <div class="f">
            <div><label for="codigo">Código</label><input id="codigo" name="codigo"></div>
            <div class="w2"><label for="nome">Nome do projeto *</label><input id="nome" name="nome" required></div>
            <div class="wa"><label for="descricao">Descrição e objetivo</label><textarea id="descricao" name="descricao"></textarea></div>
            <div><label for="area">Área</label><input id="area" name="area" list="dl-area"></div>
            <div><label for="cliente">Cliente</label><input id="cliente" name="cliente" list="dl-cliente"></div>
            <div><label for="tipo">Tipo</label><input id="tipo" name="tipo" list="dl-tipo"></div>
            <div><label for="tecnologia">Tecnologia / ferramenta</label><input id="tecnologia" name="tecnologia"></div>
            <div><label for="prioridade">Prioridade</label><select id="prioridade" name="prioridade"><option>Alta</option><option selected>Média</option><option>Baixa</option></select></div>
            <div><label for="status">Status</label><select id="status" name="status"></select></div>
          </div>
        </fieldset>
        <fieldset>
          <legend>Pessoas</legend>
          <div class="f">
            <div><label for="solicitante">Solicitante</label><input id="solicitante" name="solicitante"></div>
            <div><label for="dono">Dono do processo</label><input id="dono" name="dono"></div>
            <div><label for="responsavel">Responsável técnico</label><input id="responsavel" name="responsavel"></div>
            <div><label for="equipe">Equipe</label><input id="equipe" name="equipe"></div>
          </div>
        </fieldset>
        <fieldset>
          <legend>Prazos e andamento</legend>
          <div class="f">
            <div><label for="dtSolicitacao">Data da solicitação</label><input id="dtSolicitacao" name="dtSolicitacao" type="date"></div>
            <div><label for="inicioPrev">Início previsto</label><input id="inicioPrev" name="inicioPrev" type="date"></div>
            <div><label for="inicioReal">Início real</label><input id="inicioReal" name="inicioReal" type="date"></div>
            <div><label for="entregaPrev">Entrega prevista</label><input id="entregaPrev" name="entregaPrev" type="date"></div>
            <div><label for="entregaReal">Entrega real</label><input id="entregaReal" name="entregaReal" type="date"></div>
            <div><label for="progresso">% concluído</label><input id="progresso" name="progresso" type="number" min="0" max="100" step="5"></div>
          </div>
        </fieldset>
        <fieldset>
          <legend>Processo atual e ganho</legend>
          <div class="f">
            <div><label for="tManual">Tempo manual por execução (min)</label><input id="tManual" name="tManual" type="number" min="0" step="any"></div>
            <div><label for="tAuto">Tempo humano com automação (min)</label><input id="tAuto" name="tAuto" type="number" min="0" step="any"><div class="hint">Conferência, exceções, reprocesso.</div></div>
            <div><label for="execMes">Execuções por mês (previsto)</label><input id="execMes" name="execMes" type="number" min="0" step="any"></div>
            <div><label for="execMesReal">Execuções por mês (realizado)</label><input id="execMesReal" name="execMesReal" type="number" min="0" step="any"></div>
            <div><label for="salarioExec">Salário de quem executa (R$/mês)</label><input id="salarioExec" name="salarioExec" type="number" min="0" step="any"></div>
            <div><label for="outrosGanhos">Outros ganhos (R$/mês)</label><input id="outrosGanhos" name="outrosGanhos" type="number" min="0" step="any"><div class="hint">Menos erros, multas evitadas, receita.</div></div>
          </div>
        </fieldset>
        <fieldset>
          <legend>Investimento (custo único)</legend>
          <div class="f">
            <div><label for="devHorasEst">Horas de desenvolvimento (estimado)</label><input id="devHorasEst" name="devHorasEst" type="number" min="0" step="any"><div class="hint">Inclua análise, testes e implantação.</div></div>
            <div><label for="devHorasReal">Horas de desenvolvimento (realizado)</label><input id="devHorasReal" name="devHorasReal" type="number" min="0" step="any"></div>
            <div><label for="salarioDev">Salário de quem desenvolve (R$/mês)</label><input id="salarioDev" name="salarioDev" type="number" min="0" step="any"></div>
            <div><label for="investOutros">Outros investimentos (R$)</label><input id="investOutros" name="investOutros" type="number" min="0" step="any"><div class="hint">Licença inicial, consultoria, hardware.</div></div>
          </div>
        </fieldset>
        <fieldset>
          <legend>Custos recorrentes</legend>
          <div class="f">
            <div><label for="licencasMes">Licenças e infraestrutura (R$/mês)</label><input id="licencasMes" name="licencasMes" type="number" min="0" step="any"></div>
            <div><label for="manutHorasMes">Manutenção (horas/mês)</label><input id="manutHorasMes" name="manutHorasMes" type="number" min="0" step="any"><div class="hint">Calculadas pelo custo-hora de quem desenvolve.</div></div>
            <div><label for="encargos">Fator de encargos deste projeto</label><input id="encargos" name="encargos" type="number" min="1" step="0.05" placeholder="padrão"><div class="hint">Vazio usa o padrão dos parâmetros.</div></div>
            <div><label for="horasMes">Horas por mês deste projeto</label><input id="horasMes" name="horasMes" type="number" min="1" step="1" placeholder="padrão"></div>
          </div>
        </fieldset>
        <fieldset>
          <legend>Observações</legend>
          <div class="f">
            <div class="wa"><label for="obs">Observações e histórico</label><textarea id="obs" name="obs"></textarea></div>
            <div class="wa"><label for="links">Links (documentação, repositório, chamado)</label><input id="links" name="links" placeholder="https://…"></div>
          </div>
        </fieldset>
      </div>
      <aside class="calc" aria-live="polite">
        <div class="mode" role="group" aria-label="Cenário">
          <button type="button" id="m-prev" aria-pressed="true">Previsto</button>
          <button type="button" id="m-real" aria-pressed="false">Realizado</button>
        </div>
        <h3 id="k-roilabel">ROI no horizonte</h3>
        <div class="big" id="k-roi">—</div>
        <dl id="k-dl"></dl>
        <div class="warn" id="k-warn"></div>
      </aside>
    </form>
    <datalist id="dl-area"></datalist><datalist id="dl-cliente"></datalist><datalist id="dl-tipo"></datalist>
  </section>
</main>
<div class="toast" id="toast" role="status"></div>
`;
