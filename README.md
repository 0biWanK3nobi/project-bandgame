# BandGame

Simulador de carreira musical 2D para navegador. O jogador cria um músico, começa sua trajetória sem reconhecimento e constrói uma carreira no mercado musical.

## Estado atual

**Versão 0.3.0 — identidade visual e apresentação do primeiro dia**

Implementado:
- Inicialização do Phaser 4 por uma configuração central.
- Pipeline inicial de cenas: Boot → Loading → Main Menu.
- Cena atmosférica independente, com fundo procedural e redimensionamento.
- Menu principal responsivo, integrado à inicialização do jogo.
- Layout adaptável a desktop, tablets e dispositivos móveis.
- Sistema modular de ciclo de vida para sistemas do jogo.
- Sistema de viewport que publica mudanças de tamanho e orientação.
- Três slots locais independentes (A, B e C).
- Criação de personagem com identidade, gênero musical, instrumento, aparência e dificuldade.
- Carregar, substituir e excluir carreiras com confirmação.
- Salvamento local versionado, validação básica e tolerância a dados corrompidos.
- Preferências de acessibilidade: reduzir animações e ampliar interface.
- Tela de carregamento inicial com estado acessível.\n- Seis retratos vetoriais originais com variações de rosto, cabelo, pele e vestuário.\n- Prévia do músico atualizada durante a personalização.\n- Slots com retratos, hierarquia visual e indicadores de progresso.\n- Atmosfera de palco com refletores, partículas e iluminação animada.\n- Primeira tela de carreira estruturada como Dia 01, com identidade e estado inicial.

Ainda não implementado:
- Loop de gameplay, calendário funcional e atividades da carreira.\n- Ações e eventos jogáveis do primeiro dia; a tela atual é uma apresentação inicial, não um loop de gameplay.
- Sistema de banda, ensaios, composição, gravação e shows.
- Economia, relações, saúde, reputação e progressão.
- Salvamento em nuvem ou sincronização entre dispositivos.
- Áudio e assets artísticos finais.

## Stack

- Phaser 4
- TypeScript
- Vite
- Vitest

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
| `npm test` | Executa a suíte Vitest uma vez |
| `npm run test:watch` | Vitest em modo de observação |
| `npm run build` | Typecheck e build de produção |
| `npm run preview` | Pré-visualiza o build de produção |
| `npm run check` | Executa testes e build |

## Arquitetura inicial

```text
src/
├── data/             # Tipos e dados de domínio
├── game/
│   ├── scenes/       # Cenas e fluxo de inicialização
│   ├── systems/      # Sistemas com ciclo de vida modular
│   ├── GameConfig.ts # Configuração central do Phaser
│   ├── SceneKeys.ts  # Identificadores de cenas e eventos
│   └── AtmosphereScene.ts
├── services/         # Persistência e serviços externos
├── styles.css        # Interface DOM responsiva
├── ui/               # Menu, retratos vetoriais e telas HTML acessíveis
└── main.ts           # Ponto de entrada do navegador
```

### Fluxo de cenas

1. **BootScene** inicializa a sequência de cenas.
2. **LoadingScene** representa a etapa de preparação dos recursos.
3. **MainMenuScene** inicializa os sistemas de runtime e sinaliza que a interface pode ser montada.
4. **AtmosphereScene** executa o cenário de fundo procedural em uma camada independente.

O menu é uma interface DOM sobre o canvas do Phaser. Essa separação mantém formulários, acessibilidade e navegação HTML independentes da renderização e das futuras cenas de gameplay. Os retratos atuais são ilustrações vetoriais originais renderizadas em SVG pelo módulo `src/ui/Portrait.ts`; não dependem de downloads externos.

### Sistemas

O `SystemRegistry` controla registro, inicialização e encerramento dos sistemas. O `ViewportSystem` acompanha dimensões e orientação e publica o evento `viewport:changed`. Novos sistemas devem implementar o contrato `GameSystem` e ser registrados no ciclo de inicialização, evitando dependências globais e inicialização duplicada.

### Responsividade

O Phaser usa `Phaser.Scale.RESIZE`, acompanhando a área disponível. A interface HTML usa CSS Grid/Flexbox e breakpoints para reorganizar conteúdo em telas estreitas. A viewport declara `viewport-fit=cover` para dispositivos com áreas seguras.

### Apresentação do Dia 01\n\nApós criar ou carregar uma carreira, a interface apresenta o primeiro dia com retrato, identidade musical, data de criação e estado inicial salvo. A agenda aparece como espaço reservado. Não há ainda atividades, decisões narrativas, avanço de calendário ou simulação de rotina; esses sistemas serão implementados posteriormente sob direção do autor do jogo.\n\n## Persistência

Os slots são armazenados no `localStorage` do navegador atual, sob a chave `bandgame:save-slots:v1`. Isso é adequado para a primeira versão offline/local, mas não é backup nem sincronização na nuvem. Limpar os dados do navegador pode apagar as carreiras. Uma futura camada de backend deverá preservar o contrato de dados e introduzir contas, sincronização e resolução de conflitos.

## Referências técnicas consultadas

- [Phaser documentation](https://docs.phaser.io/)
- [vite-phaser-ts-starter](https://github.com/ubershmekel/vite-phaser-ts-starter) — referência de estrutura e fluxo de desenvolvimento; licença MIT.
- [Phasercraft](https://github.com/chriskinch/phasercraft) — referência de UX para seleção de personagem e múltiplos slots.
- [Phaser 4 GameDev save/load patterns](https://github.com/Yakoub-ai/phaser4-gamedev) — referência conceitual para persistência versionada.

O código de aplicação do BandGame foi escrito para este projeto. Os repositórios acima foram consultados como referências; não foram copiados arquivos de implementação desses projetos.
