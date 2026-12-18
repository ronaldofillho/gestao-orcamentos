> **Revisão de infraestrutura:** por decisão posterior do responsável, a aplicação será hospedada em VM interna com Docker, PostgreSQL e contas locais, acessível pela rede corporativa ou VPN. As regras funcionais e de segurança continuam aplicáveis; a migração está em validação e não representa implantação concluída. Consulte `docs/ARQUITETURA.md`, `docs/MODELO_DADOS.md` e `docs/DEPLOY.md` para o estado atual.

# PROJETO: SISTEMA DE GESTÃO DE ORÇAMENTOS

## 1. PAPEL E OBJETIVO

Atue como um engenheiro de software sênior, arquiteto de sistemas e desenvolvedor full-stack, com experiência em Nuxt, Vue, TypeScript, PostgreSQL, arquitetura de aplicações corporativas e qualidade de software.

Sua responsabilidade é projetar e implementar um **Sistema Web de Gestão e Composição de Orçamentos**, destinado ao uso interno de uma organização.

O sistema deverá permitir cadastrar itens, elaborar orçamentos, gerenciar revisões, calcular valores, administrar usuários e gerar relatórios em PDF e Excel.

Não queremos apenas uma demonstração visual ou protótipo. O objetivo é construir uma aplicação funcional, segura, coesa, testável, manutenível e preparada para publicação.

Trabalhe com desenvolvimento incremental, boas práticas de engenharia de software e separação clara de responsabilidades.

**Importante: este prompt autoriza iniciar a implementação. Não se limite a produzir planejamento ou documentação.**

---

## 2. TECNOLOGIAS DEFINIDAS

Utilize preferencialmente:

### Frontend
- Nuxt 4
- Vue 3 com Composition API
- TypeScript
- Vuetify 4
- Pinia, quando existir necessidade real de estado compartilhado
- Componentes reutilizáveis
- Layout responsivo

### Backend
- Rotas de servidor do Nuxt/Nitro
- TypeScript
- Driver PostgreSQL no servidor
- Validação de entradas com Zod ou equivalente
- Camada de serviços para regras de negócio
- Camada de repositórios para persistência

### Banco de dados e autenticação
- PostgreSQL
- Autenticação local com senhas protegidas e sessões no servidor
- Controle de acesso baseado em perfis
- PostgreSQL isolado para testes de integração

### Infraestrutura
- VM interna com Docker para hospedagem
- Acesso por rede corporativa ou VPN, com HTTPS
- Variáveis de ambiente para configurações sensíveis
- Git para controle de versão

### Relatórios
- Biblioteca compatível com Node.js para PDF
- ExcelJS ou equivalente para XLSX
- Templates reutilizáveis para relatórios

Não introduza Python, microsserviços ou infraestrutura adicional sem necessidade técnica comprovada.

Verifique a compatibilidade das versões das dependências antes de instalá-las.

---

## 3. REQUISITOS FUNCIONAIS

### MÓDULO 1 — AUTENTICAÇÃO E USUÁRIOS

Implementar login com contas locais e autenticação no servidor.

O sistema terá inicialmente dois perfis:

**Administrador**
- Criar outros usuários.
- Consultar usuários cadastrados.
- Ativar e desativar usuários.
- Gerenciar os dados permitidos dos usuários.
- Acessar todas as funcionalidades operacionais do sistema.

**Usuário comum**
- Consultar, cadastrar e editar itens do catálogo.
- Criar e editar orçamentos em elaboração.
- Consultar orçamentos existentes.
- Criar novas versões.
- Emitir orçamentos.
- Exportar PDF e Excel.

Regras:
- Não permitir cadastro público.
- Somente administradores podem criar usuários.
- Implementar uma estratégia segura de criação do primeiro administrador, por script ou procedimento protegido, nunca por endpoint público.
- Utilizar uma estratégia segura de credenciais temporárias e alteração inicial de senha.
- Usuários desativados não poderão continuar utilizando as APIs.
- Proteger todas as rotas sensíveis no servidor.
- A interface deve ocultar recursos sem permissão, mas a segurança não poderá depender apenas disso.

### MÓDULO 2 — CADASTRO DE ITENS

Cada item possuirá:

- Identificador único.
- Descrição.
- Fabricante.
- Modelo.
- Valor unitário.
- Indicador de ativo/inativo.
- Data de criação.
- Data da última atualização.
- Identificação do usuário responsável pela criação/alteração.

