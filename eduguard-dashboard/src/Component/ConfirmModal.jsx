import React from 'react';
import { FaInfoCircle } from 'react-icons/fa';
import './Style/AlertModal.css'; 

const ConfirmModal = ({ isOpen, title = "Notice", message, onConfirm, onCancel, confirmText = "Confirm" }) => {
  if (!isOpen) return null;

  return (
    <div className="global-alert-overlay" onClick={onCancel} style={{ zIndex: 100001 }}>
      <div className="global-alert-box" style={{ borderColor: '#3b82f6' }} onClick={(e) => e.stopPropagation()}>
        <div className="global-alert-icon-ring" style={{ background: '#eff6ff', color: '#3b82f6' }}>
          <FaInfoCircle />
        </div>
        <h3 className="global-alert-title" style={{ color: '#1C1917' }}>{title}</h3>
        <p className="global-alert-message" style={{ color: '#475569' }}>{message}</p>
        <div style={{ display: 'flex', gap: '10px', marginTop: '15px', width: '100%' }}>
          <button 
            style={{ 
              flex: 1, padding: '12px', border: 'none', borderRadius: '10px', 
              background: '#f1f5f9', color: '#475569', fontWeight: '600', cursor: 'pointer' 
            }} 
            onClick={onCancel}
          >
            Cancel
          </button>
          <button 
            style={{ 
              flex: 1, padding: '12px', border: 'none', borderRadius: '10px', 
              background: '#3b82f6', color: '#ffffff', fontWeight: '600', cursor: 'pointer' 
            }} 
            onClick={onConfirm}
          >
            {confirmText}
          </button>
        </div>
      </div>
    </div>
  );
};

export default ConfirmModal;
