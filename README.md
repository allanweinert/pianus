# 🎹 Pianus

Editor visual de partituras para piano com teclado virtual interativo.

## ✨ Funcionalidades

- **Partitura grand-staff** — clave de Sol e clave de Fá em sistemas de 4 compassos
- **Teclado virtual** — clique nas teclas para inserir notas; extensão ajustável por oitava
- **Figuras rítmicas completas** — semibreve, mínima, semínima, colcheia, semicolcheia, fusa e todas as pontuadas
- **Pausas** — inserção manual com a duração ativa
- **Compassos** — 4/4, 3/4, 2/4 e 6/8
- **Anotações musicais** — pedais, dedilhado, indicação de mão, 8va/8vb, ligaduras, arpejo, trêmolo e glissando
- **Reprodução** — playback com controle de BPM
- **Reconhecimento de voz** — dite as notas em português (ex: *"Dó 4"*, *"Sol sustenido 3"*)
- **Gerenciamento de partituras** — salvar, abrir, renomear e excluir via localStorage
- **Export / Import JSON** — compartilhe suas partituras como arquivo
- **Auto-save** — salva automaticamente após cada alteração

## 🚀 Como usar localmente

### Pré-requisitos
- [Node.js 18+](https://nodejs.org)

### Instalação
```bash
git clone https://github.com/allanweinert/pianus.git
cd pianus
npm install
npm run dev
```

Acesse **http://localhost:5500** no navegador.

## 🗂️ Estrutura do projeto

```
pianus/
├── index.html          # Estrutura HTML
├── css/
│   └── style.css       # Estilos
├── js/
│   ├── constants.js    # Constantes de duração, notas e teclado
│   ├── state.js        # Estado global da aplicação
│   ├── audio.js        # Síntese de som (Web Audio API)
│   ├── ui.js           # Modal, toast e menus
│   ├── score.js        # Renderização da partitura (VexFlow)
│   ├── editor.js       # Inserção e edição de notas
│   ├── piano.js        # Teclado virtual
│   ├── playback.js     # Reprodução da partitura
│   ├── speech.js       # Reconhecimento de voz
│   ├── file.js         # Gerenciamento de arquivos
│   └── app.js          # Bootstrap e listeners globais
├── icons/
│   └── icon.svg
├── manifest.json
└── sw.js
```

## 🛠️ Tecnologias

| Tecnologia | Uso |
|---|---|
| [VexFlow 4.2.2](https://www.vexflow.com/) | Renderização de partituras em SVG |
| Web Audio API | Síntese de piano em tempo real |
| Web Speech API | Reconhecimento de voz em pt-BR |
| localStorage | Persistência local das partituras |

## 📝 Licença

MIT