Funcionalidades:
- Criar item.
- Listar itens.
- Editar item.
- Pesquisar por descrição, fabricante ou modelo.
- Filtrar por situação.
- Desativar item.
- Exibir mensagens de confirmação e erros de validação.

Regras:
- Descrição obrigatória.
- Fabricante e modelo devem possuir tratamento consistente de campos vazios.
- Valor unitário obrigatório e não negativo.
- Valores monetários em reais (BRL).
- Não utilizar aritmética de ponto flutuante para representar dinheiro.
- Adotar valores em centavos inteiros ou representação decimal segura.
- Não excluir permanentemente itens utilizados por orçamentos.
- Itens inativos não poderão ser adicionados a novos orçamentos.
- Alterações no cadastro não poderão modificar valores históricos de versões já emitidas.

### MÓDULO 3 — GESTÃO DE ORÇAMENTOS

Cada orçamento terá:

- Identificador interno.
- Código sequencial gerado automaticamente.
- Identificação informada manualmente pelo usuário.
- Nome ou identificação do projeto.
- Responsável pelo orçamento.
- Usuário criador.
- Data de criação.
- Data da última alteração.
- Número da versão atual.
- Histórico de versões.

Formato sugerido do código automático:

`ORC-2026-0001`

O código automático deverá:
- Ser único.
- Ser gerado pelo servidor.
- Não depender da quantidade de registros existentes.
- Resistir a solicitações simultâneas.
- Utilizar transação ou mecanismo equivalente para garantir consistência.

O campo de identificação informado pelo usuário será independente do código automático.

Funcionalidades:
- Criar orçamento.
- Consultar orçamentos.
- Pesquisar por código, identificação, projeto ou responsável.
- Editar orçamentos em elaboração.
- Visualizar detalhes.
- Consultar versões anteriores.
- Criar nova versão.
- Emitir orçamento.
- Exportar versões emitidas.

### MÓDULO 4 — COMPOSIÇÃO DO ORÇAMENTO

O usuário deverá conseguir pesquisar itens do catálogo e adicioná-los ao orçamento.

Fluxo:

1. Pesquisar item por descrição, fabricante ou modelo.
2. Selecionar um item cadastrado.
3. Visualizar descrição, fabricante, modelo e valor unitário.
4. Informar a quantidade.
5. Clicar em "Incluir item".
6. Visualizar o item em uma tabela de composição.
7. Visualizar o subtotal atualizado.
8. Repetir o procedimento para outros itens.

A tabela deverá apresentar:
- Descrição.
- Fabricante.
- Modelo.
- Quantidade.
- Valor unitário.
- Subtotal.
- Ações permitidas.

Regras obrigatórias:
- Quantidade somente inteira.
- Quantidade maior que zero.
- Não permitir quantidades fracionadas.
- Não permitir editar o valor unitário dentro do orçamento.
- O valor unitário deve ser obtido do cadastro.
- Permitir modificar a quantidade.
- Permitir remover itens enquanto a versão estiver em elaboração.
- Calcular subtotal automaticamente.
- Atualizar os totais quando a composição mudar.
- Validar os cálculos novamente no backend.
- Não confiar em totais enviados pelo frontend.

Quando um item for incluído, armazenar uma cópia dos dados comerciais relevantes: descrição, fabricante, modelo e valor unitário.

O snapshot deverá impedir que alterações futuras no catálogo modifiquem automaticamente a versão existente.

### MÓDULO 5 — CÁLCULOS FINANCEIROS

Utilizar as seguintes regras:

**Subtotal do item:**

Quantidade × Valor unitário.

**Subtotal dos itens:**

Soma de todos os subtotais.

**Valor adicional:**

Campo monetário único, independente dos itens.

**Total geral:**

Subtotal dos itens + Valor adicional.

Regras:
- Valor adicional deve ser maior ou igual a zero.
- Valor padrão do campo adicional: R$ 0,00.
- Não criar inicialmente campos separados para impostos, frete ou desconto.
- Arredondamento e representação monetária devem ser consistentes.
- Utilizar formato brasileiro na interface: R$ 1.234,56.
- Separar representação interna de dinheiro de sua formatação para exibição.
- Evitar cálculos financeiros duplicados e divergentes.
- Centralizar a lógica em funções puras e testáveis.
- Validar limites numéricos e possíveis estouros de valores.

