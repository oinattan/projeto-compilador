const http = require('http');
const fs = require('fs');
const path = require('path');
const { exec } = require('child_process');

const PORT = 8080;
const PUBLIC_DIR = path.join(__dirname, 'gui');
const TESTS_DIR = path.join(__dirname, 'tests');

// Helper to execute commands in the current workspace directory
function runCmd(command) {
  return new Promise((resolve) => {
    // chcp 65001 forces UTF-8 encoding in cmd.exe output
    exec(`chcp 65001 > nul && ${command}`, { cwd: __dirname }, (error, stdout, stderr) => {
      resolve({
        code: error ? error.code : 0,
        stdout: stdout || '',
        stderr: stderr || ''
      });
    });
  });
}

// Parse request body as JSON
function readJsonBody(req) {
  return new Promise((resolve) => {
    let body = '';
    req.on('data', chunk => {
      body += chunk.toString();
    });
    req.on('end', () => {
      try {
        resolve(JSON.parse(body || '{}'));
      } catch {
        resolve({});
      }
    });
  });
}

// MIME types lookup
const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.png': 'image/png',
  '.jpg': 'image/jpeg'
};

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, `http://${req.headers.host}`);
  const pathname = url.pathname;

  // Set default headers
  res.setHeader('X-Content-Type-Options', 'nosniff');

  // API Router
  if (pathname.startsWith('/api/')) {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');

    try {
      // 1. GET /api/tests - List and load all test files
      if (req.method === 'GET' && pathname === '/api/tests') {
        if (!fs.existsSync(TESTS_DIR)) {
          fs.mkdirSync(TESTS_DIR);
        }
        const files = fs.readdirSync(TESTS_DIR).filter(f => f.endsWith('.src'));
        const tests = files.map(file => {
          const filePath = path.join(TESTS_DIR, file);
          return {
            name: file,
            content: fs.readFileSync(filePath, 'utf8')
          };
        });
        res.writeHead(200);
        return res.end(JSON.stringify({ success: true, tests }));
      }

      // 2. POST /api/save-test - Save/Update a test file
      if (req.method === 'POST' && pathname === '/api/save-test') {
        const body = await readJsonBody(req);
        if (!body.name || !body.content) {
          res.writeHead(400);
          return res.end(JSON.stringify({ success: false, error: 'Nome e conteúdo são obrigatórios.' }));
        }

        // Sanitize filename
        const sanitizedName = body.name.replace(/[^a-zA-Z0-9_\-\.]/g, '');
        if (!sanitizedName.endsWith('.src')) {
          res.writeHead(400);
          return res.end(JSON.stringify({ success: false, error: 'O nome do arquivo deve terminar com .src.' }));
        }

        if (!fs.existsSync(TESTS_DIR)) {
          fs.mkdirSync(TESTS_DIR);
        }

        const filePath = path.join(TESTS_DIR, sanitizedName);
        fs.writeFileSync(filePath, body.content, 'utf8');

        res.writeHead(200);
        return res.end(JSON.stringify({ success: true, name: sanitizedName }));
      }

      // 3. POST /api/compile - Run compila.bat
      if (req.method === 'POST' && pathname === '/api/compile') {
        const result = await runCmd('.\\compila.bat');
        const output = result.stdout + '\n' + result.stderr;
        const compiled = output.includes('[OK] Compilado com sucesso.');

        res.writeHead(200);
        return res.end(JSON.stringify({
          success: compiled,
          output: output.trim()
        }));
      }

      // 4. POST /api/run - Execute custom code inputs
      if (req.method === 'POST' && pathname === '/api/run') {
        const body = await readJsonBody(req);
        const code = body.code || '';

        const tempFile = path.join(__dirname, 'temp_run.src');
        const tacFile = path.join(__dirname, 'out.tac');

        // Delete previous TAC file if exists
        if (fs.existsSync(tacFile)) {
          try { fs.unlinkSync(tacFile); } catch {}
        }

        // Write temp code file
        fs.writeFileSync(tempFile, code, 'utf8');

        // Run compilador.exe on the temp file
        const result = await runCmd(`.\\compilador.exe temp_run.src`);
        const output = result.stdout + '\n' + result.stderr;

        // Try reading out.tac
        let tac = '';
        if (fs.existsSync(tacFile)) {
          try {
            tac = fs.readFileSync(tacFile, 'utf8');
          } catch {}
        }

        // Delete temp run file
        if (fs.existsSync(tempFile)) {
          try { fs.unlinkSync(tempFile); } catch {}
        }

        // Determine status type
        let status = 'success';
        if (output.includes('ERRO LEXICO')) {
          status = 'lexical_error';
        } else if (output.includes('ERRO SINTATICO')) {
          status = 'syntactic_error';
        } else if (output.includes('ERRO SEMANTICO')) {
          status = 'semantic_error';
        } else if (output.includes('ERRO RUNTIME')) {
          status = 'runtime_error';
        } else if (!output.includes('Resultado: Sucesso!')) {
          status = 'failed';
        }

        res.writeHead(200);
        return res.end(JSON.stringify({
          success: status === 'success',
          status,
          output: output.trim(),
          tac: tac.trim()
        }));
      }

      // 5. POST /api/run-all-tests - Batch execution of all test files
      if (req.method === 'POST' && pathname === '/api/run-all-tests') {
        if (!fs.existsSync(TESTS_DIR)) {
          res.writeHead(200);
          return res.end(JSON.stringify({ success: true, results: [] }));
        }

        const files = fs.readdirSync(TESTS_DIR).filter(f => f.endsWith('.src'));
        const results = [];

        for (const file of files) {
          const filePath = path.join(TESTS_DIR, file);
          const tacFile = path.join(__dirname, 'out.tac');

          // Delete previous TAC to avoid stale reads
          if (fs.existsSync(tacFile)) {
            try { fs.unlinkSync(tacFile); } catch {}
          }

          const result = await runCmd(`.\\compilador.exe tests\\${file}`);
          const output = result.stdout + '\n' + result.stderr;

          let tac = '';
          if (fs.existsSync(tacFile)) {
            try { tac = fs.readFileSync(tacFile, 'utf8'); } catch {}
          }

          let status = 'success';
          if (output.includes('ERRO LEXICO')) {
            status = 'lexical_error';
          } else if (output.includes('ERRO SINTATICO')) {
            status = 'syntactic_error';
          } else if (output.includes('ERRO SEMANTICO')) {
            status = 'semantic_error';
          } else if (output.includes('ERRO RUNTIME')) {
            status = 'runtime_error';
          } else if (!output.includes('Resultado: Sucesso!')) {
            status = 'failed';
          }

          results.push({
            name: file,
            status,
            output: output.trim(),
            tac: tac.trim()
          });
        }

        res.writeHead(200);
        return res.end(JSON.stringify({ success: true, results }));
      }

      // Endpoint not found
      res.writeHead(404);
      return res.end(JSON.stringify({ success: false, error: 'Endpoint da API não encontrado.' }));

    } catch (error) {
      console.error(error);
      res.writeHead(500);
      return res.end(JSON.stringify({ success: false, error: error.message }));
    }
  }

  // Static files handler
  let rawFilePath = pathname === '/' ? '/index.html' : pathname;
  let filePath = path.join(PUBLIC_DIR, rawFilePath);

  // Directory traversal protection
  const relative = path.relative(PUBLIC_DIR, filePath);
  const isSafe = relative && !relative.startsWith('..') && !path.isAbsolute(relative);

  if (!isSafe && pathname !== '/') {
    res.writeHead(403, { 'Content-Type': 'text/plain; charset=utf-8' });
    return res.end('Acesso proibido.');
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      // Fallback to index.html for spa behavior or 404
      filePath = path.join(PUBLIC_DIR, 'index.html');
      fs.stat(filePath, (errIndex, statsIndex) => {
        if (errIndex || !statsIndex.isFile()) {
          res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
          return res.end('Arquivo não encontrado.');
        }
        serveFile(filePath, res);
      });
    } else {
      serveFile(filePath, res);
    }
  });
});

function serveFile(filePath, res) {
  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] || 'application/octet-stream';

  fs.readFile(filePath, (err, content) => {
    if (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      return res.end('Erro interno do servidor.');
    }
    res.writeHead(200, { 'Content-Type': contentType });
    res.end(content);
  });
}

server.listen(PORT, () => {
  console.log(`\n======================================================`);
  console.log(`🚀 Servidor local do compilador rodando na porta ${PORT}`);
  console.log(`👉 Acesse no seu navegador: http://localhost:${PORT}`);
  console.log(`======================================================\n`);
});
