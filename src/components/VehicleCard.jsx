import React from 'react';

export default function VehicleCard({ vehicle, index, canDelete, onUpdate, onDelete, active, onActivate }) {
  return <article className={`card vehicle-card${active ? ' is-active' : ''}`}>
    <div className="vehicle-card-heading">
      <div className="vehicle-title">
        <h3>{vehicle.name || `Автомобиль ${index + 1}`}</h3>
        {active && <span className="active-tag">Основной</span>}
      </div>
      {canDelete && <button className="delete" onClick={() => onDelete(vehicle.id)} aria-label={`Удалить ${vehicle.name || 'автомобиль'}`}>×</button>}
    </div>

    <label>Название автомобиля</label>
    <input
      type="text"
      value={vehicle.name}
      onChange={e => onUpdate(vehicle.id, 'name', e.target.value)}
      placeholder="Например, Hyundai Solaris"
      maxLength={60}
    />

    <div className="norm-fields">
      <div>
        <label>🏙️ Город, л/100 км</label>
        <input
          type="text"
          inputMode="decimal"
          value={vehicle.city}
          onChange={e => onUpdate(vehicle.id, 'city', e.target.value)}
          placeholder="18"
        />
      </div>
      <div>
        <label>🛣️ Трасса, л/100 км</label>
        <input
          type="text"
          inputMode="decimal"
          value={vehicle.highway}
          onChange={e => onUpdate(vehicle.id, 'highway', e.target.value)}
          placeholder="14"
        />
      </div>
    </div>

    <label className="radio-row">
      <input
        type="radio"
        name="activeVehicle"
        checked={active}
        onChange={onActivate}
      />
      <span>Использовать для новых путёвок</span>
    </label>
  </article>;
}
