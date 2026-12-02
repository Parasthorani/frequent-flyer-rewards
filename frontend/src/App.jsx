import { Routes, Route } from 'react-router-dom';
import { FlyerProvider } from './context/FlyerContext';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Rewards from './pages/Rewards';
import Redeem from './pages/Redeem';
import EarnPoints from './pages/EarnPoints';

export default function App() {
  return (
    <FlyerProvider>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="rewards" element={<Rewards />} />
          <Route path="redeem" element={<Redeem />} />
          <Route path="earn" element={<EarnPoints />} /> {/* Cleaned up slash for consistent nested routing */}
        </Route>
      </Routes>
    </FlyerProvider>
  );
}