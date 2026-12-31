# MentoraHub

![CI](https://github.com/rodrigojramosDev/mentorahub/actions/workflows/ci.yml/badge.svg)
![Código: MIT](https://img.shields.io/badge/c%C3%B3digo-MIT-blue)
![Conteúdo: CC BY-SA 4.0](https://img.shields.io/badge/conte%C3%BAdo-CC%20BY--SA%204.0-lightgrey)
![Sem login](https://img.shields.io/badge/login-nenhum-green)

> A técnica edifica a profissão, mas a compaixão revela o propósito.

## Instale em 3 passos

1. **Fork** deste repositório.
2. **Configure** `config/site.config.json`: nome, polo, cores, links e módulos.
3. **Ative o GitHub Pages**: Settings → Pages → *Deploy from a branch* → `main` / `(root)`.

Ao clonar para outro polo, troque também os dados locais de `data/` (mutirões, transparência) e o `404.html` se o repositório tiver outro nome.

## Por onde começar

| Você é | Vá para |
|---|---|
| Estudante | `/gridmaster/` |
| Professor | `/gridmaster/` → Radar da Turma |
| Doador ou parceiro | `/mutiroes/` |
| Agente de Saúde | `/acs/` |
| Desenvolvedor | [ARCHITECTURE.md](ARCHITECTURE.md) · [HACKATHON.md](HACKATHON.md) · [CONTRIBUTING.md](CONTRIBUTING.md) |

## Rodar localmente

```bash
python3 -m http.server 8000   # abra http://localhost:8000
npm test                      # testes e paridade (Node 22)
npm run calibrar              # 500 sementes por missão
pip install jsonschema && npm run validar
```

## Licenças e avisos

Código: [MIT](LICENSE). Conteúdo didático (`data/`, textos): [CC BY-SA 4.0](LICENSE-CONTENT.md).
Nome, marca, imagens e `palavra-e-fe/` **não** estão cobertos. Material educacional e simulado: ver [docs/COMPLIANCE.md](docs/COMPLIANCE.md).
