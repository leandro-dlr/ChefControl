# ChefControl local para Windows

O aplicativo abre em janela própria e inicia a API automaticamente. Tudo fica no
computador: SQLite, perfil e rascunhos. Não usa login, nuvem, Node ou Python
instalados separadamente. O instalador inclui o WebView2 Runtime completo e só
o instala se necessário, inclusive sem conexão. Destino: Windows 10 1809 ou
superior e Windows 11, x64, com .NET Framework 4.7.2 ou superior.

## Instalar e abrir

Execute `dist/ChefControl-Setup-1.0.0-Windows-x64.exe` e siga o assistente em
português. Depois, abra **ChefControl** pelo menu Iniciar ou pelo atalho da área
de trabalho. O programa é instalado para o usuário atual, sem pedir administrador.
O aplicativo abre em tela cheia, com uma barra personalizada do ChefControl.
Os botões permitem minimizar, restaurar/maximizar e fechar. Ao restaurar,
arraste a barra para mover a janela; um clique duplo também alterna o tamanho.
Fechar pelo botão ou por `Alt+F4` também encerra a API. Não é necessário iniciar terminais.

O executável ainda não tem certificado de assinatura de código. O Windows pode
identificá-lo como um aplicativo de editor desconhecido.

## Dados e cópia de segurança

- Programa: `%LOCALAPPDATA%\Programs\ChefControl`.
- Banco de pedidos, receitas, entradas e estoque: `%LOCALAPPDATA%\ChefControl\chefcontrol.db`.
- Perfil e rascunhos: `%LOCALAPPDATA%\ChefControl\webview`.
- Diagnóstico: `%LOCALAPPDATA%\ChefControl\chefcontrol.log`.

Feche o aplicativo antes de copiar **toda a pasta de dados** para uma cópia de
segurança. Atualizações e desinstalações preservam essa pasta. Reinstalar volta
a usar os mesmos dados. Não apague a pasta de dados ao desinstalar se quiser
reaproveitá-los. A versão desktop usa sempre `http://127.0.0.1:18764`, pois mudar
a origem mudaria o armazenamento do perfil. O servidor aceita conexões apenas
do próprio computador. A porta precisa estar livre.

Uma instalação nova começa vazia. O instalador **não inclui o banco real do
projeto** nem transfere o perfil do Chrome/Edge. Para transferir o banco atual,
encerre a API de desenvolvimento e o aplicativo, faça uma cópia de segurança
dos dois bancos e copie `chef-control-back/chefcontrol.db` para a pasta de dados
acima. Faça isso antes do primeiro uso, ou substitua o banco de destino apenas
quando tiver certeza de que ele não contém registros que deseja manter.
Configure o perfil novamente na janela do aplicativo.

## Gerar o instalador novamente

Na raiz do projeto, em um Windows x64 com Python 3.13, Node compatível com o Vite
do projeto e Chrome instalado (usado para renderizar o ícone vetorial):

```powershell
powershell -ExecutionPolicy Bypass -File scripts/build-windows.ps1
```

A preparação baixa as dependências Python e JavaScript, o compilador Inno Setup
oficial em modo portátil dentro de `.build-tools` e o instalador completo do
WebView2 da Microsoft. Os executáveis baixados têm suas assinaturas verificadas.
Essa etapa de geração exige internet; o programa gerado funciona localmente.
As dependências de empacotamento ficam em `desktop/requirements.txt`.

Quando as dependências e ferramentas já estiverem preparadas:

```powershell
powershell -ExecutionPolicy Bypass -File scripts/build-windows.ps1 -SkipDependencies -Version 1.0.0
```

O build força `/api` como endereço da API local, incorpora o frontend compilado,
as fontes e o Python, e verifica saúde da API, banco e interface em uma pasta
isolada, inclusive a renderização na janela nativa, antes de gerar o instalador. Arquivos `.env`, bancos de desenvolvimento,
logs e perfis pessoais não entram no pacote. `dist` e `build` são gerados.
`dist/ChefControl` também pode ser executado diretamente como pasta portátil;
os dados continuam na pasta do usuário.

## Verificações de desenvolvimento

```powershell
cd chef-control-front
npm.cmd run lint
npm.cmd run build
npm.cmd run test:unit
npm.cmd run test:e2e
cd ..\chef-control-back
.\.venv\Scripts\python.exe -m unittest discover -s tests -v
```

Para verificar o executável sem abrir janela e sem tocar nos dados de uso real:

```powershell
.\dist\ChefControl\ChefControl.exe --smoke-test --data-dir "$PWD\build\verificacao-manual"
```

O resultado é gravado em `smoke-result.json` nessa pasta.

`--smoke-ui --data-dir ...` verifica também a janela nativa em modo oculto.
Os testes de integração do servidor desktop usam banco temporário:

```powershell
.\chef-control-back\.venv\Scripts\python.exe -m unittest discover -s desktop -p test_desktop.py -v
```