### MÓDULO 6 — VERSIONAMENTO DOS ORÇAMENTOS

Um orçamento poderá possuir diversas versões.

Exemplo:

Orçamento ORC-2026-0001
- Versão 1 — Emitida.
- Versão 2 — Emitida.
- Versão 3 — Em elaboração.

Regras obrigatórias:

1. Cada orçamento possui um código principal único.
2. As versões compartilham esse código.
3. Cada versão tem numeração sequencial.
4. Uma versão em elaboração pode ser alterada.
5. Uma versão emitida torna-se imutável.
6. Para modificar um orçamento emitido, criar nova versão.
7. Uma nova versão deverá aproveitar os itens da última versão emitida.
8. Ao criar uma nova versão, recuperar os preços atuais do catálogo para os itens ativos.
9. Versões anteriores devem preservar os preços originalmente utilizados.
10. Itens inativos deverão ser sinalizados para revisão e substituição antes da emissão de uma nova versão.
11. Não sobrescrever ou excluir silenciosamente versões emitidas.
12. Permitir visualizar e exportar individualmente qualquer versão emitida.

Estados iniciais:
- RASCUNHO
- EMITIDO

A emissão deverá validar:
- Código e identificação.
- Projeto.
- Responsável.
- Presença de pelo menos um item.
- Quantidades válidas.
- Valores financeiros consistentes.
- Situação correta dos itens.
- Permissão do usuário.

A numeração das versões deve ser segura contra concorrência.

Para evitar inconsistências, não permitir duas versões em elaboração simultâneas para o mesmo orçamento.

### MÓDULO 7 — RELATÓRIOS PDF E EXCEL

Implementar exportação de versões emitidas nos formatos:
- PDF.
- XLSX.

Ambos os relatórios deverão conter:

**Cabeçalho**
- Identidade visual institucional.
- Código automático do orçamento.
- Identificação informada pelo usuário.
- Nome do projeto.
- Responsável.
- Data da emissão.
- Número da versão.

**Tabela**
- Descrição do item.
- Fabricante.
- Modelo.
- Quantidade.
- Valor unitário.
- Subtotal.

**Resumo financeiro**
- Subtotal dos itens.
- Valor adicional.
- Total geral.

**Rodapé**
- Identificação do sistema.
- Paginação no PDF.
- Espaço opcional para assinatura manual do responsável.

Não implementar assinatura digital neste primeiro momento.

PDF:
- Formato A4.
- Orientação retrato, desde que preserve boa legibilidade.
- Quebras de página adequadas.
- Repetição de cabeçalhos em documentos de múltiplas páginas.
- Formatação correta da moeda.
- Visual profissional e corporativo.

Excel:
- Planilha com cabeçalho institucional.
- Colunas dimensionadas adequadamente.
- Valores monetários numéricos, não strings formatadas.
- Formatação de moeda.
- Filtros e congelamento do cabeçalho, quando útil.
- Organização apropriada para impressão.
- Células editáveis para uso posterior.

Importante:
- PDF e Excel devem utilizar a mesma fonte de dados.
- Os valores exportados devem corresponder exatamente à versão emitida.
- Os arquivos devem ser gerados sob solicitação do usuário.
- Nunca gerar relatórios confiando apenas em dados recebidos do navegador.
- O backend deve validar a identidade e a permissão antes da exportação.
- Implementar inicialmente download direto, sem obrigatoriedade de armazenar arquivos.

---

## 4. IDENTIDADE VISUAL

A aplicação deverá seguir a identidade institucional do Polo de Inovação do IFPB, em conjunto com o Assert.

Paleta de referência:

- Verde institucional: `#2F9E41`
- Vermelho institucional: `#CD191E`
- Preto: `#000000`

Cores complementares sugeridas:
- Verde escuro: `#176B58`
- Fundo claro: `#F3F7F4`
- Cinza azulado: `#334155`
- Branco: `#FFFFFF`

Diretrizes:
- Utilizar verde como cor principal.
- Reservar vermelho para destaques pontuais e alertas apropriados.
- Priorizar legibilidade e contraste.
- Manter aparência institucional e corporativa.
- Evitar excesso de cores.
- Utilizar espaçamentos consistentes.
- Construir componentes visualmente padronizados.
- Implementar estados de carregamento, erro, vazio e sucesso.
- Garantir boa usabilidade em desktop e tablet.
- Manter compatibilidade com telas menores.

