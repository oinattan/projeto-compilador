/* ══════════════════════════════════════════════════════════
   Compilador Didático — Dashboard Logic (Vanilla JS)
   ══════════════════════════════════════════════════════════ */

document.addEventListener('DOMContentLoaded', () => {
  // Elements
  const codeEditor = document.getElementById('codeEditor');
  const lineNumbers = document.getElementById('lineNumbers');
  const selectTestFile = document.getElementById('selectTestFile');
  const inputFileName = document.getElementById('inputFileName');
  const btnSaveTest = document.getElementById('btnSaveTest');
  const btnClearCode = document.getElementById('btnClearCode');
  const btnRunCode = document.getElementById('btnRunCode');
  const btnCompile = document.getElementById('btnCompile');
  const compilerStatus = document.getElementById('compilerStatus');
  const toast = document.getElementById('toast');
  
  // Tab Elements
  const tabLinks = document.querySelectorAll('.tab-link');
  const tabPanes = document.querySelectorAll('.tab-pane');
  
  // Output Elements
  const terminalOutput = document.getElementById('terminalOutput');
  const btnClearTerminal = document.getElementById('btnClearTerminal');
  const tacOutput = document.getElementById('tacOutput');
  const btnCopyTac = document.getElementById('btnCopyTac');
  const buildOutput = document.getElementById('buildOutput');
  
  // Test Suite Elements
  const btnRunAllTests = document.getElementById('btnRunAllTests');
  const testsSummary = document.getElementById('testsSummary');
  const sumTotal = document.getElementById('sumTotal');
  const sumSuccess = document.getElementById('sumSuccess');
  const sumFailed = document.getElementById('sumFailed');
  const testsGrid = document.getElementById('testsGrid');

  // Cache to store file contents locally
  let testFiles = [];

  // Initialize
  syncLineNumbers();
  loadTestFiles();

  /* ── EDITOR LINE NUMBERS & TAB HANDLING ────────────────── */
  function syncLineNumbers() {
    const lines = codeEditor.value.split('\n').length;
    let html = '';
    for (let i = 1; i <= lines; i++) {
      html += `<div>${i}</div>`;
    }
    lineNumbers.innerHTML = html;
  }

  codeEditor.addEventListener('input', syncLineNumbers);
  
  codeEditor.addEventListener('scroll', () => {
    lineNumbers.scrollTop = codeEditor.scrollTop;
  });

  // Keep line numbers synced on textarea resize
  new ResizeObserver(syncLineNumbers).observe(codeEditor);

  // Tab key inserts 4 spaces
  codeEditor.addEventListener('keydown', (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const start = codeEditor.selectionStart;
      const end = codeEditor.selectionEnd;
      const val = codeEditor.value;
      codeEditor.value = val.substring(0, start) + '    ' + val.substring(end);
      codeEditor.selectionStart = codeEditor.selectionEnd = start + 4;
      syncLineNumbers();
    }
  });

  /* ── TOAST NOTIFICATION ────────────────────────────────── */
  function showToast(message, type = 'success') {
    toast.textContent = message;
    toast.className = `toast show ${type}`;
    setTimeout(() => {
      toast.classList.remove('show');
    }, 4000);
  }

  /* ── TAB NAVIGATION ────────────────────────────────────── */
  tabLinks.forEach(link => {
    link.addEventListener('click', () => {
      const targetTab = link.dataset.tab;
      
      tabLinks.forEach(l => l.classList.remove('active'));
      tabPanes.forEach(p => p.classList.remove('active'));
      
      link.classList.add('active');
      document.getElementById(targetTab).classList.add('active');
    });
  });

  /* ── LOAD TESTS LIST FROM BACKEND ──────────────────────── */
  async function loadTestFiles() {
    try {
      const res = await fetch('/api/tests');
      const data = await res.json();
      
      if (data.success) {
        testFiles = data.tests;
        
        // Save current selection to restore if possible
        const currentSelection = selectTestFile.value;
        
        // Populate select dropdown
        selectTestFile.innerHTML = '<option value="">-- Criar Novo Código --</option>';
        testFiles.forEach(file => {
          const opt = document.createElement('option');
          opt.value = file.name;
          opt.textContent = file.name;
          selectTestFile.appendChild(opt);
        });
        
        if (currentSelection && testFiles.some(f => f.name === currentSelection)) {
          selectTestFile.value = currentSelection;
        }

        // Render Test Cards in Suite
        renderTestSuiteGrid();
      } else {
        showToast('Falha ao carregar lista de arquivos de teste', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Erro de rede ao buscar arquivos de teste', 'error');
    }
  }

  // Load selected file content into editor
  selectTestFile.addEventListener('change', () => {
    const selectedName = selectTestFile.value;
    if (selectedName) {
      const file = testFiles.find(f => f.name === selectedName);
      if (file) {
        codeEditor.value = file.content;
        inputFileName.value = file.name;
        showToast(`Carregado: ${file.name}`);
      }
    } else {
      codeEditor.value = '';
      inputFileName.value = '';
    }
    syncLineNumbers();
  });

  /* ── SAVE/UPDATE FILE ──────────────────────────────────── */
  btnSaveTest.addEventListener('click', async () => {
    let name = inputFileName.value.trim();
    const content = codeEditor.value;

    if (!name) {
      showToast('Por favor, informe o nome do arquivo.', 'error');
      return;
    }

    if (!name.endsWith('.src')) {
      name += '.src';
      inputFileName.value = name;
    }

    try {
      const res = await fetch('/api/save-test', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, content })
      });
      const data = await res.json();

      if (data.success) {
        showToast(`Arquivo salvo com sucesso: ${data.name}`);
        // Reload list and set active selection
        await loadTestFiles();
        selectTestFile.value = data.name;
      } else {
        showToast(`Erro ao salvar: ${data.error}`, 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Erro de rede ao salvar arquivo.', 'error');
    }
  });

  // Clear code helper
  btnClearCode.addEventListener('click', () => {
    codeEditor.value = '';
    syncLineNumbers();
    showToast('Editor limpo.');
  });

  /* ── COMPILE COMPILER (C++) ────────────────────────────── */
  btnCompile.addEventListener('click', async () => {
    btnCompile.disabled = true;
    btnCompile.innerHTML = '<span class="icon animate-spin">⏳</span> Compilando...';
    
    // Update indicator to building state
    const indicator = compilerStatus.querySelector('.status-indicator');
    const label = compilerStatus.querySelector('.status-label');
    indicator.className = 'status-indicator yellow';
    label.textContent = 'Compilando C++...';
    
    try {
      const res = await fetch('/api/compile', { method: 'POST' });
      const data = await res.json();
      
      // Update build logs tab
      buildOutput.classList.remove('placeholder-text');
      buildOutput.textContent = data.output;
      
      // Switch tab to build log
      document.querySelector('.tab-link[data-tab="tab-build"]').click();

      if (data.success) {
        indicator.className = 'status-indicator green';
        label.textContent = 'Compilador pronto';
        showToast('Compilação concluída com sucesso!');
      } else {
        indicator.className = 'status-indicator red';
        label.textContent = 'Falha na compilação';
        showToast('Falha na compilação do compilador. Verifique os logs.', 'error');
      }
    } catch (err) {
      console.error(err);
      indicator.className = 'status-indicator red';
      label.textContent = 'Erro de conexão';
      showToast('Erro ao se comunicar com o servidor de build.', 'error');
    } finally {
      btnCompile.disabled = false;
      btnCompile.innerHTML = '<span class="icon">🔨</span> Recompilar C++';
    }
  });

  /* ── RUN SOURCE CODE ───────────────────────────────────── */
  btnRunCode.addEventListener('click', async () => {
    const code = codeEditor.value;
    if (!code.trim()) {
      showToast('Escreva algum código antes de executar.', 'error');
      return;
    }

    btnRunCode.disabled = true;
    btnRunCode.innerHTML = '<span class="icon animate-spin">⏳</span> Rodando...';

    // Clear Terminal Welcome
    terminalOutput.innerHTML = '';
    
    // Append run command header
    appendTerminalLine(`$ ./compilador.exe temp_run.src`, 'cmd-input');

    try {
      const res = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code })
      });
      const data = await res.json();

      // Parse and display line-by-line on terminal
      const lines = data.output.split('\n');
      lines.forEach(line => {
        let type = 'stdout';
        
        if (line.includes('Resultado: Sucesso!')) {
          type = 'success-tag';
        } else if (line.includes('ERRO LEXICO') || line.includes('ERRO SINTATICO')) {
          type = 'error-tag';
        } else if (line.includes('ERRO SEMANTICO')) {
          type = 'semantic-error-tag';
        } else if (line.includes('ERRO RUNTIME')) {
          type = 'runtime-error-tag';
        }
        
        appendTerminalLine(line, type);
      });

      // Update TAC output
      if (data.tac) {
        tacOutput.classList.remove('placeholder-text');
        tacOutput.textContent = data.tac;
      } else {
        tacOutput.classList.add('placeholder-text');
        tacOutput.textContent = '// Nenhum Código de Três Endereços (TAC) gerado.';
      }

      // Automatically switch to terminal tab
      document.querySelector('.tab-link[data-tab="tab-terminal"]').click();

      if (data.success) {
        showToast('Código executado com sucesso!');
      } else {
        showToast('Execução concluída com falhas de análise ou execução.', 'error');
      }

      // Reload files to capture any test additions or changes
      loadTestFiles();
    } catch (err) {
      console.error(err);
      appendTerminalLine(`Erro de rede ao executar código: ${err.message}`, 'error-tag');
      showToast('Erro de rede na execução do código.', 'error');
    } finally {
      btnRunCode.disabled = false;
      btnRunCode.innerHTML = '<span class="icon">▶</span> Executar Código';
    }
  });

  function appendTerminalLine(text, className = '') {
    const lineEl = document.createElement('div');
    lineEl.className = `terminal-line ${className}`;
    lineEl.textContent = text;
    terminalOutput.appendChild(lineEl);
    terminalOutput.scrollTop = terminalOutput.scrollHeight;
  }

  // Clear Terminal Button
  btnClearTerminal.addEventListener('click', () => {
    terminalOutput.innerHTML = '<div class="terminal-welcome"><p class="muted">// Terminal limpo. Pronto para nova execução.</p></div>';
    showToast('Terminal limpo.');
  });

  // Copy TAC Code
  btnCopyTac.addEventListener('click', () => {
    const text = tacOutput.textContent;
    if (text && !tacOutput.classList.contains('placeholder-text')) {
      navigator.clipboard.writeText(text).then(() => {
        showToast('Código TAC copiado para a área de transferência!');
      }).catch(err => {
        showToast('Falha ao copiar: ' + err, 'error');
      });
    } else {
      showToast('Nenhum código TAC disponível para cópia.', 'error');
    }
  });

  /* ── RENDER TEST SUITE GRID ────────────────────────────── */
  function renderTestSuiteGrid() {
    if (testFiles.length === 0) {
      testsGrid.innerHTML = '<div class="loading-placeholder">Nenhum arquivo de teste encontrado em tests/.</div>';
      return;
    }

    testsGrid.innerHTML = '';
    testFiles.forEach(file => {
      const card = document.createElement('div');
      card.className = 'test-card';
      card.dataset.filename = file.name;

      card.innerHTML = `
        <div class="test-card-header">
          <div class="test-info">
            <span class="test-file-icon">📄</span>
            <span class="test-name">${file.name}</span>
            <span class="badge pending" id="badge-${file.name.replace(/\./g, '-')}">Não executado</span>
          </div>
          <div class="test-actions">
            <button class="test-btn run" title="Executar este teste">▶ Rodar</button>
            <button class="test-btn edit" title="Carregar no editor">✏️ Editar</button>
            <span class="expand-chevron">▼</span>
          </div>
        </div>
        <div class="test-card-details">
          <div class="details-wrapper">
            <div>
              <div class="details-subtitle">Logs do Compilador</div>
              <pre class="details-log output" id="log-${file.name.replace(/\./g, '-')}">Execute o teste para ver os logs do compilador.</pre>
            </div>
            <div>
              <div class="details-subtitle">TAC Gerado</div>
              <pre class="details-log tac" id="tac-${file.name.replace(/\./g, '-')}">Execute o teste para ver o TAC gerado.</pre>
            </div>
          </div>
        </div>
      `;

      // Header click toggles expand details
      card.querySelector('.test-card-header').addEventListener('click', (e) => {
        // Prevent expand if clicking run/edit buttons
        if (e.target.closest('.test-btn')) return;
        card.classList.toggle('expanded');
      });

      // Run button handler
      card.querySelector('.test-btn.run').addEventListener('click', () => {
        runSingleTest(file.name);
      });

      // Edit button handler
      card.querySelector('.test-btn.edit').addEventListener('click', () => {
        codeEditor.value = file.content;
        selectTestFile.value = file.name;
        inputFileName.value = file.name;
        syncLineNumbers();
        document.getElementById('codeEditor').scrollIntoView({ behavior: 'smooth' });
        showToast(`Carregado no editor: ${file.name}`);
      });

      testsGrid.appendChild(card);
    });
  }

  /* ── RUN SINGLE TEST FILE ──────────────────────────────── */
  async function runSingleTest(filename) {
    const badgeId = `badge-${filename.replace(/\./g, '-')}`;
    const logId = `log-${filename.replace(/\./g, '-')}`;
    const tacId = `tac-${filename.replace(/\./g, '-')}`;
    
    const badge = document.getElementById(badgeId);
    const logEl = document.getElementById(logId);
    const tacEl = document.getElementById(tacId);

    badge.className = 'badge pending';
    badge.textContent = 'Rodando...';

    try {
      const file = testFiles.find(f => f.name === filename);
      const res = await fetch('/api/run', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: file.content })
      });
      const data = await res.json();

      // Update badge status and color
      badge.className = `badge ${data.status}`;
      badge.textContent = formatBadgeText(data.status);

      // Update logs
      logEl.textContent = data.output;
      tacEl.textContent = data.tac || 'Nenhum código intermediário (TAC) gerado para este teste.';
      
      // Auto expand details on run
      const card = document.querySelector(`.test-card[data-filename="${filename}"]`);
      if (card) card.classList.add('expanded');

      showToast(`Teste executado: ${filename}`);
      return data.success;
    } catch (err) {
      console.error(err);
      badge.className = 'badge failed';
      badge.textContent = 'Erro Conexão';
      logEl.textContent = `Erro de conexão ao rodar teste: ${err.message}`;
      showToast(`Falha de conexão ao executar ${filename}`, 'error');
      return false;
    }
  }

  /* ── RUN ALL TESTS IN BATCH ────────────────────────────── */
  btnRunAllTests.addEventListener('click', async () => {
    btnRunAllTests.disabled = true;
    btnRunAllTests.innerHTML = '⏳ Executando suíte...';

    showToast('Iniciando execução da suíte de testes...');

    try {
      const res = await fetch('/api/run-all-tests', { method: 'POST' });
      const data = await res.json();

      if (data.success) {
        let successCount = 0;
        let failedCount = 0;

        data.results.forEach(result => {
          const badgeId = `badge-${result.name.replace(/\./g, '-')}`;
          const logId = `log-${result.name.replace(/\./g, '-')}`;
          const tacId = `tac-${result.name.replace(/\./g, '-')}`;
          
          const badge = document.getElementById(badgeId);
          const logEl = document.getElementById(logId);
          const tacEl = document.getElementById(tacId);

          if (badge) {
            badge.className = `badge ${result.status}`;
            badge.textContent = formatBadgeText(result.status);
          }
          if (logEl) logEl.textContent = result.output;
          if (tacEl) tacEl.textContent = result.tac || 'Nenhum código intermediário (TAC) gerado para este teste.';

          if (result.status === 'success') {
            successCount++;
          } else {
            failedCount++;
          }
        });

        // Update Summary Cards
        sumTotal.textContent = data.results.length;
        sumSuccess.textContent = successCount;
        sumFailed.textContent = failedCount;
        testsSummary.style.display = 'grid';

        showToast(`Suíte finalizada: ${successCount} sucesso(s), ${failedCount} falha(s).`);
      } else {
        showToast('Erro ao executar suíte de testes.', 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('Erro ao rodar suíte de testes.', 'error');
    } finally {
      btnRunAllTests.disabled = false;
      btnRunAllTests.innerHTML = '🧪 Rodar Todos os Testes';
    }
  });

  // Helper helper to clean up badge label texts
  function formatBadgeText(status) {
    switch (status) {
      case 'success': return 'Sucesso';
      case 'lexical_error': return 'Erro Léxico';
      case 'syntactic_error': return 'Erro Sintático';
      case 'semantic_error': return 'Erro Semântico';
      case 'runtime_error': return 'Erro Runtime';
      case 'failed': return 'Falha';
      default: return status;
    }
  }
});
