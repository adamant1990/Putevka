import React, { useMemo, useState } from 'react';
import { calculateTotals, isValidNumberList, numberValue } from '../utils/calculations';
import { format, formatFuel, formatDate } from '../utils/formatting';
import { makeId, readJson, writeJson } from '../utils/storage';
import ConfirmDialog from './ConfirmDialog';

const formatEntryTime = (timestamp, shiftDate) => {
  if (!Number.isFinite(timestamp)) return '';
  const date = new Date(timestamp);
  if (Number.isNaN(date.getTime())) return '';

  const pad = value => String(value).padStart(2, '0');
  const time = `${pad(date.getHours())}:${pad(date.getMinutes())}`;
  const localDate = `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;

  if (localDate === shiftDate) return time;
  return `${pad(date.getDate())}.${pad(date.getMonth() + 1)} ${time}`;
};

export default function Calculator({ settings, shift, onChange, onSettings, onHistory, onFinish }) {
  const [newCity, setNewCity] = useState('');
  const [newHighway, setNewHighway] = useState('');
  const [newRefuel, setNewRefuel] = useState('');
  const [pendingDelete, setPendingDelete] = useState(null);
  const [editingShiftData, setEditingShiftData] = useState(false);
  const [vehicleExpanded, setVehicleExpanded] = useState(() => readJson('putevka_vehicle_section_expanded', false));
  const [shiftDataExpanded, setShiftDataExpanded] = useState(() => readJson('putevka_shift_section_expanded', true));

  const liveVehicle = useMemo(
    () => settings.vehicles.find(item => item.id === shift.vehicleId) || settings.vehicles[0],
    [settings.vehicles, shift.vehicleId]
  );

  const vehicle = shift.completed && shift.vehicleName
    ? { name: shift.vehicleName, city: shift.cityNorm, highway: shift.highwayNorm }
    : liveVehicle;

  const totals = calculateTotals(shift, vehicle);
  const { cityNorm, highwayNorm, city, highway, totalKm, cityFuel, highwayFuel, totalFuel, totalRefuel,
    startFuel, estimatedEndFuel, remainingFuel, remainingCityKm, startOdometer, endOdometer } = totals;
  const trips = shift.trips;
  const refuels = shift.refuels;
  const locked = shift.completed;
  const shiftDataSaved = shift.shiftDataSaved ?? (String(shift.odometer ?? '').trim() !== '' && String(shift.startFuel ?? '').trim() !== '');
  const invalidOdometer = !isValidNumberList(shift.odometer);
  const invalidStartFuel = !isValidNumberList(shift.startFuel);
  const canSaveShiftData = !invalidOdometer && !invalidStartFuel && String(shift.odometer ?? '').trim() !== '' && String(shift.startFuel ?? '').trim() !== '';
  const invalidCity = !isValidNumberList(newCity);
  const invalidHighway = !isValidNumberList(newHighway);
  const invalidRefuel = !isValidNumberList(newRefuel);

  const addTrip = () => {
    if (locked || invalidCity || invalidHighway) return;
    if (numberValue(newCity) <= 0 && numberValue(newHighway) <= 0) return;
    onChange(prev => ({
      ...prev,
      trips: [...prev.trips, { id: makeId(), cityKm: newCity, highwayKm: newHighway, createdAt: Date.now() }]
    }));
    setNewCity('');
    setNewHighway('');
  };

  const deleteTrip = id => {
    if (locked) return;
    onChange(prev => ({ ...prev, trips: prev.trips.filter(trip => trip.id !== id) }));
  };

  const addRefuel = () => {
    const liters = numberValue(newRefuel);
    if (locked || invalidRefuel || liters <= 0) return;
    onChange(prev => ({
      ...prev,
      refuels: [...prev.refuels, { id: makeId(), liters: newRefuel, createdAt: Date.now() }]
    }));
    setNewRefuel('');
  };

  const deleteRefuel = id => {
    if (locked) return;
    onChange(prev => ({ ...prev, refuels: prev.refuels.filter(item => item.id !== id) }));
  };

  const confirmDelete = () => {
    if (!pendingDelete || locked) return;
    if (pendingDelete.type === 'trip') deleteTrip(pendingDelete.id);
    if (pendingDelete.type === 'refuel') deleteRefuel(pendingDelete.id);
    setPendingDelete(null);
  };

  const toggleVehicleSection = () => setVehicleExpanded(prev => { writeJson('putevka_vehicle_section_expanded', !prev); return !prev; });
  const toggleShiftDataSection = () => setShiftDataExpanded(prev => { writeJson('putevka_shift_section_expanded', !prev); return !prev; });

  const saveShiftData = () => {
    if (!canSaveShiftData || locked) return;
    onChange(prev => ({ ...prev, shiftDataSaved: true }));
    setEditingShiftData(false);
    writeJson('putevka_shift_section_expanded', false);
    setShiftDataExpanded(false);
  };

  const clear = () => {
    if (locked) return;
    if (window.confirm('Очистить данные текущей смены, поездки и заправки?')) {
      onChange(prev => ({ ...prev, odometer: '', startFuel: '', shiftDataSaved: false, trips: [], refuels: [] }));
      setEditingShiftData(true);
      writeJson('putevka_shift_section_expanded', true);
      setShiftDataExpanded(true);
    }
  };

  return <main className="app">
    <header>
      <div>
        <h1>Путёвка</h1>
        <p>Смена от {formatDate(shift.date)}{locked ? ' · завершена' : ' · текущая'}</p>
      </div>
      <div className="header-actions">
        <button className="icon" onClick={onHistory} title="Мои путёвки">📋</button>
        <button className="icon" onClick={onSettings} title="Настройки">⚙️</button>
      </div>
    </header>

    {locked && <section className="card"><p className="muted">🔒 Завершённая смена открыта только для просмотра. Это защищает историю от случайного изменения.</p></section>}

    <section className="card compact-card">
      <button type="button" className="section-toggle" onClick={toggleVehicleSection} aria-expanded={vehicleExpanded}>
        <span><b>Автомобиль</b><small>{vehicle?.name || 'Не выбран'}</small></span>
        <span className="section-toggle-side"><span className="muted">Город {formatFuel(cityNorm)} · трасса {formatFuel(highwayNorm)} л/100 км</span><span className="chevron">{vehicleExpanded ? '⌃' : '⌄'}</span></span>
      </button>
      {vehicleExpanded && <p className="muted section-detail">Нормы расхода: город {formatFuel(cityNorm)} л/100 км · трасса {formatFuel(highwayNorm)} л/100 км.</p>}
    </section>

    <section className="card compact-card">
      <div className="section-heading">
        <button type="button" className="section-toggle" onClick={toggleShiftDataSection} aria-expanded={shiftDataExpanded}>
          <span><b>Данные смены</b><small>{shiftDataSaved ? 'Начальные показатели сохранены' : 'Требуется заполнить'}</small></span>
          <span className="section-toggle-side"><span className={shiftDataSaved ? 'saved-status' : 'muted'}>{shiftDataSaved ? '✓ Сохранено' : 'Не заполнено'}</span><span className="chevron">{shiftDataExpanded ? '⌃' : '⌄'}</span></span>
        </button>
        {shiftDataSaved && !editingShiftData && !locked && <button className="small edit-shift-data" onClick={() => { setEditingShiftData(true); writeJson('putevka_shift_section_expanded', true); setShiftDataExpanded(true); }}>Изменить</button>}
        {!locked && <button className="small edit-shift-data" onClick={clear}>Очистить</button>}
      </div>
      {shiftDataExpanded && <>
        <label>📅 Дата смены</label>
        <input type="date" value={shift.date} disabled={locked} onChange={e => onChange(prev => ({ ...prev, date: e.target.value }))} />
        {shiftDataSaved && !editingShiftData ? <>
          <div className="saved-shift-values">
            <div><span>Пробег на начало</span><b>{format(numberValue(shift.odometer))} км</b></div>
            <div><span>Остаток топлива</span><b>{formatFuel(numberValue(shift.startFuel))} л</b></div>
          </div>
        </> : <>
          <label>🚗 Пробег по одометру на начало смены, км</label>
          <input inputMode="decimal" value={shift.odometer} disabled={locked} onChange={e => onChange(prev => ({ ...prev, odometer: e.target.value, shiftDataSaved: false }))} placeholder="Например, 125430" autoFocus={!locked} />
          {invalidOdometer && <p className="warning">⚠️ В одометре допускаются только числа, например 125430 или 125430 125450.</p>}
          <label>⛽ Остаток топлива на начало смены, л</label>
          <input inputMode="decimal" value={shift.startFuel} disabled={locked} onChange={e => onChange(prev => ({ ...prev, startFuel: e.target.value, shiftDataSaved: false }))} placeholder="Например, 85" />
          {invalidStartFuel && <p className="warning">⚠️ Укажите число литров, например 85 или 42,5.</p>}
          {!locked && <div className="shift-data-actions">
            <button className="primary" onClick={saveShiftData} disabled={!canSaveShiftData}>Сохранить данные смены</button>
          </div>}
        </>}
      </>}
    </section>

    <section className="card">
      <div className="row"><h2>Поездки</h2><span className="badge">{trips.length}</span></div>
      {!locked && <>
        <p className="muted">Добавляйте каждую поездку отдельно. Пробег автоматически суммируется.</p>
        <label>🏙️ Город, км</label>
        <input inputMode="decimal" value={newCity} onChange={e => setNewCity(e.target.value)} placeholder="Например, 25" />
        <label>🛣️ Трасса, км</label>
        <input inputMode="decimal" value={newHighway} onChange={e => setNewHighway(e.target.value)} placeholder="Например, 40" />
        {(invalidCity || invalidHighway) && <p className="warning">⚠️ В пробеге допускаются только числа.</p>}
        <button className="primary" onClick={addTrip}>＋ Добавить поездку</button>
      </>}

      {trips.length > 0 && <div className="list">
        {trips.map((trip, index) => <div className="list-item" key={trip.id || index}>
          <div><b>Поездка {index + 1}{trip.createdAt ? ` · ${formatEntryTime(trip.createdAt, shift.date)}` : ''}</b><span>Город: {formatFuel(numberValue(trip.cityKm))} км · Трасса: {formatFuel(numberValue(trip.highwayKm))} км · Всего: {format(numberValue(trip.cityKm) + numberValue(trip.highwayKm))} км</span></div>
          {!locked && <button className="delete" onClick={() => setPendingDelete({ type: 'trip', id: trip.id, title: `Поездка ${index + 1}`, details: `Город: ${formatFuel(numberValue(trip.cityKm))} км · Трасса: ${formatFuel(numberValue(trip.highwayKm))} км` })} aria-label={`Удалить поездку ${index + 1}`}>×</button>}
        </div>)}
      </div>}
    </section>

    <section className="card">
      <div className="row"><h2>Заправки</h2><span className="badge">{refuels.length}</span></div>
      {!locked && <>
        <label>⛽ Литры</label>
        <input inputMode="decimal" value={newRefuel} onChange={e => setNewRefuel(e.target.value)} placeholder="Например, 40" />
        {invalidRefuel && <p className="warning">⚠️ Укажите количество топлива числом.</p>}
        <button className="primary" onClick={addRefuel}>＋ Добавить заправку</button>
      </>}

      {refuels.length > 0 && <div className="list">
        {refuels.map((item, index) => <div className="list-item" key={item.id || index}>
          <div><b>Заправка {index + 1}{item.createdAt ? ` · ${formatEntryTime(item.createdAt, shift.date)}` : ''}</b><span>{formatFuel(numberValue(item.liters))} л</span></div>
          {!locked && <button className="delete" onClick={() => setPendingDelete({ type: 'refuel', id: item.id, title: `Заправка ${index + 1}`, details: `${formatFuel(numberValue(item.liters))} л` })} aria-label={`Удалить заправку ${index + 1}`}>×</button>}
        </div>)}
      </div>}
    </section>

    <section className="card result-card">
      <h2>Итог смены</h2>
      <div className="result-row"><span>Город</span><b>{format(city)} км → {formatFuel(cityFuel)} л</b></div>
      <div className="result-row"><span>Трасса</span><b>{format(highway)} км → {formatFuel(highwayFuel)} л</b></div>
      <div className="result-row"><span>Всего пробег</span><b>{format(totalKm)} км</b></div>
      <div className="result-row"><span>Расход</span><b>{formatFuel(totalFuel)} л</b></div>
      <div className="result-row"><span>Заправлено</span><b>{formatFuel(totalRefuel)} л</b></div>
      <div className="result-row"><span>Расчётный остаток</span><b>{formatFuel(remainingFuel)} л</b></div>
      <div className="result-row"><span>Можно проехать по городу</span><b>≈ {formatFuel(remainingCityKm)} км</b></div>
      <div className="result-row"><span>Одометр</span><b>{startOdometer > 0 ? `${format(startOdometer)} → ${format(endOdometer)} км` : '—'}</b></div>
      {estimatedEndFuel < 0 && <p className="warning">⚠️ По расчёту топлива недостаточно: дефицит {formatFuel(Math.abs(estimatedEndFuel))} л.</p>}
      {locked && <p className="muted">Смена завершена. Нормы автомобиля сохранены именно такими, какими они были при завершении.</p>}
    </section>

    {!locked && <button className="primary big finish" onClick={onFinish}>🏁 Завершить смену</button>}

    {pendingDelete && <ConfirmDialog
      title={pendingDelete.type === 'trip' ? 'Удалить поездку?' : 'Удалить заправку?'}
      message={`Вы действительно хотите удалить: ${pendingDelete.title.toLowerCase()}?`}
      details={pendingDelete.details}
      onCancel={() => setPendingDelete(null)}
      onConfirm={confirmDelete}
    />}
  </main>;
}
