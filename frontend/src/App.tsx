import { BrowserRouter } from 'react-router-dom';
import { Toaster } from 'sonner';
import { AppRoutes } from './routes';

export function App() {
  return (
    <BrowserRouter>
      {/* Toast Notification Container */}
      <Toaster
        position="top-right"
        richColors
        closeButton
        duration={3500}
        toastOptions={{
          style: {
            borderRadius: '0.75rem',
            fontSize: '0.8125rem',
          },
        }}
      />

      {/* Main App Routes */}
      <AppRoutes />
    </BrowserRouter>
  );
}

export default App;
