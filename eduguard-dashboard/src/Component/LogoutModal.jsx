import React from 'react';
import { FaSignOutAlt } from 'react-icons/fa';
import './Style/AlertModal.css'; 

const LogoutModal = ({ isOpen, onConfirm, onCancel }) => {
  if (!isOpen) return null;

  return (
    <div className="global-alert-overlay" onClick={onCancel} style={{ zIndex: 100001 }}>
      <div className="global-alert-box" style={{ borderColor: '#ef4444' }} onClick={(e) => e.stopPropagation()}>
        <div className="global-alert-icon-ring" style={{ background: '#fef2f2', color: '#ef4444' }}>
          <FaSignOutAlt />
        </div>
        <h3 className="global-alert-title" style={{ color: '#1C1917' }}>Confirm Logout</h3>
        <p className="global-alert-message" style={{ color: '#475569' }}>Are you sure you want to securely log out of your account?</p>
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
              background: '#ef4444', color: '#ffffff', fontWeight: '600', cursor: 'pointer' 
            }} 
            onClick={onConfirm}
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};

export default LogoutModal;
