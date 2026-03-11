import { useState, useEffect } from 'react';
import { doc, onSnapshot, setDoc, updateDoc, increment } from 'firebase/firestore';
import { db, isMockFirebase } from './lib/firebase';
import { AlertTriangle, Database, Plus, Minus, Play, Pause, User } from 'lucide-react';

function App() {
  const [population, setPopulation] = useState<number | ''>(50);
  const [waterLiters, setWaterLiters] = useState<number>(100);
  const [foodCalories, setFoodCalories] = useState<number>(60000);
  const [loading, setLoading] = useState(true);
  
  // Simulation Controls
  const [simActive, setSimActive] = useState(true);
  const [simSpeed, setSimSpeed] = useState(1);

  useEffect(() => {
    if (isMockFirebase) {
      setLoading(false);
      
      if (!simActive) return;

      // Simulate real-time data changes slightly randomly
      const interval = setInterval(() => {
        setWaterLiters(w => Math.max(0, w - Math.floor(Math.random() * 2)));
        setFoodCalories(f => Math.max(0, f - Math.floor(Math.random() * 1000)));
      }, 5000 / simSpeed);
      
      return () => clearInterval(interval);
    }

    // Real Firebase implementation
    const resourcesRef = doc(db, 'resources', 'current');
    const unsubscribe = onSnapshot(resourcesRef, (docSnap) => {
      if (docSnap.exists()) {
        const data = docSnap.data();
        setWaterLiters(data.waterLiters || 0);
        setFoodCalories(data.foodCalories || 0);
      } else {
        // Init with default values if none exist
        setDoc(resourcesRef, { waterLiters: 100, foodCalories: 80000 });
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, [simActive, simSpeed]);

  const popCount = typeof population === 'number' && population > 0 ? population : 1;
  const dailyWater = waterLiters / popCount;
  const dailyFood = foodCalories / popCount;

  // Survival Duration
  const waterDays = waterLiters / (popCount * 2);
  const foodDays = foodCalories / (popCount * 1200);
  const totalDurationDays = Math.min(waterDays, foodDays);

  const handleUpdate = async (type: 'water' | 'food', amount: number) => {
    if (isMockFirebase) {
      if (type === 'water') setWaterLiters(w => Math.max(0, w + amount));
      if (type === 'food') setFoodCalories(f => Math.max(0, f + amount));
      return;
    }
    
    const resourcesRef = doc(db, 'resources', 'current');
    try {
      await updateDoc(resourcesRef, {
        [type === 'water' ? 'waterLiters' : 'foodCalories']: increment(amount)
      });
    } catch (error) {
      console.error("Failed to update resources:", error);
    }
  };

  // Warning thresholds
  const isWaterWarning = dailyWater < 2;
  const isFoodWarning = dailyFood < 1200;
  const showWarning = isWaterWarning || isFoodWarning;

  if (loading) {
    return (
      <div className="terminal-container">
        <div className="scanline"></div>
        <div className="glitch" style={{ textAlign: "center", fontSize: "1.5rem" }}>
          INITIALIZING SCANNERS...
        </div>
      </div>
    );
  }

  return (
    <div className={`terminal-container ${showWarning ? 'warning-flash' : ''}`}>
      <div className="scanline"></div>
      
      <header className="terminal-header" style={{ minHeight: '3.5rem', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <h1 className={showWarning ? 'glitch' : ''} style={{ whiteSpace: 'nowrap' }}>
          {showWarning ? <AlertTriangle className="inline mr-2" /> : <Database className="inline mr-2" />}
          Survival Calculator <span style={{ opacity: showWarning ? 1 : 0, transition: 'opacity 0.2s' }}>- CRITICAL ALERT</span>
        </h1>
      </header>

      <div className="input-group">
        <label htmlFor="population">CURRENT SETTLEMENT POPULATION</label>
        <input 
          id="population"
          type="number" 
          min="1"
          value={population}
          onChange={(e) => setPopulation(e.target.value ? parseInt(e.target.value) : '')}
          placeholder="0"
        />
        <div className="settlement-visualizer">
          {Array.from({ length: Math.min(popCount, 400) }).map((_, i) => (
            <User key={i} size={14} className="person-icon" />
          ))}
          {popCount > 400 && <div style={{ width: '100%', textAlign: 'center', marginTop: '0.5rem', color: 'var(--text-muted)' }}>+ {popCount - 400} ADDITIONAL SURVIVORS...</div>}
        </div>
      </div>

      <div className="data-panel">
        <div className="data-card">
          <div>TOTAL WATER</div>
          <input 
            type="number" 
            className="resource-input"
            value={waterLiters}
            readOnly={simActive}
            onChange={(e) => setWaterLiters(parseInt(e.target.value) || 0)}
          />
          <div className="unit">Liters</div>
          <div className="resource-controls">
            <button className="control-btn" onClick={() => handleUpdate('water', 10)}><Plus size={16}/></button>
            <button className="control-btn danger" onClick={() => handleUpdate('water', -10)}><Minus size={16}/></button>
          </div>
        </div>
        <div className="data-card">
          <div>TOTAL RATIONS</div>
          <input 
            type="number" 
            className="resource-input"
            value={foodCalories}
            readOnly={simActive}
            onChange={(e) => setFoodCalories(parseInt(e.target.value) || 0)}
          />
          <div className="unit">Calories</div>
          <div className="resource-controls">
            <button className="control-btn" onClick={() => handleUpdate('food', 1000)}><Plus size={16}/></button>
            <button className="control-btn danger" onClick={() => handleUpdate('food', -1000)}><Minus size={16}/></button>
          </div>
        </div>
      </div>

      <div className="calculations">
        <div className="calc-row">
          <span>DAILY WATER ALLOCATION:</span>
          <span className={`calc-value ${isWaterWarning ? 'glitch' : ''}`}>
            {dailyWater.toFixed(1)} L/person
          </span>
        </div>
        <div className="calc-row">
          <span>DAILY FOOD ALLOCATION:</span>
          <span className={`calc-value ${isFoodWarning ? 'glitch' : ''}`}>
            {dailyFood.toFixed(0)} kcal/person
          </span>
        </div>
        <div className="calc-row" style={{ marginTop: '1rem', paddingTop: '1rem', borderTop: '1px solid var(--text-muted)' }}>
          <span>EST. SURVIVAL DURATION:</span>
          <span className={`calc-value ${totalDurationDays < 3 ? 'glitch' : ''}`}>
            {totalDurationDays.toFixed(1)} DAYS
          </span>
        </div>
      </div>

      <footer className="terminal-footer">
        {isMockFirebase && (
          <div className="simulation-controls" style={{ marginBottom: '1.5rem', border: '1px dashed var(--text-muted)', padding: '1rem' }}>
             <div style={{ marginBottom: '1rem', fontWeight: 'bold' }}>MOCK SIMULATION CONTROLS</div>
             <div style={{ display: 'flex', justifyContent: 'center', gap: '1rem', alignItems: 'center' }}>
               <button className="control-btn" onClick={() => setSimActive(!simActive)} style={{ width: '80px', display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
                 {simActive ? <><Pause size={16} className="mr-1"/> PAUSE</> : <><Play size={16} className="mr-1"/> PLAY</>}
               </button>
               <span style={{ margin: '0 0.5rem', color: 'var(--text-muted)' }}>|</span>
               <button className="control-btn" onClick={() => setSimSpeed(1)} style={{ background: simSpeed === 1 ? 'var(--text-main)' : 'transparent', color: simSpeed === 1 ? 'var(--bg-color)' : 'var(--text-main)' }}>1x</button>
               <button className="control-btn" onClick={() => setSimSpeed(5)} style={{ background: simSpeed === 5 ? 'var(--text-main)' : 'transparent', color: simSpeed === 5 ? 'var(--bg-color)' : 'var(--text-main)' }}>5x</button>
               <button className="control-btn" onClick={() => setSimSpeed(20)} style={{ background: simSpeed === 20 ? 'var(--text-main)' : 'transparent', color: simSpeed === 20 ? 'var(--bg-color)' : 'var(--text-main)' }}>20x</button>
             </div>
          </div>
        )}
        
        {isMockFirebase && <p>WARNING: FIREBASE OFFLINE. USING MOCK SCANNERS.</p>}
        {showWarning && <p className="glitch mt-2">EMERGENCY: RATIONS BELOW SUSTAINABILITY THRESHOLD</p>}
      </footer>
    </div>
  );
}

export default App;
