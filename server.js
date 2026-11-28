const express = require('express');
const fs = require('fs');
const path = require('path');

const app = express();
const PORT = process.env.PORT || 3000;
const DATA_FILE = path.join(__dirname, 'weapons.json');

const MAX_CALIBER_MM = 1000;
const MAX_WEAPON_MASS_KG = 10000000;
const MAX_PROJECTILE_MASS_KG = 10000;

app.use(express.json({ limit: '10mb' }));
app.use(express.static(path.join(__dirname, 'public')));

const DEFAULT_WEAPONS = [
  {
    id: 'default-1',
    name: 'Царь-пушка',
    image: 'Tsar_Cannon.png',
    caliber: '890 мм',
    weaponMass: '39 314,4 кг',
    projectileMass: '819 кг',
    author: null,
    isDefault: true
  },
  {
    id: 'default-2',
    name: 'Револьвер Рышарда Тобиса',
    image: '28mm_Revolver.png',
    caliber: '28 мм',
    weaponMass: '44,9 кг',
    projectileMass: '138 г',
    author: null,
    isDefault: true
  },
  {
    id: 'default-3',
    name: 'Винтовка Big Ernie',
    image: 'Biggest_Rifle.png',
    caliber: '140 мм',
    weaponMass: '1 814,4 кг',
    projectileMass: '66 кг',
    author: null,
    isDefault: true
  }
];

function parseNumericValue(input) {
  if (typeof input !== 'string' && typeof input !== 'number') return NaN;
  const cleaned = String(input)
    .replace(/\s+/g, '')
    .replace(',', '.');
  const match = cleaned.match(/-?\d+(\.\d+)?/);
  if (!match) return NaN;
  return parseFloat(match[0]);
}

function validateLimits(caliber, weaponMass, projectileMass) {
  const calNum = parseNumericValue(caliber);
  const wMassNum = parseNumericValue(weaponMass);
  const pMassNum = parseNumericValue(projectileMass);

  if (!Number.isFinite(calNum) || calNum <= 0) {
    return 'Укажи корректное числовое значение калибра (больше 0).';
  }
  if (calNum > MAX_CALIBER_MM) {
    return `Калибр не может превышать ${MAX_CALIBER_MM} мм.`;
  }

  if (!Number.isFinite(wMassNum) || wMassNum <= 0) {
    return 'Укажи корректное числовое значение массы оружия (больше 0).';
  }
  if (wMassNum > MAX_WEAPON_MASS_KG) {
    return `Масса оружия не может превышать ${MAX_WEAPON_MASS_KG} кг.`;
  }

  if (!Number.isFinite(pMassNum) || pMassNum <= 0) {
    return 'Укажи корректное числовое значение массы снаряда (больше 0).';
  }
  if (pMassNum > MAX_PROJECTILE_MASS_KG) {
    return `Масса снаряда не может превышать ${MAX_PROJECTILE_MASS_KG} кг.`;
  }

  return null;
}

function loadCustomWeapons() {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf8');
      return JSON.parse(raw);
    }
  } catch (err) {
    console.error('Ошибка чтения weapons.json:', err);
  }
  return [];
}

function saveCustomWeapons(weapons) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(weapons, null, 2), 'utf8');
  } catch (err) {
    console.error('Ошибка записи weapons.json:', err);
  }
}

app.get('/api/weapons', (req, res) => {
  const customWeapons = loadCustomWeapons();
  res.json([...DEFAULT_WEAPONS, ...customWeapons]);
});

app.post('/api/weapons', (req, res) => {
  const { name, caliber, weaponMass, projectileMass, author, image } = req.body;

  if (!name || !caliber || !weaponMass || !projectileMass) {
    return res.status(400).json({ error: 'Заполни название, калибр, массу оружия и массу снаряда!' });
  }

  const limitError = validateLimits(caliber, weaponMass, projectileMass);
  if (limitError) {
    return res.status(400).json({ error: limitError });
  }

  const cleanAuthor = typeof author === 'string' && author.trim().length > 0
    ? author.trim().slice(0, 32)
    : '';

  const newWeapon = {
    id: 'custom-' + Date.now(),
    name: String(name).trim().slice(0, 60),
    image: typeof image === 'string' && image.startsWith('data:image/') ? image : '',
    caliber: String(caliber).trim().slice(0, 30),
    weaponMass: String(weaponMass).trim().slice(0, 30),
    projectileMass: String(projectileMass).trim().slice(0, 30),
    author: cleanAuthor,
    isDefault: false
  };

  const customWeapons = loadCustomWeapons();
  customWeapons.push(newWeapon);
  saveCustomWeapons(customWeapons);

  res.status(201).json(newWeapon);
});

app.listen(PORT, () => {
  console.log(`Сервер запущен на порту ${PORT}`);
});