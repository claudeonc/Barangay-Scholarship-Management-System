import { BrowserRouter } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import { ConfirmProvider } from './context/ConfirmContext';
import AppRouter from './routes/AppRouter';

function App() {
  return (
    <BrowserRouter>
      <ConfirmProvider>
        <ToastProvider>
          <AuthProvider>
            <AppRouter />
          </AuthProvider>
        </ToastProvider>
      </ConfirmProvider>
    </BrowserRouter>
  );
}

export default App;
