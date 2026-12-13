# 🧁 Doce Turno — Simulador 2D de Gestão de Confeitaria Artesanal

**Doce Turno** é um jogo web 2D de simulação, gestão de tempo e estratégia construído inteiramente com **HTML5 Canvas, CSS3 e JavaScript puro (ES6+)** — sem dependências externas, sem etapa de build e com gráficos vetoriais/procedurais renderizados diretamente no navegador.

---

## ✨ Principais Recursos

- **Loop Completo de Gestão Diária (`07:00` às `20:00`):**
  - **Pré-Expediente (Manhã):** Previsão do calendário anual, compra de insumos, RH (contratação/demissão), configuração da escala de turnos, almoço, folgas e férias, além do ajuste do número de mesas (1 a 6).
  - **Expediente em Tempo Real:** Atendimento, anotação de pedidos, produção em etapas, entregas, pagamentos no caixa, limpeza de mesas e compras emergenciais no mercado.
  - **Pós-Expediente (Fechamento):** Balanço financeiro detalhado (vendas, gorjetas, insumos, salários, bônus de desempenho e custos fixos), variação de reputação e evolução/regressão de XP da equipe.
- **Controle Híbrido (IA + Possessão Direta):**
  - Cada funcionário possui uma máquina de estados (FSM) autônoma focada no seu setor contratado (com penalidade de eficiência ao atuar fora da função).
  - Assuma o controle direto de qualquer funcionário a qualquer momento para resolver gargalos e acionar o **Turbo QTE** na zona dourada das estações.
- **Estabelecimento Amplo (`1920 × 1120`) com Câmera Dinâmica:**
  - Arquitetura 2.5D/3D estilizada com texturas procedurais (madeira, porcelanato, mármore Carrara, calçada), iluminação por horário do dia, efeitos climáticos e 3 modos de câmera (*Automática*, *Aproximada* e *Panorâmica*).
- **Cardápio Artesanal Rico:**
  - **9 receitas** em múltiplas etapas (*Café Expresso, Cappuccino Cremoso, Cupcake Artesanal, Brownie Belga, Croissant Folhado, Pudim de Baunilha, Torta de Morango, Cheesecake Real e Macaron de Pistache*) e **10 ingredientes**.
- **Gestão Trabalhista Realista:**
  - Jornada máxima de **8h/dia + 1h de almoço**, **folga semanal (DSR)** configurável e **férias remuneradas** (3 dias a cada 30 dias trabalhados), com painel visual de cobertura hora a hora.
- **Progressão, Regressão e Árvore de Habilidades:**
  - 3 ramos por funcionário (*Agilidade*, *Técnica & Qualidade*, *Multifunção & Foco*), salários dinâmicos conforme nível/desempenho e salvamento automático no `localStorage`.

---

## 🚀 Como Executar

O projeto não requer instalação de pacotes nem servidor obrigatório.

### Opção 1 — Abrir diretamente no navegador (Mais rápida)
1. Clone o repositório:
   ```bash
   git clone https://github.com/SEU-USUARIO/doce-turno.git
   cd doce-turno
   ```
2. Abra o arquivo `index.html` diretamente no seu navegador (Chrome, Edge, Firefox ou Safari).

### Opção 2 — Rodar com servidor local (Opcional)
Se preferir servir via HTTP local:

```bash
# Usando Python 3
python -m http.server 8000

# Ou usando Node.js
npx serve .
```

Depois acesse `http://localhost:8000` no navegador.

---

## 🎮 Controles

| Tecla / Ação | Função |
| --- | --- |
| `1` a `6` ou **Clique no funcionário** | Assumir / soltar controle manual |
| `W A S D` ou **Setas** | Movimentar o funcionário controlado |
| `Espaço` ou `E` | Interagir com estações / acionar **Turbo QTE** |
| `ESC` | Devolver controle à IA / fechar modais |
| `C` | Alternar modo de câmera (*Auto / Perto / Mapa*) |
| `P` | Pausar / retomar o expediente |

---

## 📁 Estrutura do Projeto

```text
.
├── index.html             # Estrutura da interface, HUD e modais
├── styles.css             # Estilo visual (tema patisserie artesanal)
├── js/
│   ├── constants.js       # Receitas, ingredientes, setores, turnos e economia
│   ├── audio.js           # Efeitos sonoros sintetizados via Web Audio API
│   ├── calendarSystem.js  # Calendário de 365 dias, fins de semana, feriados e clima
│   ├── skillTreeSystem.js # Árvore de habilidades, XP e regressão dinâmica
│   ├── mapStations.js     # Mapa 1920x1120, setores, 6 mesas e estações
│   ├── entities.js        # IA (FSM), controle manual, turnos, almoço e clientes
│   ├── renderer.js        # Renderizador Canvas 2D com texturas procedurais e câmera
│   ├── uiManager.js       # HUD, Pré-Expediente, Escala, Mercado e Fechamento
│   ├── gameLoop.js        # Loop principal, economia, câmera e persistência localStorage
│   └── main.js            # Inicialização e captura de teclado/mouse
├── .gitignore
├── .editorconfig
├── LICENSE
└── README.md
```

---

## 📄 Licença

Este projeto está licenciado sob a licença **MIT** — veja o arquivo [LICENSE](LICENSE) para mais detalhes.
