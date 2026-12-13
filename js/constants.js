(function (global) {
  'use strict';

  const DoceTurno = (global.DoceTurno = global.DoceTurno || {});

  DoceTurno.CONSTANTS = {
    CANVAS_WIDTH: 1280,
    CANVAS_HEIGHT: 720,
    WORLD_WIDTH: 1920,
    WORLD_HEIGHT: 1120,
    SHIFT_DURATION_REAL_SEC: 260, // 4m20s reais = 07:00 às 20:00 (13h de funcionamento)
    SHIFT_START_HOUR: 7,
    SHIFT_END_HOUR: 20,
    MAX_STAFF_WORK_HOURS: 8, // 8h de trabalho + 1h de almoço = janela de 9h

    SHIFTS: {
      morning: {
        id: 'morning',
        label: 'Manhã (07:00–16:00)',
        short: '07h–16h',
        startHour: 7,
        endHour: 16,
        lunchOptions: [11, 12, 13],
        defaultLunch: 11
      },
      mid: {
        id: 'mid',
        label: 'Intermediário (09:00–18:00)',
        short: '09h–18h',
        startHour: 9,
        endHour: 18,
        lunchOptions: [12, 13, 14],
        defaultLunch: 13
      },
      evening: {
        id: 'evening',
        label: 'Tarde/Noite (11:00–20:00)',
        short: '11h–20h',
        startHour: 11,
        endHour: 20,
        lunchOptions: [14, 15, 16],
        defaultLunch: 15
      }
    },
    STARTING_MONEY: 500,
    STARTING_REPUTATION: 52,
    DAILY_FIXED_OVERHEAD: 40, // Aluguel, luz e água diários
    OVERHEAD_PER_EXTRA_STAFF: 5,
    MARKET_URGENT_MARKUP: 1.15, // +15% taxa de compra emergencial no mercado
    MARKET_BASE_DURATION_SEC: 11, // Tempo fora no mercado (Estoquista vai mais rápido)
    MAX_STAFF: 6,
    SAVE_KEY: 'doce_turno_save_v1',

    ROLES: {
      allrounder: {
        id: 'allrounder',
        label: 'Multifuncional',
        short: 'Multi',
        color: '#b484e8',
        apron: '#8d5ec2',
        desc: 'Atua em todos os setores com eficiência moderada (85%).'
      },
      waiter: {
        id: 'waiter',
        label: 'Atendente / Salão',
        short: 'Salão',
        color: '#e8b06b',
        apron: '#d18e3b',
        desc: 'Especialista no salão (+12% vel). Anota pedidos, entrega pratos e limpa mesas.'
      },
      baker: {
        id: 'baker',
        label: 'Confeiteiro',
        short: 'Cozinha',
        color: '#e87a5d',
        apron: '#d45a3d',
        desc: 'Especialista na cozinha (+12% vel). Prepara bebidas e doces artesanais.'
      },
      cashier: {
        id: 'cashier',
        label: 'Operador de Caixa',
        short: 'Caixa',
        color: '#5ec28c',
        apron: '#3a9b67',
        desc: 'Especialista no caixa (+12% vel). Processa pagamentos rapidamente.'
      },
      stocker: {
        id: 'stocker',
        label: 'Estoquista',
        short: 'Estoque',
        color: '#65b5e8',
        apron: '#3b8ec4',
        desc: 'Especialista em estoque (+12% vel) e 40% mais rápido nas idas ao mercado.'
      }
    },

    INGREDIENTS: {
      coffee: {
        id: 'coffee',
        name: 'Grãos de Café',
        icon: '☕',
        cost: 2,
        packSize: 5,
        benchMax: 8,
        color: '#6f4e37'
      },
      flour: {
        id: 'flour',
        name: 'Farinha & Massa',
        icon: '🌾',
        cost: 2,
        packSize: 5,
        benchMax: 8,
        color: '#f2e1c1'
      },
      sugar: {
        id: 'sugar',
        name: 'Açúcar & Glacê',
        icon: '🧁',
        cost: 2,
        packSize: 5,
        benchMax: 8,
        color: '#ffd1dc'
      },
      egg: {
        id: 'egg',
        name: 'Ovos Caipiras',
        icon: '🥚',
        cost: 2,
        packSize: 5,
        benchMax: 8,
        color: '#f6e7cb'
      },
      butter: {
        id: 'butter',
        name: 'Manteiga Francesa',
        icon: '🧈',
        cost: 3,
        packSize: 5,
        benchMax: 8,
        color: '#f7d774'
      },
      cream: {
        id: 'cream',
        name: 'Creme Artesanal',
        icon: '🥛',
        cost: 3,
        packSize: 5,
        benchMax: 8,
        color: '#fff8e7'
      },
      chocolate: {
        id: 'chocolate',
        name: 'Chocolate Belga',
        icon: '🍫',
        cost: 4,
        packSize: 5,
        benchMax: 8,
        color: '#5c3317'
      },
      strawberry: {
        id: 'strawberry',
        name: 'Morangos Frescos',
        icon: '🍓',
        cost: 4,
        packSize: 5,
        benchMax: 8,
        color: '#e63946'
      },
      vanilla: {
        id: 'vanilla',
        name: 'Baunilha Bourbon',
        icon: '🌼',
        cost: 4,
        packSize: 5,
        benchMax: 8,
        color: '#f5e6a8'
      },
      pistachio: {
        id: 'pistachio',
        name: 'Pistache Torrado',
        icon: '🥜',
        cost: 5,
        packSize: 5,
        benchMax: 8,
        color: '#93c572'
      }
    },

    RECIPES: {
      espresso: {
        id: 'espresso',
        name: 'Café Expresso',
        short: 'Expresso',
        basePrice: 15,
        complexity: 1,
        ingredients: ['coffee'],
        steps: [
          { stationType: 'espresso', label: 'Extrair Café', duration: 4.5, ingredient: 'coffee' }
        ],
        color: '#6f4e37',
        accent: '#d9a066'
      },
      cappuccino: {
        id: 'cappuccino',
        name: 'Cappuccino Cremoso',
        short: 'Cappuccino',
        basePrice: 24,
        complexity: 2,
        ingredients: ['coffee', 'cream'],
        steps: [
          { stationType: 'espresso', label: 'Extrair Café', duration: 4.2, ingredient: 'coffee' },
          { stationType: 'assembly', label: 'Vaporizar Creme', duration: 4.2, ingredient: 'cream' }
        ],
        color: '#a47148',
        accent: '#f3e5d8'
      },
      cupcake: {
        id: 'cupcake',
        name: 'Cupcake Artesanal',
        short: 'Cupcake',
        basePrice: 25,
        complexity: 2,
        ingredients: ['egg', 'sugar'],
        steps: [
          { stationType: 'mixer', label: 'Bater Massa', duration: 5.2, ingredient: 'egg' },
          { stationType: 'assembly', label: 'Cobertura', duration: 4.6, ingredient: 'sugar' }
        ],
        color: '#f78fb3',
        accent: '#f5cd79'
      },
      brownie: {
        id: 'brownie',
        name: 'Brownie Belga',
        short: 'Brownie',
        basePrice: 30,
        complexity: 2,
        ingredients: ['chocolate', 'egg'],
        steps: [
          { stationType: 'mixer', label: 'Misturar Cacau', duration: 4.4, ingredient: 'chocolate' },
          { stationType: 'oven', label: 'Assar Brownie', duration: 4.8, ingredient: 'egg' }
        ],
        color: '#4e2a1e',
        accent: '#a47148'
      },
      croissant: {
        id: 'croissant',
        name: 'Croissant Folhado',
        short: 'Croissant',
        basePrice: 32,
        complexity: 2,
        ingredients: ['butter', 'chocolate'],
        steps: [
          { stationType: 'assembly', label: 'Folhar Manteiga', duration: 4.2, ingredient: 'butter' },
          { stationType: 'oven', label: 'Dourar no Forno', duration: 5.0, ingredient: 'chocolate' }
        ],
        color: '#d99b52',
        accent: '#6b3e26'
      },
      pudding: {
        id: 'pudding',
        name: 'Pudim de Baunilha',
        short: 'Pudim',
        basePrice: 31,
        complexity: 2,
        ingredients: ['vanilla', 'egg'],
        steps: [
          { stationType: 'mixer', label: 'Creme de Baunilha', duration: 4.3, ingredient: 'vanilla' },
          { stationType: 'oven', label: 'Banho-Maria', duration: 5.0, ingredient: 'egg' }
        ],
        color: '#f5cd79',
        accent: '#b86b24'
      },
      tart: {
        id: 'tart',
        name: 'Torta de Morango',
        short: 'Torta',
        basePrice: 44,
        complexity: 3,
        ingredients: ['flour', 'strawberry', 'butter'],
        steps: [
          { stationType: 'mixer', label: 'Preparar Base', duration: 4.4, ingredient: 'flour' },
          { stationType: 'assembly', label: 'Rechear Morango', duration: 4.4, ingredient: 'strawberry' },
          { stationType: 'oven', label: 'Assar no Forno', duration: 5.4, ingredient: 'butter' }
        ],
        color: '#e55039',
        accent: '#fad390'
      },
      cheesecake: {
        id: 'cheesecake',
        name: 'Cheesecake Real',
        short: 'Cheesecake',
        basePrice: 48,
        complexity: 3,
        ingredients: ['cream', 'vanilla', 'strawberry'],
        steps: [
          { stationType: 'mixer', label: 'Creme de Queijo', duration: 4.5, ingredient: 'cream' },
          { stationType: 'oven', label: 'Assar Suave', duration: 5.2, ingredient: 'vanilla' },
          { stationType: 'assembly', label: 'Calda de Frutas', duration: 4.2, ingredient: 'strawberry' }
        ],
        color: '#fff1d6',
        accent: '#d63031'
      },
      macaron: {
        id: 'macaron',
        name: 'Macaron de Pistache',
        short: 'Macaron',
        basePrice: 52,
        complexity: 3,
        ingredients: ['pistachio', 'sugar', 'cream'],
        steps: [
          { stationType: 'mixer', label: 'Merengue Pistache', duration: 4.5, ingredient: 'pistachio' },
          { stationType: 'oven', label: 'Assar Conchas', duration: 5.0, ingredient: 'sugar' },
          { stationType: 'assembly', label: 'Rechear Ganache', duration: 4.2, ingredient: 'cream' }
        ],
        color: '#93c572',
        accent: '#f7f1e3'
      }
    },

    HAIR_COLORS: ['#2c1b18', '#5c3a21', '#a65e2e', '#d4a359', '#4a2c40', '#1f2937'],
    SKIN_COLORS: ['#f6d5b8', '#e5b896', '#c68d64', '#8d5524', '#f2c6a0'],

    STAFF_FIRST_NAMES: [
      'Clara', 'Lucas', 'Marina', 'Pedro', 'Sofia', 'Rafael',
      'Beatriz', 'Thiago', 'Helena', 'Gabriel', 'Lívia', 'Matheus',
      'Camila', 'Bruno', 'Isabela', 'Diego', 'Laura', 'Vitor'
    ],

    CUSTOMER_NAMES: [
      'Ana', 'Carlos', 'Juliana', 'Roberto', 'Patrícia', 'Fernando',
      'Amanda', 'Marcos', 'Fernanda', 'Gustavo', 'Renata', 'André',
      'Tatiane', 'Eduardo', 'Bianca', 'Sérgio', 'Letícia', 'Caio'
    ]
  };

  DoceTurno.formatMoney = function (val) {
    const n = Number(val) || 0;
    const sign = n < 0 ? '-' : '';
    return sign + 'R$ ' + Math.abs(n).toFixed(2).replace('.', ',');
  };

  DoceTurno.clamp = function (v, min, max) {
    return Math.max(min, Math.min(max, v));
  };

  DoceTurno.dist = function (x1, y1, x2, y2) {
    return Math.hypot(x2 - x1, y2 - y1);
  };
})(window);
