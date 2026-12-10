# BandGame

Simulador de carreira musical baseado em narrativa textual, escolhas e minigames. O jogador acompanha a rotina de um músico, desenvolve habilidades, compõe e grava músicas, ensaia, faz apresentações e administra os recursos da carreira.

## Direção atual

O loop principal não depende de exploração livre nem de movimentação contínua por mapas. A experiência acontece em telas narrativas e painéis interativos: cada atividade apresenta contexto, opções, resultado e consequências persistentes.

### Loop de gameplay

1. Consultar o estado da carreira, recursos, repertório e registro de acontecimentos.
2. Escolher uma atividade para o período.
3. Resolver o minigame ou decisão correspondente.
4. Aplicar consequências em energia, humor, técnica, composição, produção, dinheiro, reputação e tempo.
5. Salvar o progresso e continuar a carreira.

### Sistemas implementados nesta reformulação

- **Simulação textual:** estado de carreira persistente e registro dos últimos acontecimentos.
- **Rotina:** ensaio, composição, socialização e descanso no apartamento; gravação e apresentações ficam restritas aos locais profissionais adequados.
- **Minigame de ritmo e palco:** sequências progressivas, acertos, erros, combo, quebra de sequência, melhor combo e nota final por desempenho. A precisão combina acerto de notas e regularidade temporal entre toques, com janela de cadência de 500 ms e tolerância gradual. Ensaios e shows usam padrões de comprimentos diferentes, com desafios maiores conforme a técnica evolui.
- **Composição em quatro etapas:** tema, arquitetura do arranjo, identidade musical e título. O jogador escolhe entre sugestões coerentes com o tema ou escreve um nome próprio; títulos duplicados são recusados.
- **Gravação em quatro etapas:** escolha entre demo, single ou faixa de álbum; balanço entre voz e instrumentos; tratamento de efeitos; e masterização. Singles recebem maior bônus de qualidade, faixas de álbum um bônus intermediário e demos priorizam registro de referência. As etapas intermediárias agora são validadas e podem ser salvas sem invalidar a carreira. A combinação das escolhas altera a qualidade final e fica registrada na faixa.
- **Progressão:** energia, humor, sintonia, técnica, composição, produção, dinheiro, reputação e calendário.
- **Repertório:** músicas criadas e gravadas permanecem no salvamento.
- **Integrantes:** recrute até três músicos adicionais, com instrumento, traço de personalidade, habilidade e vínculo individual.
- **Relacionamentos:** conversar, apoiar e praticar com integrantes altera vínculo, humor, sintonia e técnica.
- **Eventos ramificados:** acontecimentos surgem após ciclos de atividade; escolhas afetam relações, energia, humor, composição e sintonia. A tela de carreira apresenta o evento pendente e suas escolhas até a resolução.
- **Persistência:** o estado da simulação é armazenado no slot de carreira existente, sem exigir migração destrutiva dos salvamentos antigos.
- **Interface responsiva:** painel textual com atividades, indicadores, repertório e diário de carreira.
- **Apartamento da banda:** hub estático de rotina e interpretação de personagem, com descanso, ensaio, composição, socialização e consumo recreativo ficcional em locais compatíveis, incluindo apartamento, sala de ensaio, estúdio, bar e loja de discos. Não há gravação profissional nem shows no apartamento.
- **Calendário unificado:** ações domésticas e atividades da carreira avançam o mesmo relógio, dia e tempo total; a virada de dia ao dormir é coberta por testes automatizados.
- **Integração do apartamento:** ensaio, composição, gravação, mixagem, descanso e socialização encaminham para o mesmo estado e os mesmos desafios da simulação de carreira. Necessidades domésticas complementares são sincronizadas aos atributos de energia, humor e sintonia.
- **Mapa e locais especializados:** viaje entre apartamento, sala de ensaio, estúdio, bar/palco, loja de instrumentos e loja de discos. Cada local expõe apenas suas atividades pertinentes.
- **Estúdio:** grava demos e faixas; o lançamento de álbum exige três músicas gravadas e consome 21 dias do calendário. O custo total de produção e lançamento varia por cidade (Cidade natal: R$ 12.000; Porto Vesper: R$ 18.000; Serra Brava: R$ 27.000 no nível 1) e aumenta 18% por nível global de fama.
- **Palco / bar:** apresentações ao vivo são exclusivas destes locais.
- **Loja de instrumentos:** compra equipamentos permanentes com dinheiro da carreira; o inventário é a fonte de verdade para propriedade, conservação e bônus de qualidade nas gravações.
- **Saúde do personagem:** saúde física e mental, coordenação, intoxicação e dependência são persistentes. Substâncias ficcionais podem produzir efeitos imediatos positivos e consequências negativas; intoxicação e coordenação também interferem na possibilidade de tocar ao vivo.
- **Fama global da banda:** dez níveis persistentes com curva progressiva de 0 a 55.000 pontos. Os marcos são 0, 300, 900, 2.200, 5.000, 9.000, 15.000, 24.000, 36.000 e 55.000; ganhos por shows, lançamentos e contratos escalam com o nível e o tamanho da formação, sem limite diário. Fama é separada da reputação.
- **Base de fãs e economia ao vivo:** contador persistente separado da fama, aquisição escalonada pelo nível, tamanho da formação e base de fãs existente. Shows consideram demanda local, fama, base global de fãs e desempenho. As casas de referência comportam 180 pessoas na Cidade natal, 900 em Porto Vesper e 3.000 em Serra Brava; a parcela da base de fãs que comparece varia por mercado, e a fama amplia a descoberta local. A ocupação e o status de casa lotada aparecem no resultado do show. Cachês e participação de 15% na bilheteria acompanham a escala dos mercados.
- **Calendário de carreira:** dias, meses e anos gregorianos, incluindo anos bissextos. Descansar no apartamento leva o personagem até a manhã seguinte e sempre avança exatamente um dia, acionando também os sistemas semanais e as propostas do empresário.
- **Empresário da banda (desbloqueado após o primeiro álbum lançado):** Caio Valença, da Valença Management, passa a representar a banda. O painel de gestão reúne agenda, manutenção administrativa semanal, pagamentos recorrentes, prazos e propostas de entrevistas, showcases, eventos privados, gravadoras, distribuição, festivais, patrocínios, turnês, colaborações e publicidade. Propostas podem ser aceitas ou recusadas; contratos têm duração, comissões, pagamentos e obrigações persistentes. Após o primeiro álbum lançado, o empresário passa a oferecer turnês regulares e turnês de lançamento vinculadas a discos específicos. As propostas comuns surgem em intervalos variáveis de 7 a 14 dias, inclusive durante uma turnê em andamento. Quando um álbum é lançado, a proposta de turnê de lançamento é priorizada imediatamente, sem aguardar o intervalo normal. As ofertas recebidas na estrada ficam disponíveis após o retorno em janelas escalonadas, evitando que expirem todas ao mesmo tempo. Apenas uma turnê pode estar ativa por vez; após o retorno, há um intervalo obrigatório de recuperação de 60 dias antes de aceitar outra campanha, e propostas de turnê pendentes permanecem disponíveis durante esse período. A campanha de lançamento é priorizada quando há um álbum lançado que ainda não recebeu sua proposta. Os cachês e recompensas escalam por nível da banda: turnês regulares pagam de R$ 15 mil a R$ 200 mil, e turnês de lançamento de R$ 45 mil a R$ 500 mil, além de fama, fãs e reputação. Ao aceitar uma turnê regular, a viagem é simulada automaticamente e o calendário avança cinco meses (150 dias); uma turnê de lançamento avança nove meses (270 dias). Não há apresentações manuais durante essas campanhas. A conclusão automática libera dinheiro, fama e, nas campanhas de lançamento, novos fãs e reputação pública. A banda retorna completamente esgotada, com energia, ânimo e sintonia zerados, saúde física e mental severamente reduzidas e todos os integrantes em 100% de fadiga. O indicador individual de fadiga aparece no painel da banda; cada descanso reduz 40 pontos de fadiga dos integrantes, recupera 25 pontos de saúde física e mental e 12 de sintonia, além da energia normal do descanso. Cada álbum só recebe uma proposta de campanha. O empresário continua gerando e preservando novas oportunidades durante as turnês.
- **Ações de propostas do empresário:** os botões de aceitar e recusar são controles explícitos do tipo `button`, processados pelo manipulador delegado da carreira e persistidos no slot ativo; aceitar uma turnê mantém a conclusão automática e o avanço de calendário definidos acima.
- **Royalties recorrentes de álbuns:** cada álbum lançado gera receita mensal própria, somada à dos demais discos e mantida mesmo após turnês. O valor varia pela qualidade, fama, base de fãs, quantidade de faixas e idade do lançamento; há pico inicial, estabilização e declínio gradual sem zerar automaticamente. Contratos de gravadora/distribuição aplicam suas comissões. Turnês de lançamento dão impulso temporário de 45% ao álbum promovido. Os repasses entram automaticamente na virada de cada mês e aparecem no diário financeiro da carreira.\n- **Expansão para novas cidades:** Porto Vesper é desbloqueada com 5.000 pontos de fama e Serra Brava com 15.000. Cada mercado possui mapa, estabelecimentos e identidade musical próprios; a viagem exige pagamento e mantém o save compatível.

