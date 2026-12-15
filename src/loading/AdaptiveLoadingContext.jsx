import { createContext, useContext, useEffect, useState } from 'react';
import { sharedAdaptiveLoadingStore } from './adaptiveLoadingEngine.js';

const AdaptiveLoadingContext = createContext({
  store: sharedAdaptiveLoadingStore,
  snapshot: sharedAdaptiveLoadingStore.getSnapshot(),
});

export function AdaptiveLoadingProvider({ children, store = sharedAdaptiveLoadingStore }) {
  const [snapshot, setSnapshot] = useState(() => store.getSnapshot());

  useEffect(() => {
    setSnapshot(store.getSnapshot());
    return store.subscribe(setSnapshot);
  }, [store]);

  return (
    <AdaptiveLoadingContext.Provider value={{ store, snapshot }}>
      {children}
    </AdaptiveLoadingContext.Provider>
  );
}

export function useAdaptiveLoading() {
  return useContext(AdaptiveLoadingContext);
}
