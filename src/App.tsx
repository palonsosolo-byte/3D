import { useState, useEffect, useCallback } from 'react';

interface Settings {
  spoolPrice: number;
  spoolGrams: number;
  watts: number;
  tariff: number;
  rate: number;
}

interface OrderParams {
  grams: number;
  printHours: number;
  printMinutes: number;
  workHours: number;
}

const STORAGE_KEY = 'print3d-settings-v1';

const defaultSettings: Settings = {
  spoolPrice: 1200,
  spoolGrams: 1000,
  watts: 150,
  tariff: 6,
  rate: 600,
};

const defaultOrder: OrderParams = {
  grams: 80,
  printHours: 5,
  printMinutes: 0,
  workHours: 1.5,
};

function loadSettings(): Settings {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      return { ...defaultSettings, ...parsed };
    }
  } catch {}
  return defaultSettings;
}

function saveSettings(settings: Settings) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {}
}

const money = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
});

export default function App() {
  const [settings, setSettings] = useState<Settings>(loadSettings);
  const [order, setOrder] = useState<OrderParams>(defaultOrder);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [result, setResult] = useState<{
    plastic: string;
    energy: string;
    work: string;
    total: string;
    notice: string;
  }>({
    plastic: '—',
    energy: '—',
    work: '—',
    total: '—',
    notice: '',
  });

  const calculate = useCallback(() => {
    const { grams, printHours, printMinutes, workHours } = order;
    const { spoolPrice, spoolGrams, watts, tariff, rate } = settings;

    if (
      !Number.isFinite(grams) ||
      !Number.isFinite(printHours) ||
      !Number.isFinite(printMinutes) ||
      !Number.isFinite(workHours) ||
      !Number.isFinite(spoolPrice) ||
      !Number.isFinite(spoolGrams) ||
      !Number.isFinite(watts) ||
      !Number.isFinite(tariff) ||
      !Number.isFinite(rate)
    ) {
      setResult({
        plastic: '—',
        energy: '—',
        work: '—',
        total: '—',
        notice: 'Заполни все поля числами не меньше нуля.',
      });
      return;
    }

    if (spoolGrams <= 0) {
      setResult({
        plastic: '—',
        energy: '—',
        work: '—',
        total: '—',
        notice: 'Укажи массу пластика в катушке больше нуля.',
      });
      return;
    }

    const totalPrintHours = printHours + printMinutes / 60;
    const kopecks = (rubles: number) => Math.round(rubles * 100);
    const parts = [
      kopecks((spoolPrice / spoolGrams) * grams),
      kopecks((watts / 1000) * totalPrintHours * tariff),
      kopecks(workHours * rate),
    ];
    const values = [...parts, parts.reduce((sum, part) => sum + part, 0)];

    if (!values.every(Number.isSafeInteger)) {
      setResult({
        plastic: '—',
        energy: '—',
        work: '—',
        total: '—',
        notice: 'Значения слишком большие. Проверь введённые числа.',
      });
      return;
    }

    setResult({
      plastic: money.format(values[0] / 100),
      energy: money.format(values[1] / 100),
      work: money.format(values[2] / 100),
      total: money.format(values[3] / 100),
      notice: '',
    });
  }, [order, settings]);

  useEffect(() => {
    calculate();
  }, [calculate]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  const handleOrderChange = (field: keyof OrderParams, value: string) => {
    setOrder((prev) => ({ ...prev, [field]: parseFloat(value) || 0 }));
  };

  const handleSettingsChange = (field: keyof Settings, value: string) => {
    setSettings((prev) => ({ ...prev, [field]: parseFloat(value) || 0 }));
  };

  return (
    <div className="app-container">
      <header className="app-header">
        <h1>🖨️ Калькулятор 3D-печати</h1>
      </header>

      <main className="app-main">
        {/* Параметры заказа */}
        <section className="card">
          <h2>Параметры заказа</h2>
          <label className="field">
            <span>Пластик с поддержками, г</span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={order.grams}
              onChange={(e) => handleOrderChange('grams', e.target.value)}
            />
          </label>
          <div className="time-row">
            <label className="field time-field">
              <span>Время печати, ч</span>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                step="1"
                value={order.printHours}
                onChange={(e) => handleOrderChange('printHours', e.target.value)}
              />
            </label>
            <label className="field time-field">
              <span>Время печати, мин</span>
              <input
                type="number"
                inputMode="numeric"
                min="0"
                max="59"
                step="1"
                value={order.printMinutes}
                onChange={(e) => handleOrderChange('printMinutes', e.target.value)}
              />
            </label>
          </div>
          <label className="field">
            <span>Время моделирования, ч</span>
            <input
              type="number"
              inputMode="decimal"
              min="0"
              step="any"
              value={order.workHours}
              onChange={(e) => handleOrderChange('workHours', e.target.value)}
            />
          </label>
          <p className="hint">💡 Укажи часы и минуты отдельно. Если модель уже готова — поставь 0 в моделировании.</p>
        </section>

        {/* Настройки */}
        <section className="card settings-card">
          <button
            className="settings-toggle"
            onClick={() => setSettingsOpen(!settingsOpen)}
            aria-expanded={settingsOpen}
          >
            <span>⚙️ Катушка, принтер и тарифы</span>
            <span className={`chevron ${settingsOpen ? 'open' : ''}`}>▾</span>
          </button>
          {settingsOpen && (
            <div className="settings-body">
              <label className="field">
                <span>Цена катушки, ₽</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={settings.spoolPrice}
                  onChange={(e) => handleSettingsChange('spoolPrice', e.target.value)}
                />
              </label>
              <label className="field">
                <span>Масса пластика в катушке, г</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0.01"
                  step="any"
                  value={settings.spoolGrams}
                  onChange={(e) => handleSettingsChange('spoolGrams', e.target.value)}
                />
              </label>
              <label className="field">
                <span>Мощность принтера, Вт</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={settings.watts}
                  onChange={(e) => handleSettingsChange('watts', e.target.value)}
                />
              </label>
              <label className="field">
                <span>Тариф, ₽ за кВт·ч</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={settings.tariff}
                  onChange={(e) => handleSettingsChange('tariff', e.target.value)}
                />
              </label>
              <label className="field">
                <span>Ставка за моделирование, ₽/ч</span>
                <input
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="any"
                  value={settings.rate}
                  onChange={(e) => handleSettingsChange('rate', e.target.value)}
                />
              </label>
            </div>
          )}
        </section>

        {/* Результат */}
        <section className="card result-card">
          <h2>📊 Расчёт стоимости</h2>
          <dl className="result-list">
            <div className="result-row">
              <dt>Пластик</dt>
              <dd>{result.plastic}</dd>
            </div>
            <div className="result-row">
              <dt>Электричество</dt>
              <dd>{result.energy}</dd>
            </div>
            <div className="result-row">
              <dt>Моделирование</dt>
              <dd>{result.work}</dd>
            </div>
            <div className="result-row total-row">
              <dt>Итого</dt>
              <dd>{result.total}</dd>
            </div>
          </dl>
          {result.notice && <p className="notice" role="status">{result.notice}</p>}
        </section>
      </main>
    </div>
  );
}
