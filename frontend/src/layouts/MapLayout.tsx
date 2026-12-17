

import { Outlet } from 'react-router';

export function MapLayout() {
  return (
    <div style={{ width: '100vw', height: '100vh', overflow: 'hidden', margin: 0, padding: 0 }}>
      <Outlet />
    </div>
  );
}
