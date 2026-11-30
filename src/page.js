const escape = (s) => String(s).replace(/[&<>"']/g,
  (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);

export function homePage(message = '') {
  return `<!doctype html>
<html lang="pt-BR"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Agenda Online - Demonstração</title>
<style>
body{font-family:system-ui,sans-serif;max-width:26rem;margin:2rem auto;padding:0 1rem}
label{display:block;margin-top:1rem}
input,button{width:100%;padding:.6rem;margin-top:.3rem;box-sizing:border-box;font:inherit}
button{margin-top:1.5rem}
.aviso{background:#fff3cd;color:#000;padding:.6rem}
</style></head><body>
<h1>Agenda Online</h1>
<p class="aviso">Ambiente acadêmico de demonstração. Não informe dados reais.</p>
${message ? `<p role="status">${escape(message)}</p>` : ''}
<form method="post" action="/appointments">
<label>Nome<input name="name" required minlength="2" maxlength="80"></label>
<label>Serviço<input name="service" required minlength="2" maxlength="80"></label>
<label>Data<input type="date" name="date" required></label>
<button>Solicitar agendamento</button>
</form></body></html>`;
}
