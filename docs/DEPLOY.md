# Ambiente interno e implantação com Docker

A aplicação está em migração para execução interna com PostgreSQL, login local, Docker e acesso pela rede corporativa ou VPN. **A alteração precisa passar nos testes integrados e na revisão de segurança antes de produção.** Os dados anteriores eram testes e não serão migrados.

## Testar no computador de desenvolvimento

Requisitos: Node conforme `.nvmrc`, Docker Compose, OpenSSL e porta local 54329 livre. O banco de teste é separado do banco definitivo. Na pasta do projeto, se ainda não houver volume de testes, inicie-o:

```bash
nvm use
export POSTGRES_TEST_PASSWORD="$(openssl rand -hex 18)"
docker compose -f compose.postgres.yaml up -d --wait
export DATABASE_URL="postgresql://gestao_testes:${POSTGRES_TEST_PASSWORD}@127.0.0.1:54329/gestao_testes"
export APP_ORIGIN="http://127.0.0.1:3000"
export ALLOW_INSECURE_LOCAL=1
npm run db:migrate
npm run test:postgres
```

O volume de testes mantém sua senha original. Se já existe, use a mesma `POSTGRES_TEST_PASSWORD` da sessão que o criou; gerar outra senha não modifica o banco existente. Não exclua volumes nem use `down -v` sem autorização. Se `db:migrate` informar que uma migração registrada foi alterada, não ajuste a tabela de controle manualmente; investigue antes de prosseguir.

Em um terminal com as mesmas variáveis `DATABASE_URL` e `APP_ORIGIN`, execute `npm run dev -- --host 127.0.0.1`. Em outro terminal com as mesmas variáveis, execute `npm run test:local-auth`. Esse teste cria e exclui uma conta temporária e valida login, origem, troca de senha, bloqueio e saída. Não use os testes com banco ou dados reais.

Para testar pela interface local depois das migrações, inicialize o primeiro administrador **somente uma vez**:

```bash
npm run admin:init -- admin@example.com "Administrador de Teste"
```

A senha temporária aleatória será mostrada uma única vez. Guarde-a em local seguro, não a envie em mensagens e altere-a no primeiro login. A inicialização possui trava para impedir uma segunda conta inicial. Após isso, crie os demais usuários pela interface.

## Preparar a VM interna

Antes da implantação, confirme com a infraestrutura: VM e armazenamento persistente, nome DNS interno, certificado HTTPS confiável, proxy reverso, acesso pela VPN, responsável por backups e requisitos de disponibilidade. O exemplo `compose.yaml` não publica PostgreSQL na rede; a aplicação escuta somente em `127.0.0.1:3000` da VM. Configure o proxy reverso da organização para encaminhar HTTPS nesse endereço. `APP_ORIGIN` deve ser exatamente a origem acessada no navegador, incluindo `https://` e porta quando houver. Uma VPN não configura HTTPS automaticamente.

No host, obtenha o código por um repositório privado ou outro canal autorizado. Crie um arquivo `.env.vm` fora do controle de versão, com acesso restrito, contendo:

```dotenv
POSTGRES_PASSWORD=SUBSTITUA_POR_UMA_SENHA_HEXADECIMAL_ALEATORIA
APP_ORIGIN=https://orcamentos.intranet.exemplo
```

Use senha aleatória em hexadecimal para evitar caracteres que precisem de codificação na URL de conexão; por exemplo, gere-a com `openssl rand -hex 32` em ambiente seguro. Proteja o arquivo (`chmod 600 .env.vm`), não publique seu conteúdo nem o inclua em imagens ou repositórios. `.dockerignore` e `.gitignore` excluem variantes `.env.*`. Guarde a senha de forma segura: alterá-la no arquivo **não altera** automaticamente a senha de um volume PostgreSQL já inicializado.

Depois de aprovar a implantação e validar o proxy HTTPS, a sequência prevista é:

```bash
docker compose --env-file .env.vm -f compose.yaml build
docker compose --env-file .env.vm -f compose.yaml up -d
```

O Compose espera o banco ficar saudável, executa as migrações uma vez e então inicia a aplicação. Confira `docker compose --env-file .env.vm -f compose.yaml ps` e os logs sem compartilhar segredos. Usar `-f compose.yaml` é essencial na VM para não carregar `compose.override.yaml`, destinado a testes locais. A primeira inicialização do administrador ocorre com:

```bash
docker compose --env-file .env.vm -f compose.yaml run --rm migrate npm run admin:init -- admin@exemplo.com "Nome do Administrador"
```

Esse comando grava no banco interno e exibe uma senha temporária uma única vez. Confirme o ambiente antes de executá-lo; nunca use uma senha fixa em seed. A conta deverá alterar a senha no primeiro acesso. A imagem de migração contém ferramentas de desenvolvimento; apenas a imagem runtime serve a aplicação. A configuração Docker ainda precisa ser testada integralmente na VM antes de uso real.

