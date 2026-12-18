# Primeiro uso do Sistema de Gestão de Orçamentos

Este tutorial prepara um ambiente de teste com Docker. Para rede, use somente dados fictícios: a conexão HTTP não criptografa senhas nem informações. Para uso real, consulte [implantação com HTTPS](DEPLOY.md).

## 1. Requisitos

Instale Docker com o plugin Docker Compose e OpenSSL no computador que ficará ligado como servidor. Tenha acesso ao código do projeto e à internet para baixar imagens e dependências na primeira execução. Abra um terminal na pasta do projeto e confirme `docker compose version`.

Para compartilhar na rede, descubra o IPv4 do servidor com `ip -br a`. Por exemplo, `10.252.8.115` é o endereço de uma interface local; não use endereços `docker`, `br-` ou `127.0.0.1` para acesso por outros computadores. Anote o endereço efetivo da sua rede.

## 2. Configuração inicial

Execute uma vez, substituindo o IP pelo endereço do servidor:

```bash
sh scripts/preparar-docker.sh 10.252.8.115
```

Para usar somente no próprio computador, execute `sh scripts/preparar-docker.sh` sem o endereço. O script cria ou completa `.env`, gera uma senha aleatória para o banco e preserva a senha de `.env.local` quando ela existe. Ele não sobrescreve configurações Docker existentes. Não compartilhe `.env`; guarde uma cópia protegida da senha do banco. Se o endereço mudar, atualize `APP_ORIGIN` e `APP_BIND_ADDRESS` em `.env` e reinicie com o comando abaixo. Não altere a senha no arquivo de um banco existente: isso não altera a senha já guardada no volume.

## 3. Iniciar a aplicação

```bash
docker compose up --build -d
docker compose ps
```

O Docker prepara o banco, executa as migrações e inicia a aplicação. Aguarde os serviços ficarem ativos. Inicializações posteriores usam `docker compose up -d`. Para parar sem apagar os dados, use `docker compose down`. Não use `down -v`, pois remove o volume de dados.

## 4. Criar o primeiro administrador

Execute apenas na primeira instalação, com o e-mail e o nome desejados:

```bash
docker compose run --rm migrate npm run admin:init -- admin@exemplo.com "Nome do Administrador"
```

Guarde a senha temporária exibida uma única vez e não a compartilhe. Abra `http://10.252.8.115:3000` (substitua pelo IP configurado), entre com o e-mail e a senha temporária, defina uma nova senha e entre novamente. A inicialização não deve ser repetida quando já há administrador; dados e contas permanecem no volume ao reiniciar.

## 5. Usar a aplicação

O administrador pode criar contas na tela **Usuários** e entregar as senhas temporárias por canal seguro. No **Catálogo**, cadastre os itens e valores; clique na miniatura para ampliar a imagem do item. Para acompanhar quantidades, ative **Controlar estoque** no item. Em **Estoque**, use **Movimentar estoque** para registrar o saldo inicial contado, as entradas, os ajustes ou as solicitações de retirada. Retiradas só reduzem o saldo após aprovação do responsável pelo setor. Em **Orçamentos**, crie um orçamento, inclua itens e quantidades e emita a versão quando estiver pronta. Versões emitidas podem ser consultadas e exportadas em PDF ou Excel; para alterar uma emissão, crie uma nova versão.

As pessoas na rede devem usar exatamente o mesmo endereço configurado em `APP_ORIGIN`. Se não conseguirem conectar, confirme que o servidor está ligado, que todos estão na rede autorizada, que a porta TCP 3000 está liberada no firewall e que `docker compose ps` mostra a aplicação ativa. Se o login falhar com erro de origem, confira o endereço do navegador e `APP_ORIGIN`. Após cinco tentativas de senha incorreta, aguarde 15 minutos.

Não exponha esse teste à internet. Para HTTPS, rede corporativa, backup e recuperação, siga [DEPLOY.md](DEPLOY.md); não execute operações destrutivas em volumes existentes.
