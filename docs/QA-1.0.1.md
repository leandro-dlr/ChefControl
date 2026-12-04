# QA — ChefControl 1.0.1

04/12/2026 · branch `fix/qa-chefcontrol`

## Veredito

Os 3 defeitos de severidade alta da 1.0.0 foram corrigidos; 12 dos 14 no total. Antes da entrega, confirmar com o cliente a regra de custo (item 5) e avisar sobre o instalador sem assinatura (item 14).

## Defeitos da 1.0.0

| # | Sev. | Defeito | Situação na 1.0.1 |
| --- | --- | --- | --- |
| 1 | Alta | "10,50" gravava R$ 1.050,00 em Windows en-US | Corrigido |
| 2 | Alta | Não havia como excluir pedido, receita, insumo ou entrada | Corrigido: exclusão com confirmação e estorno da última entrada de cada insumo |
| 3 | Alta | Data de retirada no passado era aceita | Corrigido, na tela e na API |
| 4 | Média | Prejuízo aparecia em verde e como destaque | Corrigido; salvar com prejuízo pede segundo clique |
| 5 | Média | Nova entrada troca o custo de todo o estoque | **Aberto**: regra mantida até o cliente decidir |
| 6 | Média | Telefone e CNPJ aceitavam qualquer texto | Corrigido |
| 7 | Média | Sair do pedido apagava o preenchido | Corrigido: rascunho automático |
| 8 | Baixa | Validações em inglês | Corrigido |
| 9 | Baixa | Textos de site no app desktop | Corrigido |
| 10 | Baixa | Plurais errados | Corrigido |
| 11 | Baixa | "Pagamento" aparecia preenchido em pedido vazio | Corrigido |
| 12 | Baixa | Aviso cobria botões | Corrigido: canto inferior direito |
| 13 | Baixa | Chaves de alertas sem função | Desativadas, marcadas como "Em breve" |
| 14 | Baixa | Instalador sem assinatura digital | **Aberto**: exige certificado |

### Sobre o item 5

Comprando 1 kg por R$ 10 e depois 1 kg por R$ 20, o app avalia os 2 kg em R$ 40, embora o gasto tenha sido R$ 30. Pergunta ao cliente: o custo das receitas deve usar o preço da última compra ou a média do estoque?

## Digitação de valores

Campo de preço, em Chrome automatizado.

| Digitado | 1.0.0 pt-BR | 1.0.0 en-US | 1.0.1, ambos |
| --- | --- | --- | --- |
| 10,50 | R$ 10,50 | R$ 1.050,00 | R$ 10,50 |
| 10.50 | R$ 10,50 | R$ 10,50 | R$ 10,50 |
| 1.050,00 | R$ 1,05 | R$ 1,05 | R$ 1.050,00 |
| 1.000 | R$ 1,00 | R$ 1,00 | Recusado como ambíguo |

## Testes

- API: 18 de 18.
- Unitários: 21 de 21.
- Interface (Playwright, API simulada): 55 aprovados, 1 ignorado.
- Lint, build e geração do instalador sem erros.
- App instalado (Windows 11 en-US): entrada com vírgula, prejuízo, data passada, telefone, CNPJ, rascunho ao trocar de tela, exclusões, estorno, alertas e posição dos avisos.

## Não testado

- Windows com sistema em pt-BR.
- Atualização a partir de dados da 1.0.0.
- Desinstalação da 1.0.1.
- Mensagem de estoque insuficiente no app instalado.

## Pendências

- Editar pedido continua indisponível; é preciso excluir e recriar.
- Na entrada de um insumo novo em gramas, o resumo mostra "Estoque cadastrado: 0 un".
- A pasta `node_modules` da raiz está versionada (4.360 arquivos) e o clone falha no Windows sem `core.longpaths`.
- Um perfil antigo com CNPJ inválido precisa ser corrigido na próxima vez que for salvo.
