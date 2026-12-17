import { RouterProvider } from 'react-router';
import { router } from '@/router';
import { AuthProvider } from '@/hooks/AuthProvider';

import { Toaster } from 'react-hot-toast';

export function App() {
  return (
    <AuthProvider>
      <RouterProvider router={router} />
      <Toaster position="top-right" />
    </AuthProvider>
  );
}

export default App;
