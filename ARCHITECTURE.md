# Arquitetura

Site estático, sem backend, sem dependências em tempo de execução, módulos ES.

```text
config/        identidade do polo e pacote de normas
data/          todo o conteúdo (JSON)          schemas/  contratos    templates/  modelos
js/core/       casca comum: config, navegação, glossário, links seguros
gridmaster/
  engine/      cálculo puro, sem DOM (solar, missões, expressões, recibo, SHA-256)
  app/         interface
mutiroes/ acs/ biblioteca/   uma página e um script cada
palavra-e-fe/  app independente, com service worker próprio
admin.html     painel offline que edita transparencia.json e comunidade.json
scripts/       calibrador e validador           tests/   paridade e segurança
```

## Fluxo

`data/*.json` → script da página → DOM por `textContent`. Conteúdo novo é registro JSON, não HTML.

## Decisões

- **Missões em JSON** com avaliador aritmético próprio; nunca `eval`.
- **Recibo** `GM-XXXX-XXXX|1|missão|semente|resultado|erros|nonce`. O código é o SHA-256 do restante. O Radar precisa da linha inteira, porque o código curto sozinho não carrega informação. Não é prova anticola.
- **Mutirões** mantêm o formato escrito pelo `JornadaEngine.gs`. `version` é opcional, pois o script atual não a grava.
- **Offline**: rede primeiro, cache como reserva. Mude o nome `CACHE` em `sw.js` a cada versão e inclua arquivos novos na lista.
- **White-label**: o JSON troca nome, cores, links e módulos em tempo de execução. `<title>`, descrição e manifest iniciais continuam estáticos (afeta prévias em redes sociais).
- **i18n**: normas e aviso vivem em `config/packs/`. Os textos de interface ainda estão no código (ver HACKATHON, desafio 4).