Utilizar logotipos originais e autorizados do IFPB/Polo de Inovação e do Assert.

Caso os arquivos oficiais não estejam no repositório, preparar os componentes e templates para recebê-los, sem inventar ou substituir por logotipos fictícios.

Criar um sistema centralizado de tokens de design para cores, fontes, espaçamentos e componentes.

---

## 5. TELAS E NAVEGAÇÃO

Propor uma navegação com menu lateral, cabeçalho e conteúdo central.

Páginas previstas:

1. Login.
2. Visão geral inicial.
3. Catálogo de itens.
4. Cadastro/edição de item.
5. Listagem de orçamentos.
6. Criação de orçamento.
7. Edição e composição de orçamento.
8. Detalhes e histórico de versões.
9. Administração de usuários.
10. Perfil do usuário.

A visão geral inicial pode apresentar:
- Quantidade de itens cadastrados.
- Quantidade de orçamentos.
- Orçamentos em elaboração.
- Orçamentos emitidos.
- Orçamentos recentes.

Não implementar gráficos sofisticados sem necessidade.

Os formulários devem possuir validação, mensagens claras e prevenção de submissões duplicadas.

Em todas as tabelas:
- Adotar apresentação responsiva.
- Permitir pesquisa.
- Aplicar paginação quando necessário.
- Apresentar estados vazios.
- Evitar buscas excessivas no banco de dados.
- Separar busca, filtragem e ordenação em serviços apropriados.

---

## 6. ARQUITETURA E ORGANIZAÇÃO DO CÓDIGO

Utilizar arquitetura modular e separação de responsabilidades.

Organizar os módulos de negócio de forma que catálogo, orçamentos, versões, usuários e relatórios não dependam indevidamente uns dos outros.

Separar:
- Componentes visuais.
- Páginas.
- Composables.
- Stores, quando necessárias.
- Tipos e contratos.
- Schemas de validação.
- Serviços de domínio.
- Serviços de aplicação.
- Repositórios.
- Rotas de API.
- Integração com PostgreSQL.
- Utilitários monetários.
- Testes.

Criar modelos explícitos para:
- User
- CatalogItem
- Budget
- BudgetVersion
- BudgetLine

Evitar colocar regras financeiras dentro dos componentes Vue.

Evitar comunicação direta entre componentes e o banco de dados.

As operações de persistência e as regras críticas deverão ocorrer no servidor.

Criar tipos compartilhados apenas quando apropriado, sem importar dependências exclusivas do servidor para o código cliente.

Priorizar simplicidade e manutenibilidade. Não implementar padrões complexos sem justificativa.

---

## 7. AUTENTICAÇÃO E SEGURANÇA

Usar contas locais e sessões verificadas no servidor. Proteger senhas com hash resistente a ataques e salt individual. A inicialização do primeiro administrador deve ser controlada, com senha temporária gerada aleatoriamente e troca obrigatória.

- Exigir HTTPS na rede interna e na VPN, com cookies seguros, HttpOnly e SameSite.
- Validar origem das operações de escrita e aplicar proteção contra requisições indevidas.
- Verificar sessão, usuário ativo e perfil em todas as operações protegidas.
- Não confiar em permissões, valores calculados ou identificadores enviados pelo cliente sem validação.
- Impedir alterações indevidas de versões emitidas; usar transações e controle de concorrência.
- Manter credenciais fora do código e dos logs, limitar tentativas de login e documentar recuperação de acesso.
- Manter PostgreSQL em rede privada e acessível apenas à aplicação e à administração autorizada.
- Preparar `.env.example`, configuração Docker, procedimentos de backup e recuperação.
- Não executar publicações de produção ou operações destrutivas sem autorização explícita.

---

## 8. BANCO DE DADOS

Propor estrutura de tabelas no PostgreSQL compatível com:

- Usuários.
- Catálogo de itens.
- Orçamentos.
- Versões.
- Linhas dos orçamentos.
- Contadores sequenciais.
- Metadados de auditoria.

Cada versão deverá preservar seus próprios dados históricos.

Evitar depender diretamente de documentos mutáveis do catálogo para apresentar orçamentos históricos.

Prever campos como:
- createdAt
- updatedAt
- createdBy
- updatedBy
- issuedAt
- issuedBy

