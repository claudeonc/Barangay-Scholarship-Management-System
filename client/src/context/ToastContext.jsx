import { createContext, useContext, useState, useCallback } from 'react';
import { CheckCircle, WarningCircle, Info, XCircle, X } from '@phosphor-icons/react';

const ToastContext = createContext(null);

export const ToastProvider = ({ children }) => {
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'info') => {
    const id = Math.random().toString(36).substring(2, 9);
    setToasts((prev) => [...prev, { id, message, type }]);
    
    // Auto remove after 3 seconds
    setTimeout(() => {
      removeToast(id);
    }, 3000);
  }, []);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((toast) => toast.id !== id));
  }, []);

  return (
    <ToastContext.Provider value={{ addToast }}>
      {children}
      <div className="fixed bottom-4 right-4 z-50 flex flex-col gap-2">
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className={`flex items-center gap-3 px-4 py-3 rounded-lg shadow-lg bg-white border-l-4 transition-all duration-300 transform translate-x-0 opacity-100 ${
              toast.type === 'success' ? 'border-green-500 text-green-800' :
              toast.type === 'error' ? 'border-red-500 text-red-800' :
              toast.type === 'warning' ? 'border-yellow-500 text-yellow-800' :
              'border-blue-500 text-blue-800'
            }`}
            style={{ minWidth: '250px' }}
          >
            <div className="flex-shrink-0">
              {toast.type === 'success' && <CheckCircle size={24} weight="fill" className="text-green-500" />}
              {toast.type === 'error' && <XCircle size={24} weight="fill" className="text-red-500" />}
              {toast.type === 'warning' && <WarningCircle size={24} weight="fill" className="text-yellow-500" />}
              {toast.type === 'info' && <Info size={24} weight="fill" className="text-blue-500" />}
            </div>
            <p className="text-sm font-medium flex-1">{toast.message}</p>
            <button
              onClick={() => removeToast(toast.id)}
              className="ml-4 text-gray-400 hover:text-gray-600 focus:outline-none"
            >
              <X size={16} weight="bold" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
};

export const useToast = () => {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
};
