# Roadmap

As funcionalidades de catálogo, orçamento, composição, emissão, versões e relatórios foram implementadas na arquitetura anterior. O responsável decidiu migrar para infraestrutura interna com Docker, PostgreSQL e contas locais; dados anteriores eram testes.

1. Esquema e repositórios PostgreSQL: implementados; teste integrado de persistência, concorrência e histórico passou no Docker de testes antes da ligação das APIs.
2. Autenticação local e troca das APIs: implementação inicial presente, incluindo inicialização controlada do administrador. Pendente teste integrado de login e do fluxo completo após a migração.
3. Docker para VM: Compose, imagem e serviço de migração preparados; pendente validar build, inicialização, proxy HTTPS, backups e restauração no ambiente de destino.
4. Homologação: pendentes validação completa de permissões, sessões, segurança, histórico, concorrência, relatórios, responsividade e VPN. Auditoria de dependências também permanece pendente.
5. Produção: somente após aprovação da infraestrutura, critérios de aceite e autorização explícita.


6. Catálogo e estoque: implementação inicial de imagens, categorias, unidades, saldos, reservas e aprovação de retirada. Busca e paginação no servidor implementadas; testes integrados de estoque preparados. Migrações, testes integrados de estoque e login, reserva concorrente e restauração de backup com imagem passaram em PostgreSQL temporário isolado. Permanecem a homologação pela interface e a validação do procedimento de backup no ambiente de destino antes de uso real.
