// Abre o app com a chave que vem no link (#k=CHAVE). Sem a chave, o conteúdo fica ilegível.
(async () => {
  const guardar = (k) => { try { localStorage.setItem('minha-imr:chave', k) } catch {} }
  const ler = () => { try { return localStorage.getItem('minha-imr:chave') } catch { return null } }
  const raiz = document.getElementById('root')
  const b64 = (u) => Uint8Array.from(atob(u), (c) => c.charCodeAt(0))
  let pacote
  async function abrir(chave) {
    pacote ??= await fetch('./app.bin').then((r) => { if (!r.ok) throw new Error('rede'); return r.arrayBuffer() })
    const sal = pacote.slice(0, 16), iv = pacote.slice(16, 28)
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(chave), 'PBKDF2', false, ['deriveKey'])
    const k = await crypto.subtle.deriveKey({ name: 'PBKDF2', hash: 'SHA-256', salt: sal, iterations: 300000 }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt'])
    const d = JSON.parse(new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv }, k, pacote.slice(28))))
    const fotos = {}
    for (const [n, v] of Object.entries(d.fotos)) fotos[n] = URL.createObjectURL(new Blob([b64(v)], { type: 'image/webp' }))
    window.__IMR = { chave, fotos }
    guardar(chave)
    raiz.textContent = ''
    await import(URL.createObjectURL(new Blob([d.js], { type: 'text/javascript' })))
  }
  function pedir(msg) {
    raiz.innerHTML = '<main class="entrar"><form class="card" style="max-width:420px;width:100%;padding:28px"><h1 style="margin-top:0">Minha IMR</h1><p id="porta-msg"></p><label class="campo">Código de acesso<input type="text" autocomplete="off" autocapitalize="none" spellcheck="false" required></label><button class="btn ouro" style="width:100%">Abrir</button></form></main>'
    raiz.querySelector('#porta-msg').textContent = msg
    raiz.querySelector('form').onsubmit = (e) => { e.preventDefault(); tentar(raiz.querySelector('input').value.trim().replace(/^.*#k=/, '').split('/')[0]) }
  }
  async function tentar(k) {
    raiz.innerHTML = '<p style="text-align:center;padding:40vh 20px 0">Abrindo o Minha IMR…</p>'
    try { await abrir(k) } catch (e) {
      pedir(e?.message === 'rede' || e instanceof TypeError ? 'Não deu para carregar. Confira a internet e tente de novo.' : 'Esse código não abriu. Use o link completo que você recebeu.')
    }
  }
  const m = location.hash.match(/^#k=([\w-]+)(\/.*)?$/)
  if (m) history.replaceState(null, '', '#' + (m[2] || '/'))
  const k = m?.[1] || ler()
  k ? tentar(k) : pedir('Esta é uma demonstração reservada. Abra pelo link completo que você recebeu ou digite o código.')
})()
