import React, { useState } from 'react';
import { makeId } from '../utils/storage';
import { truncateTo2 } from '../utils/calculations';
import VehicleCard from './VehicleCard';
import ConfirmDialog from './ConfirmDialog';

const parseNorm = value => {
  const text = String(value ?? '').trim().replace(',', '.');
  if (!/^\d+(?:\.\d+)?$/.test(text)) return null;
  const number = Number(text);
  const truncated = truncateTo2(number);
  return Number.isFinite(number) && truncated > 0 && truncated <= 100 ? truncated : null;
};

export default function Settings({ settings, history, currentShift, onSave, onBack }) {
  const [vehicles, setVehicles] = useState(() => settings.vehicles.map(item => ({ ...item })));
  const [activeVehicleId, setActiveVehicleId] = useState(settings.activeVehicleId);
  const [pendingVehicleDelete, setPendingVehicleDelete] = useState(null);
  const [savedSnapshot, setSavedSnapshot] = useState(() => JSON.stringify({
    vehicles: settings.vehicles,
    activeVehicleId: settings.activeVehicleId
  }));

  const currentSnapshot = JSON.stringify({ vehicles, activeVehicleId });
  const hasChanges = currentSnapshot !== savedSnapshot;

  const handleBack = force => {
    if (!force && hasChanges && !window.confirm('Есть несохранённые изменения. Выйти без сохранения?')) return;
    onBack();
  };

  const addVehicle = () => {
    let number = 1;
    while (vehicles.some(vehicle => vehicle.name === `Автомобиль ${number}`)) number += 1;
    const vehicle = { id: makeId(), name: `Автомобиль ${number}`, city: '18', highway: '14' };
    setVehicles(prev => [...prev, vehicle]);
    setActiveVehicleId(vehicle.id);
  };

  const updateVehicle = (id, field, value) => {
    setVehicles(prev => prev.map(vehicle => (
      vehicle.id === id ? { ...vehicle, [field]: value } : vehicle
    )));
  };

  const removeVehicle = id => {
    if (vehicles.length <= 1) {
      window.alert('Должен остаться хотя бы один автомобиль.');
      return;
    }
    if (currentShift && !currentShift.completed && currentShift.vehicleId === id) {
      window.alert('Этот автомобиль используется в текущей путёвке. Сначала завершите её или выберите другой автомобиль для новой путёвки.');
      return;
    }
    if (history.some(item => item.vehicleId === id)) {
      window.alert('Этот автомобиль используется в сохранённой истории. Удаление запрещено, чтобы не потерять привязку старых путёвок.');
      return;
    }
    const target = vehicles.find(vehicle => vehicle.id === id);
    if (target) setPendingVehicleDelete(target);
  };

  const confirmRemoveVehicle = () => {
    if (!pendingVehicleDelete) return;
    const id = pendingVehicleDelete.id;
    const next = vehicles.filter(vehicle => vehicle.id !== id);
    setVehicles(next);
    if (activeVehicleId === id) setActiveVehicleId(next[0].id);
    setPendingVehicleDelete(null);
  };

  const save = () => {
    const cleanedVehicles = [];
    for (let index = 0; index < vehicles.length; index += 1) {
      const vehicle = vehicles[index];
      const name = String(vehicle.name || '').trim();
      const city = parseNorm(vehicle.city);
      const highway = parseNorm(vehicle.highway);

      if (!name) {
        window.alert(`Укажите название автомобиля №${index + 1}.`);
        return;
      }
      if (city === null || highway === null) {
        window.alert(`Проверьте нормы расхода автомобиля «${name}». Укажите значения больше 0 и не больше 100 л/100 км.`);
        return;
      }
      cleanedVehicles.push({ ...vehicle, name, city, highway });
    }

    const nextSettings = {
      vehicles: cleanedVehicles,
      activeVehicleId: cleanedVehicles.some(vehicle => vehicle.id === activeVehicleId)
        ? activeVehicleId
        : cleanedVehicles[0].id
    };

    onSave(nextSettings);
    setSavedSnapshot(JSON.stringify(nextSettings));
    handleBack(true);
  };

  return <main className="app">
    <header>
      <div><h1>Настройки</h1><p>Автомобили и нормы расхода</p></div>
      <button className="icon" onClick={() => handleBack(false)} aria-label="Закрыть настройки">×</button>
    </header>

    <section className="card settings-section">
      <div className="settings-heading">
        <h2>Мои автомобили</h2>
        <span className="muted">{vehicles.length} {vehicles.length === 1 ? 'автомобиль' : vehicles.length < 5 ? 'автомобиля' : 'автомобилей'}</span>
      </div>
      <p className="muted">Для каждого автомобиля задайте отдельные нормы расхода. Основной автомобиль будет автоматически выбран при создании новой путёвки.</p>

      <div className="vehicle-list">
        {vehicles.map((vehicle, index) => <VehicleCard
          key={vehicle.id}
          vehicle={vehicle}
          index={index}
          canDelete={vehicles.length > 1}
          onUpdate={updateVehicle}
          onDelete={removeVehicle}
          active={activeVehicleId === vehicle.id}
          onActivate={() => setActiveVehicleId(vehicle.id)}
        />)}
      </div>

      <button className="secondary-action" onClick={addVehicle}>＋ Добавить автомобиль</button>
      <button className="primary big" onClick={save}>Сохранить настройки</button>
      {hasChanges && <p className="unsaved-note">Есть несохранённые изменения</p>}
    </section>

    {pendingVehicleDelete && <ConfirmDialog
      title="Удалить автомобиль?"
      message="Автомобиль будет удалён из списка настроек."
      details={pendingVehicleDelete.name || 'Автомобиль без названия'}
      onCancel={() => setPendingVehicleDelete(null)}
      onConfirm={confirmRemoveVehicle}
    />}
  </main>;
}