### Sistemas preservados

- Menu principal e três slots locais independentes.
- Criação de músico, gênero, instrumento, dificuldade e editor de aparência.
- Retratos vetoriais e Open Peeps incorporados localmente.
- Preferências de acessibilidade.
- Salvamentos anteriores compatíveis com o campo opcional de simulação.
- Ativos musicais e visuais já incorporados ao projeto.

### Próximas etapas

- Adicionar feedback audiovisual opcional, calibração de latência e níveis de dificuldade para o timing dos minigames sem comprometer acessibilidade e controles móveis.
- Expandir calendário, compromissos, contratos, despesas e progressão de carreira.
- Substituir nomes e eventos genéricos por conteúdo narrativo autoral quando definido pelo responsável pelo jogo.
- Expandir a seleção de faixas, sessões de gravação por instrumento, tomadas alternativas e controle de orçamento de estúdio.
- Adicionar testes de integração para sequências de dias, integração apartamento-carreira e equilíbrio da economia.
- Realizar validação visual e de usabilidade em dispositivos móveis.

## Stack

- TypeScript
- Vite
- Vitest
- Phaser 4 permanece disponível para camadas visuais e ambientes legados; o loop principal de gameplay é independente de cenas e movimentação Phaser.

## Requisitos

- Node.js 22.12 ou superior
- npm

