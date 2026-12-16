# BEEF UFF+ — suplementação de bovinos de corte a pasto

App web para celular (PWA) que reproduz a planilha `app_suplementacao_bov_corte.xlsx`
(Prof. D. Sc. Wagner Pessanha Tamy, UFF). Interface em português do Brasil.

## Arquivos
- `calc.js` — motor de cálculo puro (seção 7 do prompt), sem interface.
- `calc.test.js` — testes de aceitação (seção 9): `node --test calc.test.js` (43 testes).
- `app.html` — interface (telas, ícones SVG, gráficos). Fonte para gerar o `index.html`.
- `build.sh` — gera `index.html` (arquivo único com o motor embutido): `sh build.sh`.
- `index.html`, `manifest.webmanifest`, `sw.js`, `icon.svg` — versão PWA para hospedar.

## Usar no celular sem internet (PWA)
1. Hospede a pasta (index.html, manifest.webmanifest, sw.js, icon.svg) em qualquer
   endereço HTTPS: GitHub Pages, Netlify, Cloudflare Pages etc.
2. Abra no celular e escolha "Adicionar à tela inicial". Depois da primeira abertura o
   app funciona offline; os dados ficam no aparelho (localStorage).

Também está publicado como artifact no Claude: lá os dados são sincronizados na
conta do usuário (privados), mas o modo offline depende da hospedagem própria.

## Gerar APK/AAB ou iOS
O caminho mais curto a partir deste PWA é empacotar com Capacitor:
```
npm create @capacitor/app suplebov   # ou: npm i @capacitor/core @capacitor/cli
# copie index.html, manifest.webmanifest, icon.svg para a pasta www/
npx cap add android && npx cap open android   # gera APK/AAB no Android Studio
npx cap add ios && npx cap open ios           # build no Xcode (precisa de Mac)
```
Alternativa: PWABuilder (pwabuilder.com) gera o pacote Android a partir da URL hospedada.

## Observações
- Arroba = 30 kg de peso vivo, como na planilha.
- Os dias das fases são editáveis (padrão 153/152/122/153). Se a soma não bater com o
  período entre as datas, o app avisa e oferece "Ajustar a última fase".
- "GMD/Período" da planilha aparece como "Ganho na fase (kg)".
- Pesagens: GMD real entre pesagens, GMD acumulado, média do lote, animais abaixo da
  média e comparação com o GMD planejado da fase (verde / amarelo até 10 % abaixo / vermelho).
- Relatório: exporta um HTML pronto para imprimir ou salvar como PDF.
