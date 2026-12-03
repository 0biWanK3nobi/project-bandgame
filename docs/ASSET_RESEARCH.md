# Pesquisa de assets e referências técnicas

Atualizado em 2026-12-02. Esta lista é uma curadoria para o BandGame, não uma autorização para importar pacotes indiscriminadamente.

## Direção de arte

O BandGame está sendo construído como um simulador musical 2D com interface de carreira. A identidade atual usa uma linguagem editorial/cinematográfica: fundos escuros, iluminação quente de palco, retratos ilustrados, painéis com textura sutil e tipografia condensada.

Assets com aparência pixel-art, fantasia medieval ou sci-fi não devem ser misturados automaticamente à interface atual. Podem ser úteis em protótipos ou em telas que adotem deliberadamente outro estilo.

## Assets gratuitos com licença identificada

| Fonte | Conteúdo útil | Licença indicada | Uso recomendado |
| --- | --- | --- | --- |
| [Kenney UI Pack](https://kenney.nl/assets/ui-pack) | 430 elementos 2D de interface | CC0 | Ícones, controles e peças pontuais. Não substituir o visual editorial inteiro por painéis genéricos. |
| [Kenney UI Audio](https://kenney.nl/assets/ui-audio) | 50 efeitos de interface | CC0 | Cliques, confirmação, navegação e toggles quando a camada de áudio for implementada. |
| [Kenney Input Prompts](https://kenney.nl/assets/input-prompts) | Prompts de teclado, mouse e controles, PNG/SVG | CC0 | Controles e tutoriais quando suporte a gamepad for adicionado. |
| [Kenney asset library](https://kenney.nl/assets) | Assets 2D, UI, áudio e outros | Verificar a licença em cada página; Kenney informa que seus assets são CC0 | Pesquisar props de instrumentos, equipamento, estúdios e venues. |
| [Open Peeps](https://www.openpeeps.com/) | Pessoas vetoriais combináveis: rostos, cabelo, roupas e poses | CC0, conforme declaração oficial | Candidato para NPCs, retratos secundários e protótipos de elenco; avaliar compatibilidade estética antes de adotar. |
| [OpenGameArt](https://opengameart.org/) | Sprites, fundos, áudio e efeitos | Varia por item | Usar somente após conferir licença, atribuição, uso comercial e restrições de redistribuição. |

**Política de admissão:** registrar origem, autor, URL da página, licença, data de verificação, arquivos importados e hash. Não incorporar previews, imagens de catálogo ou arquivos cuja licença não esteja confirmada.

## Código e exemplos

| Referência | O que aproveitar | Limite |
| --- | --- | --- |
| [Phaser 4 Examples](https://github.com/phaserjs/examples) / [Labs](https://labs.phaser.io/) | Técnicas de câmera, input, partículas, renderização, animações e APIs da versão 4 | O repositório informa que o código é MIT, mas os assets não são liberados para reutilização comercial. Copiar apenas padrões de código após conferir o exemplo e sua licença. |
| [Vite + Phaser + TypeScript starter](https://github.com/ubershmekel/vite-phaser-ts-starter) | Organização de projeto, cenas, menu e integração Vite/Phaser | Referência MIT. Não substituir a arquitetura atual sem benefício concreto. |
| [Phaser 4 + TypeScript + Vite starter](https://github.com/lowendcow/phaser-typescript-vite-starter) | Estrutura mínima compatível com Phaser 4 | Referência técnica; comparar versões e licença antes de reutilizar código. |
| [Documentação Phaser](https://docs.phaser.io/) | API oficial e comportamento da engine | Fonte primária para implementação. |

## Plano de aplicação ao BandGame

1. Manter a interface DOM acessível e usar Phaser para ambiente, cenas, efeitos e elementos realmente interativos em tempo real.
2. Evoluir os retratos vetoriais para uma biblioteca modular de partes combináveis, evitando seis avatares rígidos e repetidos.
3. Construir um cenário de palco em camadas: estrutura do venue, fundo, rig de iluminação, feixes, partículas, silhuetas e primeiro plano.
4. Criar componentes visuais consistentes para slots, cards de carreira, botões, indicadores, modais e estados vazios.
5. Adicionar feedback sonoro somente após escolher e validar efeitos CC0, com opção de silenciar e respeitando redução de movimento.
6. Usar spritesheets/atlases e carregamento sob demanda quando o volume de arte crescer; não baixar bibliotecas inteiras para usar poucos elementos.

## Assets Kenney recebidos e incorporados

Em 2026-12-02 foram recebidos `kenney_ui-pack.zip` (UI Pack 2.0) e `kenney_input-prompts_1.5.zip` (Input Prompts 1.5A). Os dois arquivos incluem `License.txt` e declaram Creative Commons Zero (CC0), permitindo uso comercial sem obrigação de atribuição.

Uma seleção pequena foi incorporada em `src/ui/KenneyAssets.ts` como PNGs embutidos em data URIs, evitando CDN e dependências externas:

- UI Pack: botão quadrado, botão retangular, moldura, seta, checkbox e checkmark (variante Grey).
- Input Prompts: tecla Enter, mouse e botão esquerdo do mouse.
- Uso ativo: textura no botão de ação dos slots e indicação visual da tecla Enter no formulário de criação de personagem.

O restante dos pacotes permanece como material de origem, não foi copiado integralmente para o repositório. A seleção pode ser ampliada quando novas telas precisarem desses elementos.

## Open Peeps recebidos e incorporados

O arquivo `Flat Assets.zip` foi inspecionado. Ele contém templates completos de busto e peças vetoriais separadas. O pacote compactado não inclui um `License.txt`; a licença CC0 é indicada pela declaração do site oficial Open Peeps, registrada na curadoria acima.

Esta etapa incorpora seis templates de busto como um atlas PNG local em `src/assets/open-peeps-bust-atlas.png` (peep-84, peep-86, peep-101, peep-105, peep-53 e peep-29). O atlas evita requisições externas e é usado no seletor de aparência, na prévia, nos slots e na apresentação do Dia 01.

A biblioteca mantém os 12 presets anteriores e acrescenta um editor modular Open Peeps alimentado localmente por DiceBear. A geração usa a definição de estilo incluída em `@dicebear/styles` e `@dicebear/core`, sem depender da API HTTP pública. O editor expõe cabeça/cabelo, expressão, pelos faciais, acessórios e cores de pele, roupa e fundo. A aparência é gravada como campo opcional no perfil, preservando salvamentos antigos.

## Editor modular Open Peeps

A documentação do estilo Open Peeps no DiceBear enumera 48 variantes de cabeça, 30 expressões, 16 opções de pelos faciais e 8 acessórios. O projeto usa as opções de variante e cor da definição local, não o endpoint HTTP, para manter a geração disponível offline. Referências: [DiceBear Open Peeps](https://www.dicebear.com/styles/open-peeps/) e [DiceBear core options](https://www.dicebear.com/customize/options/).

## Estado desta pesquisa

Os dois pacotes recebidos foram inspecionados e a seleção acima foi incorporada ao branch de trabalho. A licença CC0 foi confirmada nos arquivos `License.txt` dos próprios ZIPs. Não há dependência de download em tempo de execução nem necessidade do CLI `game-dev`.
