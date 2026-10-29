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

Estoque, receitas, entradas e pedidos são persistidos pela API. A criação do pedido recalcula os preços e consome ingredientes na mesma transação; erros revertem a operação. Rascunhos de pedidos e preferências de perfil continuam locais. A tela de entrada ainda é demonstrativa, sem autenticação de usuários.

## PostgreSQL

Copie `.env.example` para `.env` e configure `DATABASE_URL` com a conexão de um banco PostgreSQL criado previamente. Em um banco vazio, basta iniciar a API. Se já executou o antigo script `Banco`, execute primeiro `sql/002_integracao.sql` com seu cliente PostgreSQL. `create_all` cria tabelas ausentes; não migra colunas existentes.

`sql/schema.sql` e `sql/seed.sql` preservam os scripts originais. Para usá-los em um banco vazio: execute `schema.sql`, `002_integracao.sql` e então `seed.sql`, antes de iniciar a API. O seed contém receitas sem preço de venda definido e não registra estoque disponível; ajuste os preços e registre entradas nas telas. Execute o seed somente uma vez, em banco vazio.

O proxy do Vite encaminha `/api` para `http://127.0.0.1:8000`. Para outro ambiente, configure `VITE_API_URL` no frontend e `CORS_ORIGINS` no backend. Documentação interativa em `http://127.0.0.1:8000/docs`; conexão verificável em `/api/health`.

Testes: `.\.venv\Scripts\python.exe -m unittest discover -s tests -v`.
