# Modelo de dados PostgreSQL

As migrações em `database/migrations` definem as tabelas. O comando `npm run db:migrate` registra nome e checksum, aplica cada migração em transação e serializa executores com trava consultiva. Não altere migrações já aplicadas; crie outra migração. O processo requer teste antes do uso em produção.

- `app_users`: identificação UUID, nome, e-mail único sem distinção de maiúsculas, hash de senha, perfil, estado, troca inicial, bloqueio e auditoria.
- `app_sessions`: hash do token aleatório, usuário e validade; tokens em texto puro não são armazenados.
- `app_settings`: trava de inicialização do administrador.
- `catalog_items`: identificação UUID, descrição, fabricante, modelo, valor unitário em centavos, situação e auditoria.
- `budget_counters`: ano e sequência transacional para códigos únicos.
- `budgets`: código, identificação, projeto, responsável, estado, versão atual, revisão, linhas em JSONB, totais em centavos e auditoria. Cada rascunho tem até 100 linhas.
- `budget_versions`: número, snapshot JSONB e dados de emissão por orçamento; a aplicação não oferece atualização ou exclusão de versões emitidas.

Datas são `timestamptz` no banco. Índices simples atendem às listagens atuais; catálogo e estoque aplicam busca e paginação no servidor. A aplicação valida centavos e limites, recálculo e situação dos itens antes da emissão.


## Estoque e imagens

A migração 003 adiciona categoria, unidade, controle de estoque e imagem opcional ao catálogo. As imagens ficam no PostgreSQL e devem constar nos backups do banco. Itens anteriores ficam sem categoria e unidade até revisão, e sem controle de estoque até configuração explícita.

Quantidades são guardadas em décimos de unidade; peças exigem múltiplos de dez. `stock_balances` distingue saldo físico e reservado; ausência de linha indica saldo inicial não conferido. `stock_reservations` vincula quantidades à versão emitida; `stock_requests` guarda solicitação e decisão; `stock_movements` registra operações; `stock_approvers` associa cada setor ao administrador aprovador. Alterações de saldo são transacionais.