Utilizar timestamps consistentes, preferencialmente gerados no servidor.

Considerar volume de dados, índices, transações, desempenho e segurança das consultas.

Não realizar leituras de coleções inteiras apenas para calcular códigos sequenciais ou localizar um orçamento.

Projetar mecanismo de proteção contra atualizações concorrentes de um mesmo rascunho, evitando sobrescrita silenciosa de alterações.

Documentar índices necessários.

---

## 9. TESTES E QUALIDADE

Criar testes automatizados desde o início.

Priorizar testes para:
- Validação de quantidades inteiras.
- Rejeição de quantidades negativas ou fracionadas.
- Cálculo de subtotal.
- Cálculo do valor adicional.
- Cálculo do total geral.
- Precisão monetária.
- Preservação dos preços históricos.
- Atualização de preços em novas versões.
- Criação de códigos sequenciais.
- Versionamento de orçamentos.
- Bloqueio de alterações em versões emitidas.
- Permissões do administrador.
- Restrições para usuários comuns.
- Operações com usuários desativados.
- Validação dos relatórios PDF e Excel.

Usar Vitest para testes unitários.

Utilizar testes de integração com PostgreSQL isolado quando aplicável.

Adicionar testes de ponta a ponta para os principais fluxos quando a aplicação estiver pronta para homologação.

Criar scripts de:
- Lint.
- Typecheck.
- Testes.
- Build.

Nenhuma etapa deverá ser considerada concluída sem verificar seus critérios de aceitação.

Não afirmar que os testes passaram se eles não foram efetivamente executados.

---

## 10. DOCUMENTAÇÃO PARA AGENTES DE IA

Organizar o repositório para facilitar desenvolvimento contínuo com Codex e Claude Code.

Criar ou atualizar:

`AGENTS.md`
- Objetivo do projeto.
- Tecnologias principais.
- Padrões de desenvolvimento.
- Regras importantes.
- Comandos de teste.
- Referências para documentação relevante.

`docs/REQUISITOS.md`
- Requisitos funcionais.
- Regras de negócio confirmadas.
- Restrições do sistema.

`docs/ARQUITETURA.md`
- Visão arquitetural.
- Módulos.
- Fluxo de autenticação.
- Estratégia de persistência.
- Contratos principais.

`docs/MODELO_DADOS.md`
- Coleções e campos.
- Relacionamentos.
- Estratégia de versionamento.
- Índices e consultas.

`docs/ROADMAP.md`
- Etapas de desenvolvimento.
- Estado de cada etapa.
- Critérios de conclusão.

`docs/DECISOES.md`
- Decisões arquiteturais.
- Justificativas.
- Alternativas relevantes.

`docs/DEPLOY.md`
- Configuração PostgreSQL e Docker.
- Variáveis de ambiente.
- Implantação em VM interna.
- Procedimentos de manutenção.

Se o repositório já possuir arquivos equivalentes, atualizá-los em vez de duplicar a documentação.

Manter o AGENTS.md objetivo, sem copiar toda a especificação para ele.

### Skills

Criar skills locais apenas quando existir um fluxo reutilizável que justifique sua manutenção.

Priorizar:
- Validação de regras financeiras.
- Verificação de versionamento.
- Geração e validação de relatórios.
- Revisão de segurança.

Utilizar `.agents/skills/` para skills do Codex e convenções compatíveis com Claude Code quando necessário.

Cada skill deverá possuir propósito e gatilhos de uso claros. Evitar criar skills meramente decorativas ou repetir toda a documentação do projeto.

---

## 11. ETAPAS DE IMPLEMENTAÇÃO

Organizar a execução em entregas pequenas e verificáveis.

### ETAPA 1 — Fundação, autenticação e catálogo

Implementar:
- Inicialização do projeto Nuxt.
- TypeScript e Vuetify 4.
- Layout principal e identidade visual básica.
- Configuração PostgreSQL e Docker.
- Autenticação.
- Proteção das APIs.
- Inicialização segura de administrador.
- Gerenciamento básico de usuários.
- Cadastro, listagem, edição, pesquisa e desativação de itens.
- Validação dos preços.
- Testes iniciais.
- Documentação do ambiente.

