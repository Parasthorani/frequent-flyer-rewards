import { createContext, useContext, useState, useEffect } from 'react';
import { api } from '../api/client';

const FlyerContext = createContext(null);

export function FlyerProvider({ children }) {
  const [flyers, setFlyers] = useState([]);
  const [selectedFlyerId, setSelectedFlyerId] = useState(1);
  const [loading, setLoading] = useState(true);

  const refreshFlyers = async () => {
    const data = await api.getFlyers();
    setFlyers(data);
    return data;
  };

  useEffect(() => {
    refreshFlyers()
      .then((data) => {
        if (data.length && !data.find((f) => f.FlyerID === selectedFlyerId)) {
          setSelectedFlyerId(data[0].FlyerID);
        }
      })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, []);

  const selectedFlyer = flyers.find((f) => f.FlyerID === selectedFlyerId);

  return (
    <FlyerContext.Provider
      value={{
        flyers,
        selectedFlyerId,
        setSelectedFlyerId,
        selectedFlyer,
        loading,
        refreshFlyers,
      }}
    >
      {children}
    </FlyerContext.Provider>
  );
}

export function useFlyer() {
  const ctx = useContext(FlyerContext);
  if (!ctx) throw new Error('useFlyer must be used within FlyerProvider');
  return ctx;
}
