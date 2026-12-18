# Decisões

- Infraestrutura interna em VM com Docker, PostgreSQL e acesso pela rede corporativa ou VPN. As APIs usam banco privado; a aplicação requer HTTPS no proxy reverso. A implantação e a validação integrada continuam pendentes.
- Contas locais usam senhas protegidas com scrypt e salt individual, sessões no banco e troca inicial obrigatória. O primeiro administrador é criado por comando controlado com senha temporária aleatória, sem seed de senha fixa.
- Valores monetários usam centavos inteiros com limites explícitos. O servidor recalcula totais e preserva snapshots históricos de versões emitidas.
- Códigos de orçamento são gerados em transação; revisões evitam sobrescritas silenciosas. Inclusão de itens e emissão verificam o catálogo.
- Repositórios PostgreSQL foram integrados às APIs; teste de persistência e concorrência passou no banco isolado antes da integração de login. É necessário repetir os testes completos na configuração atual.
- Migrações usam arquivo ordenado, checksum e trava consultiva; devem ser validadas no ambiente de testes antes de produção.
- A navegação usa gaveta lateral responsiva do Vuetify e campos com aparência compartilhada. O PDF usa identificação institucional textual enquanto os logotipos oficiais não estiverem disponíveis.
- A auditoria de dependências requer nova consulta ao registro e análise antes de produção; não aplicar alterações forçadas de versões sem revisão.
