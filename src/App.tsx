import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Box, Brush, Clock, Layers, Moon, Package, Percent, Plus, Sun, Trash2, Zap } from 'lucide-react';

type Plastic = {
  id: string;
  name: string;
  spoolPrice: number;
  spoolWeight: number;
  usedGrams: number;
};

type Figure = {
  id: string;
  name: string;
  quantity: number;
  plastics: Plastic[];
  watts: number;
  kwhPrice: number;
  printH: number;
  printM: number;
  workH: number;
  workM: number;
  rate: number;
  postH: number;
  postM: number;
  postRate: number;
  postMaterials: number;
};

type Order = {
  name: string;
  items: Figure[];
  markupPercent: number;
  markupAmount: number;
};

type SavedOrder = {
  id: string;
  name: string;
  order: Order;
  total: number;
};

const ORDER_KEY = 'print3d-orders-v2';
const DRAFT_KEY = 'print3d-draft-v2';
const LOCKS_KEY = 'print3d-locks-v2';
const THEME_KEY = 'print3d-theme-v2';

const toNumber = (value: string) => {
  const number = Number(value);
  return Number.isFinite(number) ? Math.max(0, number) : 0;
};

const money = new Intl.NumberFormat('ru-RU', {
  style: 'currency',
  currency: 'RUB',
  maximumFractionDigits: 2,
});

const newPlastic = (id: string): Plastic => ({
  id,
  name: 'PLA',
  spoolPrice: 1200,
  spoolWeight: 1000,
  usedGrams: 80,
});

const newFigure = (id: string, name = 'Фигурка 1'): Figure => ({
  id,
  name,
  quantity: 1,
  plastics: [newPlastic(`${id}-plastic`)],
  watts: 150,
  kwhPrice: 6,
  printH: 5,
  printM: 0,
  workH: 1,
  workM: 30,
  rate: 600,
  postH: 0,
  postM: 30,
  postRate: 300,
  postMaterials: 100,
});

const newOrder = (): Order => ({
  name: 'Новый заказ',
  items: [newFigure('f1')],
  markupPercent: 0,
  markupAmount: 0,
});

function figureCost(figure: Figure) {
  const plastics = figure.plastics.map((plastic) => {
    const pricePerGram = plastic.spoolWeight > 0 ? plastic.spoolPrice / plastic.spoolWeight : 0;
    return {
      cost: pricePerGram * plastic.usedGrams,
      pricePerGram,
    };
  });

  const plastic = plastics.reduce((sum, item) => sum + item.cost, 0);
  const printHours = figure.printH + figure.printM / 60;
  const workHours = figure.workH + figure.workM / 60;
  const postHours = figure.postH + figure.postM / 60;
  const energyKwh = (figure.watts / 1000) * printHours;
  const electricity = energyKwh * figure.kwhPrice;
  const work = workHours * figure.rate;
  const postProcessing = postHours * figure.postRate + figure.postMaterials;

  return {
    plastic,
    plastics,
    electricity,
    energyKwh,
    work,
    postProcessing,
    total: plastic + electricity + work + postProcessing,
  };
}

function orderCost(order: Order) {
  const lines = order.items.map((figure) => {
    const result = figureCost(figure);
    const quantity = Math.max(1, Math.floor(figure.quantity));
    return {
      quantity,
      perFigure: result.total,
      modelWork: result.work,
      total: (result.total - result.work) * quantity + result.work,
    };
  });
  const subtotal = lines.reduce((sum, line) => sum + line.total, 0);
  const markup = subtotal * (order.markupPercent / 100) + order.markupAmount;
  return { lines, subtotal, markup, total: subtotal + markup };
}

function loadSaved(): SavedOrder[] {
  try {
    const value = localStorage.getItem(ORDER_KEY);
    return value ? JSON.parse(value) : [];
  } catch {
    return [];
  }
}

function loadDraft(): Order {
  try {
    const value = localStorage.getItem(DRAFT_KEY);
    if (value) {
      const draft = JSON.parse(value) as Order;
      if (draft.items?.length && draft.name !== undefined) return draft;
    }
  } catch {}
  return newOrder();
}

function loadLocks(): string[] {
  try {
    const value = localStorage.getItem(LOCKS_KEY);
    return value ? JSON.parse(value) : [];
  } catch {
    return [];
  }
}

