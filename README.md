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
- Criação de personagem com identidade, gênero musical, instrumento, aparência modular Open Peeps e dificuldade.
- Carregar, substituir e excluir carreiras com confirmação.
- Salvamento local versionado, validação básica e tolerância a dados corrompidos.
- Preferências de acessibilidade: reduzir animações e ampliar interface.
- Tela de carregamento inicial com estado acessível.
- Seis retratos vetoriais originais e seis retratos Open Peeps incorporados localmente.
- Editor Open Peeps com variantes de cabelo/cabeça, expressões, pelos faciais, acessórios e cores de pele, roupa e fundo.
- Prévia SVG local atualizada em tempo real e aparência modular persistida junto da carreira; opções de barba e acessórios permanecem desativadas quando nenhuma variante é escolhida.
- Compatibilidade retroativa com salvamentos que contêm apenas um ID de retrato.
- Slots com retratos, hierarquia visual e indicadores de progresso.
- Atmosfera de palco com refletores, partículas e iluminação animada.
- Primeira tela de carreira estruturada como Dia 01, com identidade e estado inicial.

Ainda não implementado:
- Loop de gameplay, calendário funcional e atividades da carreira.
- Ações e eventos jogáveis do primeiro dia; a tela atual é uma apresentação inicial, não um loop de gameplay.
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

## Integração contínua

O GitHub Actions executa instalação de dependências, auditoria de vulnerabilidades altas/críticas (`npm audit --audit-level=high`), testes, verificação TypeScript e build de produção.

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

O menu é uma interface DOM sobre o canvas do Phaser. Essa separação mantém formulários, acessibilidade e navegação HTML independentes da renderização e das futuras cenas de gameplay. Os retratos são renderizados em SVG pelo módulo `src/ui/Portrait.ts`. Open Peeps é gerado localmente com DiceBear e sua aparência é persistida no perfil, sem chamadas a uma API remota.

### Sistemas

O `SystemRegistry` controla registro, inicialização e encerramento dos sistemas. O `ViewportSystem` acompanha dimensões e orientação e publica o evento `viewport:changed`. Novos sistemas devem implementar o contrato `GameSystem` e ser registrados no ciclo de inicialização, evitando dependências globais e inicialização duplicada.

### Responsividade

O Phaser usa `Phaser.Scale.RESIZE`, acompanhando a área disponível. A interface HTML usa CSS Grid/Flexbox e breakpoints para reorganizar conteúdo em telas estreitas. A viewport declara `viewport-fit=cover` para dispositivos com áreas seguras.

### Apresentação do Dia 01

Após criar ou carregar uma carreira, a interface apresenta o primeiro dia com retrato, identidade musical, data de criação e estado inicial salvo. A agenda aparece como espaço reservado. Não há ainda atividades, decisões narrativas, avanço de calendário ou simulação de rotina; esses sistemas serão implementados posteriormente sob direção do autor do jogo.

## Persistência

Os slots são armazenados no `localStorage` do navegador atual, sob a chave `bandgame:save-slots:v1`. Isso é adequado para a primeira versão offline/local, mas não é backup nem sincronização na nuvem. Limpar os dados do navegador pode apagar as carreiras. Uma futura camada de backend deverá preservar o contrato de dados e introduzir contas, sincronização e resolução de conflitos.

## Assets e licenças

Uma seleção dos pacotes Kenney UI Pack 2.0 e Input Prompts 1.5A (CC0) está incorporada em `src/ui/KenneyAssets.ts` e já é usada nos controles da interface. Os PNGs selecionados são embutidos no bundle, sem dependência de CDN. A curadoria, as licenças e os critérios para novos pacotes estão em [docs/ASSET_RESEARCH.md](docs/ASSET_RESEARCH.md). Seis retratos Open Peeps também estão incorporados como um atlas PNG local em `src/assets/open-peeps-bust-atlas.png`; o editor modular usa `@dicebear/core` e a definição local `@dicebear/styles/open-peeps.json`, sem chamadas de rede durante a geração.


## Publicação Cloudflare

Topologia de produção atual:

- O projeto Cloudflare Pages `bandgame` acompanha a branch `main`, executa `npm run build` e publica `dist/` em `bandgame.pages.dev`.
- O Worker independente `bandgame` está habilitado em `bandgame.mesh-social-media.workers.dev` e encaminha as requisições para a origem Pages.
- O Worker não compartilha nome, código ou configuração com o Worker `mesh-social-media`.
- `wrangler.jsonc` mantém a configuração para uma futura publicação direta dos assets estáticos no Worker, com fallback SPA. Essa configuração não é o pipeline de publicação atualmente ativo.

Para publicar diretamente os assets no Worker com Wrangler 4 (substitui o proxy atual):

```bash
npx wrangler deploy
```


## Publicação Cloudflare

O build de produção é gerado a partir da branch `main`. O Worker independente `bandgame` é o ponto de entrada público; a configuração de assets está em `wrangler.jsonc`.


## Apartamento da banda

O primeiro hub jogável da carreira está em desenvolvimento na cena Phaser 4 ApartmentScene. Inclui sala, cozinha, quartos, banheiro e espaço musical, movimentação WASD/setas, caminhada por toque/clique, interações contextuais e estado doméstico salvo junto à carreira. Consulte [docs/APARTMENT_HUB.md](docs/APARTMENT_HUB.md) para controles, interações e limitações atuais.


### Pacote musical do apartamento

O estúdio caseiro usa um atlas otimizado derivado do pacote Music & Instruments enviado pelo usuário: piano, guitarra elétrica, bateria, microfone, mixer e alto-falante. As estações permitem compor, praticar, ensaiar, gravar demos e mixar. A licença de distribuição comercial do pacote original ainda precisa ser confirmada antes de uma publicação comercial.
