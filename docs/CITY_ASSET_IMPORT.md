# Importação de assets urbanos Kenney

Este procedimento prepara os pacotes para a futura migração do mapa da carreira para Tilemaps do Phaser 4. Ele baixa os arquivos uma única vez, valida o SHA-256 antes de extrair e mantém cada pacote em seu próprio diretório para evitar colisões de nomes.

## Pacotes incluídos no importador

| Pacote | Uso previsto | Grade | Licença |
|---|---|---:|---|
| [Tiny Town](https://kenney.nl/assets/tiny-town) | Transições residenciais, vegetação, cercas e ruas secundárias | 16×16 | CC0 1.0 |
| [RPG Urban Pack](https://kenney.nl/assets/rpg-urban-pack) | Ruas urbanas, edifícios, veículos e detalhes de cidade | 16×16 | CC0 1.0 |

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

## Tiny City

[Tiny City](https://kenney.nl/assets/tiny-city) continua sendo a primeira opção para a base urbana compacta: 130+ sprites, tilemaps e grade 16×16, sob CC0. O pacote ainda não foi incluído no importador porque o espelho utilizado não publica esse ZIP. Não substituímos a fonte oficial por um download de procedência incerta.

## Próxima integração no Phaser

Após os PNGs serem importados, a implementação deverá:

1. Selecionar um tilesheet coerente, sem misturar perspectivas ou paletas incompatíveis.
2. Criar um mapa ortogonal Tiled JSON e separar terreno, vias, edifícios, vegetação e objetos.
3. Carregar o JSON e os tilesets localmente pelo Loader do Phaser 4.
4. Usar layers com culling, limites de câmera e zoom responsivo.
5. Manter os pontos de interesse e a progressão da carreira ligados aos dados do jogo, não a posições arbitrárias da interface.

**Estado:** importador e proveniência documentados; os arquivos PNG ainda não foram baixados nem adicionados ao Git por esta alteração.
