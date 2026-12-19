import React from 'react';

export default function ConfirmDialog({ title, message, details, onCancel, onConfirm }) {
  return <div className="confirm-overlay" role="presentation">
    <section className="confirm-dialog" role="alertdialog" aria-modal="true" aria-labelledby="confirm-dialog-title">
      <div className="confirm-dialog-heading">
        <h2 id="confirm-dialog-title">{title}</h2>
        <button className="icon" type="button" onClick={onCancel} aria-label="Закрыть">×</button>
      </div>
      {message && <p className="confirm-message">{message}</p>}
      {details && <div className="confirm-details">{details}</div>}
      <div className="confirm-actions">
        <button className="small" type="button" onClick={onCancel}>Отмена</button>
        <button className="primary confirm-delete" type="button" onClick={onConfirm}>Удалить</button>
      </div>
    </section>
  </div>;
}
