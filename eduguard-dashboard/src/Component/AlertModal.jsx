import React, { createContext, useContext, useState, useCallback } from 'react';
import { FaCheckCircle, FaTimesCircle, FaExclamationTriangle, FaInfoCircle } from 'react-icons/fa';
import './Style/AlertModal.css';

const AlertContext = createContext();

export const useAlert = () => {
  const ctx = useContext(AlertContext);
  if (!ctx) throw new Error('useAlert must be used within AlertProvider');
  return ctx;
};

export const AlertProvider = ({ children }) => {
  const [alertState, setAlertState] = useState({
    isOpen: false,
    type: 'info',     // 'success' | 'error' | 'warning' | 'info'
    title: '',
    message: '',
  });

  const showAlert = useCallback((message, type = 'info', title = '') => {
    const autoTitle = title || (
      type === 'success' ? 'Success' :
      type === 'error'   ? 'Error' :
      type === 'warning' ? 'Warning' :
      'Notice'
    );
    setAlertState({ isOpen: true, type, title: autoTitle, message });
  }, []);

  const closeAlert = useCallback(() => {
    setAlertState(prev => ({ ...prev, isOpen: false }));
  }, []);

  const getIcon = () => {
    switch (alertState.type) {
      case 'success': return <FaCheckCircle />;
      case 'error':   return <FaTimesCircle />;
      case 'warning': return <FaExclamationTriangle />;
      default:        return <FaInfoCircle />;
    }
  };

  return (
    <AlertContext.Provider value={showAlert}>
      {children}

      {/* Global Alert Modal */}
      {alertState.isOpen && (
        <div className="global-alert-overlay" onClick={closeAlert}>
          <div className={`global-alert-box global-alert-${alertState.type}`} onClick={(e) => e.stopPropagation()}>
            <div className={`global-alert-icon-ring global-alert-ring-${alertState.type}`}>
              {getIcon()}
            </div>
            <h3 className="global-alert-title">{alertState.title}</h3>
            <p className="global-alert-message">{alertState.message}</p>
            <button className={`global-alert-btn global-alert-btn-${alertState.type}`} onClick={closeAlert}>
              OK
            </button>
          </div>
        </div>
      )}
    </AlertContext.Provider>
  );
};

export default AlertProvider;
