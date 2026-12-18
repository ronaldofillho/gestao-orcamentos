# Sistema de Gestão de Orçamentos

Aplicação interna para cadastro de itens e composição, emissão e versionamento de orçamentos. A infraestrutura prevista usa PostgreSQL, Docker e acesso por rede interna ou VPN.

- Tecnologias: Nuxt 4, Vue 3, TypeScript, Vuetify 4, PostgreSQL, Docker e autenticação local no servidor.
- Consulte `docs/PROMPT_MESTRE.md`, `docs/ARQUITETURA.md`, `docs/MODELO_DADOS.md` e `docs/ROADMAP.md` antes de alterar módulos. A seção inicial do prompt mestre registra a revisão de infraestrutura.
- Mantenha frontend, APIs Nitro, serviços e repositórios separados. APIs devem validar sessão, perfil e entradas; o banco é acessado somente pelo servidor.
- Valores monetários usam centavos inteiros. Preserve snapshots imutáveis, transações e controle de concorrência.
- Desenvolva incrementalmente, teste regras críticas e atualize a documentação. Ao concluir uma etapa, relate mudanças, arquivos, testes, pendências e próxima etapa.
- Execute `npm test`, `npm run lint`, `npm run typecheck` e `npm run build` quando as dependências estiverem instaladas. Testes integrados de PostgreSQL e login exigem ambiente de teste isolado; veja `docs/DEPLOY.md`.
- Não implante em produção nem execute operações destrutivas sem autorização explícita.