## Homologação e operação

Valide login, troca obrigatória, permissões e desativação; cadastro e edição de itens; criação, composição, emissão, histórico e concorrência dos orçamentos; PDF e Excel; navegação e acesso via VPN. Verifique certificado HTTPS, domínio e cabeçalhos do proxy, tempo de sessão, bloqueio de tentativas e limites de acesso. Configure limitação de requisições na borda e faça revisão de segurança independente antes de produção.

Defina responsáveis, atualizações do sistema e das imagens, monitoramento, alertas e plano de recuperação. Os volumes Docker não são backup: implemente cópias protegidas do PostgreSQL, com frequência e retenção aprovadas, e teste restauração em ambiente isolado. Senhas, sessões e documentos são sensíveis. Não publique credenciais, `.env.vm`, dumps ou logs sensíveis no Git. Uma implantação de produção depende de autorização explícita e dos serviços e custos aprovados.

## Subir banco e aplicação juntos com Compose para testes locais

A partir da raiz do projeto, com Docker Compose e OpenSSL instalados, prepare as variáveis uma única vez:

```bash
sh scripts/preparar-compose-local.sh
```

O comando cria `.env.local` com senha aleatória se ele ainda não existir; se existir, preserva seu conteúdo. O arquivo é ignorado pelo Git e não deve ser compartilhado. Em seguida:

```bash
docker compose --env-file .env.local -f compose.yaml -f compose.local.yaml up --build -d
```

O Compose sobe um PostgreSQL dedicado, aguarda o banco ficar saudável, executa as migrações e inicia a aplicação. É necessário acesso ao registro de imagens e ao npm para a primeira construção. Confira o estado com:

```bash
docker compose --env-file .env.local -f compose.yaml -f compose.local.yaml ps
```

Quando a aplicação estiver ativa, crie o primeiro administrador uma única vez:

```bash
docker compose --env-file .env.local -f compose.yaml -f compose.local.yaml run --rm migrate npm run admin:init -- admin@example.com "Administrador de Teste"
```

Guarde a senha temporária exibida, sem compartilhá-la, e entre em `http://127.0.0.1:3000`. Se a porta 3000 estiver ocupada por outro servidor, pare-o antes. Para parar os serviços sem apagar dados:

```bash
docker compose --env-file .env.local -f compose.yaml -f compose.local.yaml down
```

O volume persiste após `down`; não use `down -v` sem autorização. O arquivo `compose.local.yaml` habilita explicitamente cookies sem a marca Secure somente para a origem HTTP `127.0.0.1:3000`, para testes no próprio computador, com porta vinculada ao loopback. **Não o utilize na VM nem com dados reais.** A VM usa `compose.yaml`, origem HTTPS e proxy reverso. Ambas as configurações ainda precisam de validação integrada antes do uso em produção.

## Teste temporário na rede local

Para testar com dados fictícios na rede confiável de `10.252.8.115`, use o mesmo projeto e volume local, sem recriar o administrador:

```bash
APP_BIND_ADDRESS=10.252.8.115 docker compose --env-file .env.local -f compose.yaml -f compose.local.yaml -f compose.rede-teste.yaml up --build -d
```

Os usuários acessam `http://10.252.8.115:3000`. Todos, inclusive o servidor, devem usar esse endereço: a validação de origem aceita apenas essa origem exata. Libere TCP 3000 no firewall apenas para a rede autorizada, se necessário. Se o IP mudar, atualize o endereço em `compose.rede-teste.yaml` e no comando. O PostgreSQL não é publicado na rede. A opção `ALLOW_INSECURE_LAN` permite cookies sem Secure apenas em origens HTTP com IPv4 privado, para esse teste explícito. HTTP transmite senhas e dados sem criptografia; não use dados reais ou exponha à internet. Para voltar ao acesso local, execute o comando de inicialização local acima sem `APP_BIND_ADDRESS` e sem `compose.rede-teste.yaml`.


## Catálogo e estoque

Após validar a migração em ambiente isolado, classifique os itens antigos com categoria e unidade e habilite o controle de estoque quando aplicável. Um administrador configura o responsável de cada setor na tela Estoque e registra o saldo inicial após conferência. Na tela Estoque, use a busca e as páginas para localizar o item; ao selecioná-lo, as reservas exibidas serão filtradas por esse item. Solicitações só geram baixa após aprovação pelo responsável configurado. Reservas são opcionais na emissão e continuam vinculadas à versão até atendimento ou cancelamento. As imagens ficam no PostgreSQL: inclua-as no backup e teste a restauração.

Em validação isolada, as três migrações, os testes de persistência, estoque e autenticação e uma restauração de backup com imagem passaram em contêineres temporários. Isso não substitui a homologação pela interface nem o teste do procedimento de backup no ambiente de destino.
