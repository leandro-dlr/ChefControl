# ChefControl API

Requer Python 3.10 ou superior. Na raiz do projeto:

```powershell
cd chef-control-back
python -m venv .venv
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn main:app --reload
```

Em outro terminal:

```powershell
cd chef-control-front
npm install
npm run dev
```

A API cria as tabelas e o arquivo `chef-control-back/chefcontrol.db` automaticamente (SQLite). O banco começa vazio: registre os insumos em Estoque, cadastre receitas com esses ingredientes em Produtos e crie pedidos. Os antigos dados de demonstração/localStorage não são importados automaticamente; permanecem no navegador.

Estoque, receitas, entradas e pedidos são persistidos pela API. A criação do pedido recalcula os preços e consome ingredientes na mesma transação; erros revertem a operação. Rascunhos de pedidos e o perfil do administrador ficam no navegador. O primeiro uso solicita os dados pessoais e da confeitaria; as próximas aberturas entram diretamente no painel, sem login, cadastro ou senhas. Frontend e API continuam sendo executados localmente, com fontes incluídas no build para uso sem internet.

## Medidas e embalagens

O catálogo expõe `unidade` (`g`, `kg`, `ml`, `l`, `un`), `quantidadeEmbalagem` e
`precoEmbalagem` de cada insumo, usando as colunas já existentes no banco.
Não é necessária migração de esquema para essa funcionalidade.

Em `POST /api/entradas`, `quantidade` é sempre a quantidade física total na unidade
do estoque. Os campos `quantidadeEmbalagem` e `precoEmbalagem` descrevem uma embalagem;
o custo por unidade é calculado pela API. O formato anterior, com `custo` por unidade,
continua aceito quando os dados da embalagem não são enviados.

Ingredientes de `POST/PUT /api/produtos` podem informar `unidade`; a API converte
g/kg ou ml/l para a unidade do insumo. A ausência desse campo mantém o comportamento
anterior: a quantidade já está na unidade do estoque. Massa, volume e contagem não
podem ser misturados. A baixa em pedidos usa somente a porção da receita, multiplicada
pelo número de produtos vendidos.

Ao corrigir um insumo antigo de `un` para uma medida física, é obrigatório enviar
`conversaoEstoque: "medida"` (manter os números) ou `"embalagens"` (multiplicar pelo
conteúdo da embalagem). Estoque, alerta e receitas são ajustados juntos, dentro da
transação; qualquer erro desfaz a operação. Mudanças entre g/kg ou ml/l convertem
automaticamente as quantidades físicas correspondentes. Entradas históricas não são
reinterpretadas.

O custo proporcional usa frações exatas a partir do preço e conteúdo da embalagem;
o total é arredondado uma única vez para centavos, com metade para cima. Os testes
incluem 30 g de um pacote de 100 g por R$ 10,00, conversões de medidas e consumo de
60 g em um pedido com dois bolos.

## PostgreSQL

Copie `.env.example` para `.env` e configure `DATABASE_URL` com a conexão de um banco PostgreSQL criado previamente. Em um banco vazio, basta iniciar a API. Se já executou o antigo script `Banco`, execute primeiro `sql/002_integracao.sql` com seu cliente PostgreSQL. `create_all` cria tabelas ausentes; não migra colunas existentes.

`sql/schema.sql` e `sql/seed.sql` preservam os scripts originais. Para usá-los em um banco vazio: execute `schema.sql`, `002_integracao.sql` e então `seed.sql`, antes de iniciar a API. O seed contém receitas sem preço de venda definido e não registra estoque disponível; ajuste os preços e registre entradas nas telas. Execute o seed somente uma vez, em banco vazio.

O proxy do Vite encaminha `/api` para `http://127.0.0.1:8000`. Para outro ambiente, configure `VITE_API_URL` no frontend e `CORS_ORIGINS` no backend. Documentação interativa em `http://127.0.0.1:8000/docs`; conexão verificável em `/api/health`.

Testes: `.\.venv\Scripts\python.exe -m unittest discover -s tests -v`.
