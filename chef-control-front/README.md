# ChefControl — frontend local

## Primeiro uso e perfil

O ChefControl abre sem login ou cadastro. No primeiro uso, a configuração inicial
pede nome, nome de exibição, e-mail de contato, cargo e dados da confeitaria.
Apenas o nome completo é obrigatório. Depois de salvar, as próximas aberturas
entram diretamente no painel.

O perfil fica em `localStorage`, na chave `chefcontrol-profile`. Perfis já salvos
no formato anterior são reaproveitados. A página Perfil permite alterar os dados,
a foto e as preferências; salvar atualiza imediatamente o nome e a identidade na
navegação e a saudação do painel.

As fontes são incluídas no build, sem depender do Google Fonts. O uso local mantém
o frontend e a API iniciados no computador: o perfil e os rascunhos ficam no
navegador, enquanto estoque, receitas e pedidos continuam no SQLite da API.
Não há servidor de autenticação nem conta online.

## Medidas dos ingredientes e custo da receita

Em **Estoque → Registrar Entrada**, informe o conteúdo e a unidade de cada
embalagem, o preço por embalagem e quantas embalagens foram recebidas. Por
exemplo: 1 pacote de 100 g a R$ 10,00 acrescenta 100 g ao estoque.

Na receita, informe a porção usada, como **30 g de farinha**. O custo dessa porção
é `30 ÷ 100 × R$ 10,00 = R$ 3,00`. O formulário mostra o custo de cada ingrediente;
dois bolos dessa receita consomem 60 g, deixando 40 g daquele pacote.

Há conversão entre g/kg e ml/l. Ingredientes contados, como ovos e embalagens,
usam `un`. Não se convertem massa e volume entre si. As quantidades são mantidas
com até seis casas decimais; o total da receita é arredondado uma vez para centavos.

Insumos antigos que estavam em `un` exigem informar se os números já representavam
a medida escolhida ou embalagens inteiras. A conversão preserva, na mesma operação,
o estoque, o alerta mínimo e as quantidades das receitas existentes.

Verifique os cálculos com `npm.cmd run test:unit`. Os testes da API, executados
em banco temporário, também verificam o custo proporcional e a baixa de estoque.

## Preço de venda sugerido

Em **Perfil > Precificação**, configure o **ganho sobre o custo (%)** e salve.
O valor inicial é 50% e a preferência fica salva neste navegador, junto ao perfil.
A sugestão usa `custo dos ingredientes × (1 + ganho / 100)`: R$ 10,00 de custo
com 50% de ganho sugerem R$ 15,00. Essa porcentagem é um acréscimo sobre o custo;
a margem exibida continua sendo o lucro dividido pelo preço de venda.

O formulário calcula a sugestão depois dos ingredientes, junto de custo, lucro
e margem. O campo de preço de venda fica no final; **Usar preço sugerido** preenche
esse campo, que continua editável. Os cartões e a ficha técnica também mostram a
sugestão. Mudar a porcentagem recalcula as sugestões sem alterar preços de venda
já cadastrados. Sugestões são arredondadas para centavos com metade para cima.

## Movimento no ChefControl

O movimento segue [emilkowalski/skills](https://github.com/emilkowalski/skills),
em especial `animate`, `emil-design-eng` e `ask-sonner`. As regras de continuidade
estão em [AGENTS.md](./AGENTS.md).

- `MotionProvider`: configura redução de movimento, modalidade de entrada e
  carregamento separado dos recursos de animação.
- `AnimatedContent`: troca de telas e abas com entrada e saída simultâneas;
  conteúdo em saída fica inacessível ao foco e aos cliques.
- `MotionItem` e `Reveal`: inclusão, remoção e reorganização de itens, com
  identidades estáveis e saída preservada até o fim da animação.
- `SelectionGroup`: indicador animado por `clip-path`, recalculado quando o
  tamanho dos controles muda, incluindo navegação responsiva.
- `FormDialog`: mantém o diálogo nativo e sua gestão de foco; anima o painel e
  o backdrop ao abrir e fechar.
- `Select` e `Tooltip`: primitivas acessíveis do Base UI com origem no acionador.
- `Toast`: um único Sonner na raiz, com empilhamento e fechamento independentes.

Os tempos ficam em `src/index.css` e `src/utils/motion.js`: 160 ms no
pressionamento, 200 ms nos estados, 250 ms nas telas e 300 ms nos modais.
Movimento reduzido usa fades de 150 ms; teclado responde sem atraso.

Para verificar em Chrome instalado localmente:

```powershell
npm.cmd run lint
npm.cmd run build
npm.cmd run test:e2e
```

Os testes usam API simulada, com desktop e viewport móvel. A sensação de toque
deve também ser conferida em um dispositivo físico.

This template provides a minimal setup to get React working in Vite with HMR and some Oxlint rules.

Currently, two official plugins are available:

- [@vitejs/plugin-react](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react) uses [Oxc](https://oxc.rs)
- [@vitejs/plugin-react-swc](https://github.com/vitejs/vite-plugin-react/blob/main/packages/plugin-react-swc) uses [SWC](https://swc.rs/)

## React Compiler

The React Compiler is not enabled on this template because of its impact on dev & build performances. To add it, see [this documentation](https://react.dev/learn/react-compiler/installation).

## Expanding the Oxlint configuration

If you are developing a production application, we recommend using TypeScript with type-aware lint rules enabled. Check out the [TS template](https://github.com/vitejs/vite/tree/main/packages/create-vite/template-react-ts) for information on how to integrate TypeScript and Oxlint's TypeScript related rules in your project.