function loadTheme(): 'light' | 'dark' {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {}
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function Field({
  label,
  unit,
  value,
  onChange,
  hint,
  placeholder,
  lockKey,
  locked,
  onToggleLock,
}: {
  label: string;
  unit?: string;
  value: string | number;
  onChange: (value: string) => void;
  hint?: string;
  placeholder?: string;
  lockKey?: string;
  locked?: boolean;
  onToggleLock?: (key: string) => void;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      <div className="input-wrap">
        <input
          type={typeof value === 'number' ? 'number' : 'text'}
          inputMode={typeof value === 'number' ? 'decimal' : 'text'}
          min={typeof value === 'number' ? 0 : undefined}
          max={typeof value === 'number' && label.includes('минуты') ? 59 : undefined}
          value={value}
          placeholder={placeholder}
          disabled={locked}
          onChange={(event) => onChange(event.target.value)}
        />
        {unit && <b>{unit}</b>}
        {lockKey && onToggleLock && (
          <button
            type="button"
            className={`field-lock ${locked ? 'locked' : ''}`}
            onClick={(event) => {
              event.preventDefault();
              onToggleLock(lockKey);
            }}
            aria-label={locked ? `Разблокировать: ${label}` : `Зафиксировать: ${label}`}
            title={locked ? 'Разблокировать поле' : 'Зафиксировать поле'}
          >
            {locked ? '🔒' : '🔓'}
          </button>
        )}
      </div>
      {hint && <small>{hint}</small>}
    </label>
  );
}

function Section({
  icon: Icon,
  step,
  title,
  subtotal,
  children,
}: {
  icon: typeof Box;
  step?: string;
  title: string;
  subtotal?: number;
  children: ReactNode;
}) {
  return (
    <section className="card calc-section">
      <div className="section-heading">
        <div className="section-title">
          {step && <span className="step">{step}</span>}
          <Icon size={20} />
          <h2>{title}</h2>
        </div>
        {subtotal !== undefined && <strong>{money.format(subtotal)}</strong>}
      </div>
      {children}
    </section>
  );
}

export default function App() {
  const [order, setOrder] = useState<Order>(loadDraft);
  const [activeId, setActiveId] = useState(() => loadDraft().items[0]?.id ?? 'f1');
  const [tab, setTab] = useState<'figures' | 'order' | 'saved'>('figures');
  const [savedOrders, setSavedOrders] = useState<SavedOrder[]>(loadSaved);
  const [lockedKeys, setLockedKeys] = useState<Set<string>>(
    () => new Set(loadLocks()),
  );
  const [theme, setTheme] = useState<'light' | 'dark'>(loadTheme);

  useEffect(() => {
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify(order));
    } catch {}
  }, [order]);

  useEffect(() => {
    try {
      localStorage.setItem(LOCKS_KEY, JSON.stringify([...lockedKeys]));
    } catch {}
  }, [lockedKeys]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    try {
      localStorage.setItem(THEME_KEY, theme);
    } catch {}
  }, [theme]);

  const toggleLock = (key: string) => {
    setLockedKeys((current) => {
      const next = new Set(current);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });
  };

  const cost = useMemo(() => orderCost(order), [order]);
  const activeIndex = Math.max(0, order.items.findIndex((figure) => figure.id === activeId));
  const active = order.items[activeIndex] ?? order.items[0];
  const result = figureCost(active);
  const line = cost.lines[activeIndex] ?? cost.lines[0];

  const updateFigure = (patch: Partial<Figure>) => {
    setOrder((current) => ({
      ...current,
      items: current.items.map((figure) =>
        figure.id === active.id ? { ...figure, ...patch } : figure,
      ),
    }));
  };

  const setFigureField = (key: keyof Figure) => (value: string) => {
    if (key === 'name') {
      updateFigure({ [key]: value } as Partial<Figure>);
      return;
    }

    const number = toNumber(value);
    const limited = key === 'printM' || key === 'workM' || key === 'postM'
      ? Math.min(59, number)
      : number;
    updateFigure({ [key]: limited } as Partial<Figure>);
  };

  const updatePlastic = (id: string, patch: Partial<Plastic>) => {
    updateFigure({
      plastics: active.plastics.map((plastic) =>
        plastic.id === id ? { ...plastic, ...patch } : plastic,
      ),
    });
  };

  const addFigure = () => {
    const id = crypto.randomUUID();
    const next = newFigure(id, `Фигурка ${order.items.length + 1}`);
    setOrder((current) => ({ ...current, items: [...current.items, next] }));
    setActiveId(id);
  };

  const removeFigure = () => {
    if (order.items.length === 1) return;
    const rest = order.items.filter((figure) => figure.id !== active.id);
    setOrder((current) => ({ ...current, items: rest }));
    setActiveId(rest[0].id);
  };

  const saveOrder = () => {
    const saved: SavedOrder = {
      id: crypto.randomUUID(),
      name: order.name,
      order,
      total: cost.total,
    };
    const next = [saved, ...savedOrders];
    setSavedOrders(next);
    localStorage.setItem(ORDER_KEY, JSON.stringify(next));
  };

  const openSaved = (saved: SavedOrder) => {
    setOrder(saved.order);
    setActiveId(saved.order.items[0]?.id ?? 'f1');
    setTab('figures');
  };

  const deleteSaved = (id: string) => {
    const next = savedOrders.filter((saved) => saved.id !== id);
    setSavedOrders(next);
    localStorage.setItem(ORDER_KEY, JSON.stringify(next));
  };

  const rows = [
    ['Пластик', result.plastic],
    ['Электричество', result.electricity],
    ['Работа над моделью', result.work],
    ['Постобработка', result.postProcessing],
  ] as const;

  return (
    <main className="page">
      <header className="page-header">
        <div className="page-header-top">
          <p className="eyebrow">3D-печать</p>
          <button
            type="button"
            className="theme-toggle"
            onClick={() => setTheme((current) => current === 'light' ? 'dark' : 'light')}
            aria-label={theme === 'light' ? 'Включить тёмную тему' : 'Включить светлую тему'}
            title={theme === 'light' ? 'Тёмная тема' : 'Светлая тема'}
          >
            {theme === 'light' ? <Moon size={18} /> : <Sun size={18} />}
          </button>
        </div>
        <h1>Сколько стоит<br />эта фигурка?</h1>
        <p className="subtitle">Введите данные о пластике, электричестве и потраченном времени — итог посчитается сразу.</p>
      </header>

      <nav className="tabs" aria-label="Разделы калькулятора">
        <button className={tab === 'figures' ? 'active' : ''} onClick={() => setTab('figures')}>Фигурки</button>
        <button className={tab === 'order' ? 'active' : ''} onClick={() => setTab('order')}>Общая стоимость</button>
        <button className={tab === 'saved' ? 'active' : ''} onClick={() => setTab('saved')}>Сохранённые</button>
      </nav>

      {tab === 'figures' && (
        <>
          <div className="figure-tabs">
            {order.items.map((figure) => (
              <button
                key={figure.id}
                className={figure.id === active.id ? 'active' : ''}
                aria-pressed={figure.id === active.id}
                onClick={() => setActiveId(figure.id)}
              >
                {figure.name.trim() || 'Без названия'}
              </button>
            ))}
            <button className="add-button" onClick={addFigure}><Plus size={16} /> Добавить фигурку</button>
          </div>

          <div className="content-grid">
            <div className="sections">
              <Section icon={Box} step="01" title="Фигурка" subtotal={result.total}>
                <div className="field-grid two">
                  <Field label="Название" value={active.name} onChange={setFigureField('name')}
                    lockKey={`figure:${active.id}:name`} locked={lockedKeys.has(`figure:${active.id}:name`)} onToggleLock={toggleLock} />
                  <Field label="Количество в заказе" unit="шт" value={active.quantity} onChange={setFigureField('quantity')}
                    lockKey={`figure:${active.id}:quantity`} locked={lockedKeys.has(`figure:${active.id}:quantity`)} onToggleLock={toggleLock} />
                </div>
                {order.items.length > 1 && (
                  <button className="danger-button" onClick={removeFigure}><Trash2 size={16} /> Удалить эту фигурку</button>
                )}
              </Section>

              <Section icon={Layers} step="02" title="Пластик" subtotal={result.plastic}>
                {active.plastics.map((plastic, index) => (
                  <div className="plastic-block" key={plastic.id}>
                    <div className="plastic-heading">
                      <span>Пластик {index + 1}</span>
                      {active.plastics.length > 1 && (
                        <button
                          className="icon-button"
                          onClick={() => updateFigure({ plastics: active.plastics.filter((item) => item.id !== plastic.id) })}
                        >
                          <Trash2 size={15} /> Убрать
                        </button>
                      )}
                    </div>
                    <div className="field-grid three">
                      <div className="span-three">
                        <Field label="Вид пластика" value={plastic.name} placeholder="Например, PLA чёрный"
                          lockKey={`plastic:${plastic.id}:name`} locked={lockedKeys.has(`plastic:${plastic.id}:name`)} onToggleLock={toggleLock}
                          onChange={(value) => updatePlastic(plastic.id, { name: value })} />
                      </div>
                      <Field label="Цена катушки" unit="₽" value={plastic.spoolPrice}
                        lockKey={`plastic:${plastic.id}:spoolPrice`} locked={lockedKeys.has(`plastic:${plastic.id}:spoolPrice`)} onToggleLock={toggleLock}
                        onChange={(value) => updatePlastic(plastic.id, { spoolPrice: toNumber(value) })} />
                      <Field label="Вес катушки" unit="г" value={plastic.spoolWeight}
                        lockKey={`plastic:${plastic.id}:spoolWeight`} locked={lockedKeys.has(`plastic:${plastic.id}:spoolWeight`)} onToggleLock={toggleLock}
                        onChange={(value) => updatePlastic(plastic.id, { spoolWeight: toNumber(value) })} />
                      <Field label="Ушло на фигурку" unit="г" value={plastic.usedGrams}
                        lockKey={`plastic:${plastic.id}:usedGrams`} locked={lockedKeys.has(`plastic:${plastic.id}:usedGrams`)} onToggleLock={toggleLock}
                        onChange={(value) => updatePlastic(plastic.id, { usedGrams: toNumber(value) })} />
                    </div>
                  </div>
                ))}
                <button
                  className="outline-button"
                  onClick={() => updateFigure({ plastics: [...active.plastics, newPlastic(crypto.randomUUID())] })}
                >
                  <Plus size={16} /> Добавить вид пластика
                </button>
              </Section>

              <Section icon={Zap} step="03" title="Электричество" subtotal={result.electricity}>
                <div className="field-grid two">
                  <Field label="Средняя мощность принтера" unit="Вт" value={active.watts} onChange={setFigureField('watts')}
                    lockKey={`figure:${active.id}:watts`} locked={lockedKeys.has(`figure:${active.id}:watts`)} onToggleLock={toggleLock} />
                  <Field label="Цена за кВт·ч" unit="₽" value={active.kwhPrice} onChange={setFigureField('kwhPrice')}
                    lockKey={`figure:${active.id}:kwhPrice`} locked={lockedKeys.has(`figure:${active.id}:kwhPrice`)} onToggleLock={toggleLock} />
                  <Field label="Время печати, часы" unit="ч" value={active.printH} onChange={setFigureField('printH')}
                    lockKey={`figure:${active.id}:printH`} locked={lockedKeys.has(`figure:${active.id}:printH`)} onToggleLock={toggleLock} />
                  <Field label="Время печати, минуты" unit="мин" value={active.printM} onChange={setFigureField('printM')}
                    lockKey={`figure:${active.id}:printM`} locked={lockedKeys.has(`figure:${active.id}:printM`)} onToggleLock={toggleLock} />
                </div>
                <p className="hint">Расход: <strong>{result.energyKwh.toFixed(2)} кВт·ч</strong></p>
              </Section>

              <Section icon={Clock} step="04" title="Работа над моделью" subtotal={result.work}>
                <div className="field-grid three">
                  <Field label="Время работы, часы" unit="ч" value={active.workH} onChange={setFigureField('workH')}
                    lockKey={`figure:${active.id}:workH`} locked={lockedKeys.has(`figure:${active.id}:workH`)} onToggleLock={toggleLock} />
                  <Field label="Время работы, минуты" unit="мин" value={active.workM} onChange={setFigureField('workM')}
                    lockKey={`figure:${active.id}:workM`} locked={lockedKeys.has(`figure:${active.id}:workM`)} onToggleLock={toggleLock} />
                  <Field label="Ставка за час" unit="₽" value={active.rate} onChange={setFigureField('rate')}
                    lockKey={`figure:${active.id}:rate`} locked={lockedKeys.has(`figure:${active.id}:rate`)} onToggleLock={toggleLock} />
                </div>
              </Section>

              <Section icon={Brush} step="05" title="Постобработка" subtotal={result.postProcessing}>
                <div className="field-grid two">
                  <Field label="Время постобработки, часы" unit="ч" value={active.postH} onChange={setFigureField('postH')}
                    lockKey={`figure:${active.id}:postH`} locked={lockedKeys.has(`figure:${active.id}:postH`)} onToggleLock={toggleLock} />
                  <Field label="Время постобработки, минуты" unit="мин" value={active.postM} onChange={setFigureField('postM')}
                    lockKey={`figure:${active.id}:postM`} locked={lockedKeys.has(`figure:${active.id}:postM`)} onToggleLock={toggleLock} />
                  <Field label="Ставка за час постобработки" unit="₽" value={active.postRate} onChange={setFigureField('postRate')}
                    lockKey={`figure:${active.id}:postRate`} locked={lockedKeys.has(`figure:${active.id}:postRate`)} onToggleLock={toggleLock} />
                  <Field label="Расходники" unit="₽" value={active.postMaterials} onChange={setFigureField('postMaterials')}
                    lockKey={`figure:${active.id}:postMaterials`} locked={lockedKeys.has(`figure:${active.id}:postMaterials`)} onToggleLock={toggleLock} />
                </div>
              </Section>
            </div>

            <aside className="summary-card">
              <p className="summary-label">Итого за фигурку</p>
              <p className="summary-total">{money.format(result.total)}</p>
              <dl>
                {rows.map(([label, value]) => (
                  <div className="summary-row" key={label}>
                    <dt>{label}</dt>
                    <dd>{money.format(value)}</dd>
                  </div>
                ))}
              </dl>
              <div className="summary-line">
                <span>В заказе, {line.quantity} шт</span>
                <strong>{money.format(line.total)}</strong>
              </div>
            </aside>
          </div>
        </>
      )}

      {tab === 'order' && (
        <div className="content-grid">
          <div className="sections">
            <Section icon={Package} title="Состав заказа" subtotal={cost.subtotal}>
              <ul className="order-lines">
                {order.items.map((figure, index) => {
                  const item = cost.lines[index];
                  return (
                    <li key={figure.id}>
                      <button onClick={() => { setActiveId(figure.id); setTab('figures'); }}>
                        {figure.name.trim() || 'Без названия'}
                      </button>
                      <strong>{money.format(item.total)}</strong>
                      <small>{item.quantity} шт × {money.format(item.perFigure)}</small>
                    </li>
                  );
                })}
              </ul>
            </Section>
            <Section icon={Percent} title="Наценка" subtotal={cost.markup}>
              <div className="field-grid two">
                <Field label="Наценка, %" unit="%" value={order.markupPercent}
                  lockKey="order:markupPercent" locked={lockedKeys.has('order:markupPercent')} onToggleLock={toggleLock}
                  onChange={(value) => setOrder((current) => ({ ...current, markupPercent: toNumber(value) }))} />
                <Field label="Наценка суммой" unit="₽" value={order.markupAmount}
                  lockKey="order:markupAmount" locked={lockedKeys.has('order:markupAmount')} onToggleLock={toggleLock}
                  onChange={(value) => setOrder((current) => ({ ...current, markupAmount: toNumber(value) }))} />
              </div>
            </Section>
          </div>
          <aside className="summary-card">
            <p className="summary-label">Итого за заказ</p>
            <p className="summary-total">{money.format(cost.total)}</p>
            <dl>
              <div className="summary-row"><dt>Себестоимость</dt><dd>{money.format(cost.subtotal)}</dd></div>
              <div className="summary-row"><dt>Наценка</dt><dd>{money.format(cost.markup)}</dd></div>
            </dl>
            <button className="save-button" onClick={() => setTab('saved')}>Сохранить заказ</button>
          </aside>
        </div>
      )}

      {tab === 'saved' && (
        <section className="card saved-card">
          <div className="saved-name">
            <Field label="Название заказа" value={order.name}
              lockKey="order:name" locked={lockedKeys.has('order:name')} onToggleLock={toggleLock}
              onChange={(value) => setOrder((current) => ({ ...current, name: value }))} />
            <button className="save-button" onClick={saveOrder}>Сохранить заказ</button>
          </div>
          {savedOrders.length === 0 ? (
            <p className="empty-state">Сохранённых заказов пока нет.</p>
          ) : (
            <ul className="saved-list">
              {savedOrders.map((saved) => (
                <li key={saved.id}>
                  <button className="saved-open" onClick={() => openSaved(saved)}>
                    <span>{saved.name}</span>
                    <strong>{money.format(saved.total)}</strong>
                  </button>
                  <button className="icon-button" onClick={() => deleteSaved(saved.id)} aria-label="Удалить">
                    <Trash2 size={16} />
                  </button>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
