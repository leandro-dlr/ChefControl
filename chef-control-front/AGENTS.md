# Movimento e microinterações

Não use emojis em textos, botões, estados ou placeholders da interface, nem
imagens com aparência de emoji. O usuário considera esse visual pouco
profissional. Use os ícones de traço do Lucide quando houver função clara.

O acesso é local, sem login, cadastro ou senhas. O primeiro uso configura o perfil;
`src/utils/profile.js` centraliza sua persistência. A identidade do administrador
deve vir desse perfil, sem nomes fixos ou cópias independentes de estado.
Use fontes e recursos locais, sem dependências de rede externa durante o uso.

Insumos têm unidade explícita e conteúdo/preço da embalagem. Receitas usam a
porção efetivamente consumida. Reutilize `src/utils/units.js` e o cálculo exato em
`src/utils/recipeCost.js`; não deduza medidas pelo nome nem arredonde o custo por
grama antes de calcular o total. Valide alterações com `npm.cmd run test:unit` e
com os testes da API, além das verificações abaixo.

A porcentagem de precificação é ganho sobre o custo dos ingredientes, não margem
sobre a venda. `src/utils/pricing.js` centraliza a validação e a sugestão, usando
o arredondamento exato de `recipeCost.js`. A preferência `markupPercent` pertence
ao perfil local. Alterá-la atualiza sugestões, sem sobrescrever preços de venda
salvos; o campo de venda fica no final da receita e permanece editável.

Referência obrigatória: [emilkowalski/skills](https://github.com/emilkowalski/skills).
Consulte as skills `animate` e `emil-design-eng` antes de implementar movimento;
para notificações, consulte `ask-sonner`. As diretrizes do usuário têm precedência.

- Reutilize `src/utils/motion.js`, os tokens de `src/index.css` e os componentes
  em `src/components/ui/Motion.jsx`; evite criar curvas e durações paralelas.
- Use CSS para pressionamento, hover e indicadores; Motion para presença e
  reorganização de listas; Base UI para dropdowns e tooltips; Sonner para avisos.
- Controles: 150–250 ms. Modais e transições de telas: 250–350 ms. Use a curva
  `--ease-out`, sem elasticidade exagerada nem loops decorativos.
- Anime somente `transform`, `opacity` e `clip-path`. Nunca use `transition: all`.
- Entradas e saídas devem funcionar mesmo quando a interação é interrompida.
  Conteúdo em saída deve ficar `inert`; o novo conteúdo responde imediatamente.
- Use chaves estáveis nas listas. Não use índices em itens que podem ser removidos
  ou reordenados; preserve valores e foco dos controles restantes.
- Respeite `prefers-reduced-motion`: remova deslocamentos e escalas animadas,
  mantendo fades curtos. A navegação por teclado deve responder imediatamente.
- Limite hover de movimento a `(hover: hover) and (pointer: fine)`. Botões devem
  oferecer `scale(0.97)` ao pressionar, com exceção de movimento reduzido.
- Não anime digitação, números em leitura, atalhos ou textos sem propósito.
- Preserve a semântica, o foco e as interações nativas dos formulários.

Valide mudanças com `npm.cmd run lint`, `npm.cmd run build` e
`npm.cmd run test:e2e`. Os testes usam respostas de API simuladas e Chrome
em modo headless, com projetos desktop e mobile; não alteram o banco real.
