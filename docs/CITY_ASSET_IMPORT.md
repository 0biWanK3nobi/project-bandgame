# Importação de assets urbanos Kenney

Este procedimento prepara os pacotes para a futura migração do mapa da carreira para Tilemaps do Phaser 4. Ele baixa os arquivos uma única vez, valida o SHA-256 antes de extrair e mantém cada pacote em seu próprio diretório para evitar colisões de nomes.

## Pacotes incluídos no importador

| Pacote | Uso previsto | Grade | Atlas compactado |
|---|---|---:|---:|
| [Tiny Town](https://kenney.nl/assets/tiny-town) | Transições residenciais, vegetação, cercas e ruas secundárias | 16×16 | 192×176 px, 12×11 tiles |
| [RPG Urban Pack](https://kenney.nl/assets/rpg-urban-pack) | Ruas urbanas, edifícios, veículos e detalhes de cidade | 16×16 | 432×288 px, 27×18 tiles |

Ambos os atlases compactados foram inspecionados após a importação automatizada. O arquivo `Tilemap/tilemap_packed.png` de cada pacote é a primeira opção para o tileset no Phaser: os seus pixels formam uma grade exata de 16 px sem o espaçamento presente nas folhas não compactadas. Os previews são apenas imagens de referência, não devem ser carregados como tilesets.

Os ZIPs são obtidos do espelho público [kenney-2d-mirror](https://github.com/bill2432/kenney-2d-mirror), que declara CC0 1.0 e publica os hashes no seu manifesto. As páginas oficiais de Kenney permanecem como fonte primária dos pacotes. O importador fixa os hashes conhecidos para detectar substituições ou downloads corrompidos.

- Tiny Town SHA-256: `9768692dccff1d706408a5aedd6ca4f6cd1409506cbc84cb2f862919764be977`
- RPG Urban Pack SHA-256: `4541d89d639fc7d1e905dd925e55b1c4977a41d983516228db1d57173bb9afaf`

## Como importar

Requer Bash, curl, unzip e sha256sum (ou shasum).

```bash
bash scripts/import-kenney-city-assets.sh
```

Destino:

```
public/assets/city/kenney/
├── tiny-town/
└── rpg-urban-pack/
```

O script não usa CDN no jogo, não altera dependências e não modifica o mapa atual. Os PNGs passam a ser assets locais do projeto depois da execução e podem ser versionados no repositório.

## Validação automatizada

O workflow `BandGame CI` agora:
1. Executa testes, auditoria de dependências e build do jogo.
2. Valida a sintaxe do importador.
3. Baixa os dois ZIPs em runner Linux e verifica os hashes.
4. Extrai os pacotes e confirma que há PNGs.
5. Publica os arquivos extraídos no artefato `kenney-city-assets` por 14 dias.

O artefato foi gerado com sucesso no run [#47008803964](https://github.com/0biWanK3nobi/project-bandgame/actions/runs/47008803964). Os atlases foram baixados e inspecionados; ainda não foram adicionados como binários ao histórico Git.

## Tiny City

[Tiny City](https://kenney.nl/assets/tiny-city) continua sendo uma alternativa para a base urbana compacta. O pacote ainda não foi incluído no importador porque o espelho utilizado não publica esse ZIP. Não substituímos a fonte oficial por um download de procedência incerta.

## Próxima integração no Phaser

A integração deverá:

1. Usar o atlas RPG Urban como base visual principal e Tiny Town apenas para transições residenciais/vegetação onde a paleta e a escala combinarem.
2. Criar um mapa ortogonal Tiled JSON e separar terreno, vias, edifícios, vegetação e objetos.
3. Carregar o JSON e os tilesets localmente pelo Loader do Phaser 4.
4. Usar layers com culling, limites de câmera e zoom responsivo.
5. Manter os pontos de interesse e a progressão da carreira ligados aos dados do jogo, não a posições arbitrárias da interface.

**Estado:** pacotes baixados e verificados no CI; atlas inspecionados; binários disponíveis no artefato de CI, mas ainda não versionados no repositório.