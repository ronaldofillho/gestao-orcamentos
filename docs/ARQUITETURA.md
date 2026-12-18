# Arquitetura

A aplicação Nuxt/Vue/Vuetify e as APIs Nitro executam no servidor interno; PostgreSQL persiste usuários, sessões e dados de negócio. O cliente acessa a aplicação pela rede interna ou VPN. O banco fica em rede Docker privada e não é exposto aos usuários.

Autenticação local usa hash scrypt com salt aleatório e sessões opacas persistidas no banco. Cookies são HttpOnly, SameSite Strict e Secure em produção, com duração máxima de oito horas. Operações de escrita exigem `Origin` igual ao `APP_ORIGIN`; a interface deve ser servida por HTTPS no domínio configurado. Cada API privada verifica sessão, usuário ativo e perfil no servidor. A troca de senha inicial invalida as sessões. Cinco tentativas inválidas bloqueiam temporariamente a conta; controle adicional de tentativas na borda e revisão de segurança permanecem necessários antes de produção.

A inicialização do primeiro administrador usa script local controlado e trava no banco, com senha temporária aleatória; não há seed de senha fixa. A conta deve trocar a senha no primeiro acesso. O banco e as APIs devem ser submetidos a testes integrados antes da implantação.

Usuários e orçamentos retornam até 500 registros filtrados na interface. Catálogo e estoque usam paginação no servidor; o catálogo oferece busca por descrição, fabricante e modelo, e o estoque por descrição. A criação do orçamento incrementa o contador anual na mesma transação. A revisão numérica impede sobrescrita silenciosa de rascunhos; composição e transições de versão bloqueiam a linha do orçamento em transação. Versões emitidas preservam seus snapshots e não têm API de edição. PDF e XLSX são gerados sob demanda com dados validados da versão emitida.

`compose.yaml` prepara aplicação, migrações e PostgreSQL em rede privada. A porta da aplicação é vinculada somente a localhost para uso com proxy reverso HTTPS da infraestrutura. A configuração ainda precisa ser validada na VM e homologada; não considera a VPN substituta de HTTPS.

Para testes temporários com dados fictícios, `compose.rede-teste.yaml` permite acesso HTTP pela rede privada, com configuração explícita de origem e de cookie. Essa exceção não é apropriada para produção nem para dados reais; veja `docs/DEPLOY.md`.


O catálogo pode guardar uma imagem PNG, JPEG ou WebP de até 2 MB no PostgreSQL, acessível somente com sessão. Estoque único mantém saldo físico, reservas e histórico; retirada exige solicitação e decisão do administrador configurado para o setor. Emissão opcionalmente reserva itens controlados, sem alterar versões já emitidas. O backup do banco inclui imagens e registros de estoque.