## Instalação e desenvolvimento

```bash
npm install
npm run dev
```

O Vite inicia o servidor em `http://localhost:5173`. Para expor o servidor na rede local:

```bash
npm run dev:host
```

## Scripts

| Script | Função |
| --- | --- |
| `npm run dev` | Servidor local de desenvolvimento |
| `npm run dev:host` | Servidor acessível na rede local |
| `npm run typecheck` | Verificação estática TypeScript |
| `npm test` | Executa a suíte Vitest |
| `npm run test:watch` | Vitest em modo de observação |
| `npm run build` | Typecheck e build de produção |
| `npm run preview` | Pré-visualiza o build de produção |
| `npm run check` | Executa testes e build |

## Arquitetura

```text
src/
├── data/             # Tipos de domínio, aparência e contratos de salvamento
├── gameplay/
│   └── Simulation.ts # Regras puras da simulação, atividades e minigames
├── game/             # Runtime Phaser e cenas visuais legadas
├── services/
│   └── SaveService.ts# Persistência, validação e compatibilidade de saves
├── ui/
│   ├── MenuApp.ts    # Menu, criação de músico e navegação
│   ├── TextCareerScreen.ts # Interface principal baseada em texto
│   └── text-career.css     # Layout responsivo do loop de carreira
├── styles.css        # Estilos globais
└── main.ts           # Ponto de entrada do navegador
```

O motor de simulação é independente da camada visual. As funções de atividade recebem uma carreira e devolvem o novo estado, permitindo testar regras sem iniciar o Phaser ou manipular o DOM. A interface apenas apresenta o estado e encaminha as escolhas do jogador.

## Persistência

Os três slots são armazenados no `localStorage` do navegador atual, sob a chave `bandgame:save-slots:v1`. O estado textual é um campo opcional no salvamento existente; carreiras antigas recebem valores padrão de saúde, localização e inventário quando abertas. Isso mantém compatibilidade local, mas não representa backup nem sincronização entre dispositivos. Limpar os dados do navegador pode apagar as carreiras.

## Integração contínua

O GitHub Actions executa instalação de dependências, auditoria de vulnerabilidades altas/críticas, testes, verificação TypeScript e build de produção.

## Assets e licenças

Os pacotes Kenney UI Pack e Input Prompts e os retratos Open Peeps permanecem incorporados localmente. A curadoria e a proveniência dos assets estão documentadas em `docs/ASSET_RESEARCH.md`. A licença de redistribuição/comercialização do pacote Music & Instruments enviado para o apartamento ainda precisa ser confirmada antes de qualquer lançamento comercial.

## Publicação Cloudflare

A topologia de produção existente não é alterada por esta refatoração. O projeto Cloudflare Pages `bandgame` acompanha a branch `main`; o Worker independente `bandgame` continua sendo o ponto de entrada público.

### Procedimento operacional de deploy

- **Não é necessário criar, solicitar, copiar ou configurar manualmente `CLOUDFLARE_API_TOKEN`**, nem adicionar esse segredo ao GitHub Actions para realizar uma publicação.
- Os deploys de produção devem ser executados pela integração Cloudflare já conectada e autorizada neste ambiente, usando a conta e os recursos existentes. Essa integração já fornece o acesso necessário para publicar; não se deve introduzir uma etapa de configuração manual de token como pré-requisito.
- O GitHub Actions é responsável pela validação automatizada (testes, TypeScript, auditoria e build). Uma etapa de deploy do workflow que seja ignorada por exigir `CLOUDFLARE_API_TOKEN` **não significa que a publicação via integração Cloudflare esteja bloqueada** e não deve ser usada como motivo para pedir ao responsável pelo projeto que configure um token.
- Antes de concluir uma publicação, verificar o resultado retornado pela integração Cloudflare e confirmar a nova versão/deployment do recurso de produção. Não declarar deploy concluído apenas porque o merge ou o build passaram.
- Preservar o Worker público `bandgame` e a topologia atual. Não substituir, excluir ou reconfigurar recursos de produção como parte de uma publicação rotineira sem autorização explícita.

A ausência de um segredo `CLOUDFLARE_API_TOKEN` no repositório é intencional e não deve ser tratada como pendência de configuração.

- **Elegibilidade para turnês:** o empresário só pode oferecer turnês depois que pelo menos um álbum tiver sido lançado. Propostas antigas de turnê pendentes são removidas de saves existentes sem álbum lançado, e o sistema também bloqueia sua aceitação nesse estado.
