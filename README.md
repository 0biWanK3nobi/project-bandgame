# BandGame

Simulador de carreira musical 2D para navegador. O jogador cria um músico, começa sua trajetória sem reconhecimento e constrói uma carreira no mercado musical.

## Estado atual

**Versão 0.1.0 — fundação de interface**

Implementado nesta etapa:
- Menu principal responsivo.
- Três slots locais independentes (A, B e C).
- Criação de personagem com identidade, gênero musical, instrumento, aparência e dificuldade.
- Carregar, substituir e excluir carreiras com confirmação.
- Salvamento local versionado, validação básica e tolerância a dados corrompidos.
- Preferências de acessibilidade: reduzir animações e ampliar interface.
- Cenário atmosférico procedural em Phaser, sem dependência de arte externa.

Ainda não implementado:
- Loop de gameplay e calendário da carreira.
- Sistema de banda, ensaios, composição, gravação e shows.
- Economia, relações, saúde, reputação e progressão.
- Salvamento em nuvem ou sincronização entre dispositivos.
- Áudio e assets artísticos finais.

## Tecnologias

- Phaser 4
- TypeScript
- Vite
- Vitest

## Requisitos

Node.js 22.12+ recomendado e npm.

## Executar localmente

```bash
npm install
npm run dev
```

## Verificações

```bash
npm test
npm run build
```

## Persistência

Os slots são armazenados no `localStorage` do navegador atual, sob a chave `bandgame:save-slots:v1`. Isso é adequado para a primeira versão offline/local, mas não é backup nem sincronização na nuvem. Limpar os dados do navegador pode apagar as carreiras. Uma futura camada de backend deverá preservar o contrato de dados e introduzir contas, sincronização e resolução de conflitos.

## Referências técnicas consultadas

- [Phaser documentation](https://www.phaser.io/oss/docs)
- [vite-phaser-ts-starter](https://github.com/ubershmekel/vite-phaser-ts-starter) — referência de estrutura e fluxo de desenvolvimento; licença MIT.
- [Phasercraft](https://github.com/chriskinch/phasercraft) — referência de UX para seleção de personagem e múltiplos slots.
- [Phaser 4 GameDev save/load patterns](https://github.com/Yakoub-ai/phaser4-gamedev) — referência conceitual para persistência versionada.

O código de aplicação do BandGame foi escrito para este projeto. Os repositórios acima foram consultados como referências; não foram copiados arquivos de implementação desses projetos.
