import { defineConfig, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';

/** Põe o JS e o CSS dentro do index.html: um arquivo só, que abre até sem servidor. */
function arquivoUnico(): Plugin {
  return {
    name: 'arquivo-unico',
    enforce: 'post',
    generateBundle(_, bundle) {
      const html = Object.values(bundle).find((f) => f.fileName.endsWith('.html'));
      if (html?.type !== 'asset') return;
      let texto = String(html.source);
      for (const [nome, f] of Object.entries(bundle)) {
        if (f.type === 'chunk') {
          texto = texto.replace(/<script type="module"[^>]*><\/script>\s*/, '');
          const js = f.code.replace(/<\/script/g, '<\\/script');
          texto = texto.replace('</body>', () => `<script type="module">\n${js}</script>\n</body>`);
        } else if (nome.endsWith('.css')) {
          texto = texto.replace(/<link rel="stylesheet"[^>]*>/, () => `<style>\n${f.source}</style>`);
        } else continue;
        delete bundle[nome];
      }
      html.source = texto;
    },
  };
}

/** Aparece em Ajustes, para saber se o pendrive já está com o jogo novo. */
const versao = new Date().toLocaleString('pt-BR', {
  timeZone: 'America/Sao_Paulo',
  dateStyle: 'short',
  timeStyle: 'short',
});

/** `vite build` faz o app; os modos `cartela` e `controle` fazem as páginas leves dos celulares. */
const LEVES: Record<string, string> = { cartela: 'cartela.html', controle: 'controle.html' };
export default defineConfig(({ mode }) => ({
  define: { __VERSAO__: JSON.stringify(versao), __SEM_SOM__: JSON.stringify(mode === 'controle') },
  plugins: [react(), arquivoUnico()],
  build: {
    emptyOutDir: !LEVES[mode],
    rollupOptions: { input: LEVES[mode] ?? 'index.html' },
  },
}));