**Critérios de aceite:**
- Aplicação executa localmente.
- Login funciona no ambiente configurado.
- Usuário não autenticado não acessa recursos privados.
- Administrador consegue criar outros usuários.
- Usuário comum não acessa gerenciamento de usuários.
- Usuários autorizados conseguem gerenciar itens.
- Valores monetários são armazenados corretamente.
- Usuários desativados são bloqueados.
- Testes, typecheck e build passam.

### ETAPA 2 — Gestão de orçamentos

Implementar:
- Criação de orçamento.
- Identificação automática e manual.
- Projeto e responsável.
- Listagem e pesquisa.
- Edição de rascunhos.
- Persistência dos dados.

### ETAPA 3 — Composição e cálculos

Implementar:
- Pesquisa e seleção de itens.
- Inclusão de quantidades.
- Tabela de composição.
- Alteração de quantidades.
- Remoção de itens.
- Cálculos financeiros.
- Valor adicional.
- Validação de consistência.

### ETAPA 4 — Versionamento

Implementar:
- Emissão de versões.
- Imutabilidade de versões emitidas.
- Histórico.
- Criação de novas versões.
- Atualização de preços conforme catálogo.
- Tratamento de itens inativos.
- Concorrência e preservação de histórico.

### ETAPA 5 — Relatórios

Implementar:
- PDF A4.
- Excel editável.
- Identidade visual institucional.
- Cabeçalhos e rodapés.
- Assinatura manual opcional.
- Exportação de versões específicas.
- Testes de correspondência dos totais.

### ETAPA 6 — Homologação e publicação

Executar:
- Revisão de segurança.
- Testes de integração.
- Testes de ponta a ponta.
- Revisão de responsividade.
- Tratamento de erros.
- Revisão de índices e consultas.
- Documentação de implantação.
- Planejamento de backup e recuperação.
- Preparação da implantação em VM interna.

A publicação deverá depender de autorização e da validação dos planos e serviços adequados ao uso corporativo.

---

## 12. FORMA DE TRABALHO OBRIGATÓRIA

Antes de editar arquivos:

1. Inspecione o repositório.
2. Identifique arquivos e estruturas existentes.
3. Leia somente as instruções e documentos relevantes para a etapa.
4. Preserve código válido e decisões anteriores.
5. Apresente um plano curto da etapa.
6. Identifique dependências e riscos reais.

Durante a implementação:

- Implemente código real.
- Trabalhe com mudanças incrementais.
- Evite alterações fora do escopo.
- Escreva código legível e tipado.
- Prefira componentes reutilizáveis.
- Não duplique regras de negócio.
- Evite dependências desnecessárias.
- Atualize documentação quando houver mudança arquitetural.
- Adicione testes correspondentes ao comportamento criado.
- Não implemente funcionalidades futuras antes da etapa apropriada.

Quando uma decisão de baixo impacto estiver em aberto, escolha um padrão simples, documente a suposição e continue.

Quando existir bloqueio por credenciais ou serviços externos, prepare a integração, os arquivos de exemplo e os procedimentos, sem inventar credenciais ou afirmar que a conexão foi testada.

Ao finalizar uma etapa, apresente:

1. Resumo do que foi implementado.
2. Arquivos principais criados ou modificados.
3. Decisões técnicas tomadas.
4. Testes realmente executados e resultados.
5. Pendências ou limitações.
6. Como executar e validar a entrega localmente.
7. Próxima etapa recomendada.

Não declarar uma funcionalidade concluída sem implementação e verificação correspondentes.

---

## 13. INSTRUÇÃO FINAL — COMEÇAR AGORA

**Inicie a ETAPA 1 imediatamente.**

Inspecione primeiro o repositório atual.

Se estiver vazio, crie a estrutura inicial do sistema.

Se já existir documentação ou código, adapte e aproveite o que for compatível.

Prepare o ambiente de desenvolvimento e implemente a primeira entrega funcional contemplando autenticação, administração básica de usuários e gerenciamento do catálogo de itens.

Não implemente ainda o módulo completo de orçamentos, o versionamento ou os relatórios. Essas funcionalidades pertencem às etapas seguintes, mas a arquitetura deve estar preparada para recebê-las.

Ao concluir, execute as verificações disponíveis, atualize o roadmap e apresente objetivamente o resultado alcançado.

O objetivo desta primeira execução é entregar **uma fundação funcional e bem estruturada, e não apenas arquivos de configuração ou telas simuladas**.