# Apartamento da banda

## Escopo da primeira implementação

O apartamento é um hub jogável em Phaser 4, conectado ao slot de carreira ativo. O mapa top-down reúne sala, cozinha, espaço musical, quarto do protagonista, quarto compartilhado, banheiro e estúdio caseiro.

### Controles

- WASD ou setas: movimentar o protagonista.
- E: interagir com o ponto mais próximo.
- Clique/toque: caminhar até um ponto ou destino.
- ESC ou botão no canto superior: retornar à tela da carreira.

### Interações implementadas

- Sala: descansar no sofá e assistir televisão.
- Cozinha: retirar um lanche da geladeira e preparar uma refeição.
- Quarto: dormir e iniciar o próximo dia.
- Estúdio: praticar instrumento e realizar um ensaio.
- Convivência: conversar com dois integrantes genéricos temporários.
- Banheiro: ação de autocuidado.
- Guarda-roupa e escrivaninha: pontos preparados para integração com os sistemas de aparência e agenda.

Energia, fome, humor, sintonia da banda, estoque da geladeira, horário, dia e sessões de prática são salvos junto à carreira. A propriedade apartment é opcional e retrocompatível com salvamentos anteriores.

## Assets

A primeira versão utiliza o pacote Downtown Eats & Nights – 16x16 Top-Down Interior Tileset Free, fornecido pelo usuário. Os sprites selecionados foram incorporados em public/assets/apartment/ e adaptados para o mapa. A licença do pacote permite uso em jogos comerciais, sem exigência de crédito, e proíbe redistribuição isolada do pacote de assets.

## Limitações atuais

- Os dois moradores adicionais são NPCs genéricos temporários; o sistema de elenco da banda ainda não existe.
- Os instrumentos e camas desenhados especificamente para o apartamento são placeholders artísticos próprios, não itens finais.
- Não há ainda compra, posicionamento livre ou reforma de móveis.
- As ações de agenda, aparência e desenvolvimento de habilidades aguardam os sistemas correspondentes da carreira.
- A persistência continua local no navegador, conforme a arquitetura atual de salvamento.


## Equipamentos musicais

O estúdio caseiro utiliza sprites do pacote Music & Instruments fornecido pelo usuário: piano, guitarra elétrica, bateria, microfone, mixer e alto-falante. As estações possuem ações próprias de composição, prática, ensaio, gravação de demo e mixagem. Os efeitos de energia, humor, horário e sintonia são persistidos no save.

**Nota de distribuição:** o ZIP fornecido contém imagens, mas não inclui arquivo de licença. Confirmar os termos de uso antes de distribuir ou comercializar o jogo.
