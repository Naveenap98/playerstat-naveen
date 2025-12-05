import React, { useState, useEffect, useRef } from 'react';
import Layout from './Layout'; // Import the Layout component
import '../styles/LiveInsights.css';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSearch, faFilter, faArrowRight } from '@fortawesome/free-solid-svg-icons';

function getRandomStat(min = 40, max = 100) {
  return Math.floor(Math.random() * (max - min + 1)) + min;
}

function getBarColor(value) {
  if (value > 60) return '#2CBD65';
  if (value > 30) return '#E7B308';
  return '#E74C3C';
}

function LiveInsights() {
  const [sortBy, setSortBy] = useState('');
  const [stats1, setStats1] = useState({
    energy: getRandomStat(),
    fitness: getRandomStat(),
    hydration: getRandomStat(),
    heartRate: getRandomStat(),
  });
  const [stats2, setStats2] = useState({
    energy: getRandomStat(),
    fitness: getRandomStat(),
    hydration: getRandomStat(),
    heartRate: getRandomStat(),
  });
  const notifiedStatsRef1 = useRef({});
  const notifiedStatsRef2 = useRef({});

  // Create players array with all data
  const players = [
    {
      id: 1,
      name: 'EMMET MATHEWS',
      role: 'MF #7',
      image: require('../images/emmet-mathews.png'),
      stats: stats1,
      notifiedStatsRef: notifiedStatsRef1,
      playerKey: 'EMMET MATHEWS'
    },
    {
      id: 2,
      name: 'JASON ROY',
      role: 'FW #12',
      image: require('../images/emmet-mathews-small.png'),
      stats: stats2,
      notifiedStatsRef: notifiedStatsRef2,
      playerKey: 'JASON ROY'
    }
  ];

  // Sort players based on selected criteria
  const sortedPlayers = [...players].sort((a, b) => {
    if (!sortBy) return 0;
    
    const statKey = sortBy === 'heart_rate' ? 'heartRate' : sortBy;
    const aValue = a.stats[statKey];
    const bValue = b.stats[statKey];
    
    return bValue - aValue; // Sort in descending order (highest first)
  });

  useEffect(() => {
    const interval = setInterval(() => {
      setStats1(prev => {
        const allZero = prev.energy === 0 && prev.fitness === 0 && prev.hydration === 0 && prev.heartRate === 0;
        if (allZero) {
          notifiedStatsRef1.current = {};
          return { energy: 100, fitness: 100, hydration: 100, heartRate: 100 };
        }
        const lowStats = [];
        if (prev.energy < 30 && !notifiedStatsRef1.current.energy) { lowStats.push('Energy'); notifiedStatsRef1.current.energy = true; }
        if (prev.fitness < 30 && !notifiedStatsRef1.current.fitness) { lowStats.push('Fitness'); notifiedStatsRef1.current.fitness = true; }
        if (prev.hydration < 30 && !notifiedStatsRef1.current.hydration) { lowStats.push('Hydration'); notifiedStatsRef1.current.hydration = true; }
        if (prev.heartRate < 30 && !notifiedStatsRef1.current.heartRate) { lowStats.push('Heart Rate'); notifiedStatsRef1.current.heartRate = true; }
        if (lowStats.length > 0) {
          window.dispatchEvent(new CustomEvent('low-player-stat', {
            detail: { stats: lowStats, player: 'EMMET MATHEWS' }
          }));
        }
        return {
          energy: Math.max(0, prev.energy - Math.floor(Math.random() * 3 + 1)),
          fitness: Math.max(0, prev.fitness - Math.floor(Math.random() * 3 + 1)),
          hydration: Math.max(0, prev.hydration - Math.floor(Math.random() * 3 + 1)),
          heartRate: Math.max(0, prev.heartRate - Math.floor(Math.random() * 3 + 1)),
        };
      });
      setStats2(prev => {
        const allZero = prev.energy === 0 && prev.fitness === 0 && prev.hydration === 0 && prev.heartRate === 0;
        if (allZero) {
          notifiedStatsRef2.current = {};
          return { energy: 100, fitness: 100, hydration: 100, heartRate: 100 };
        }
        const lowStats = [];
        if (prev.energy < 30 && !notifiedStatsRef2.current.energy) { lowStats.push('Energy'); notifiedStatsRef2.current.energy = true; }
        if (prev.fitness < 30 && !notifiedStatsRef2.current.fitness) { lowStats.push('Fitness'); notifiedStatsRef2.current.fitness = true; }
        if (prev.hydration < 30 && !notifiedStatsRef2.current.hydration) { lowStats.push('Hydration'); notifiedStatsRef2.current.hydration = true; }
        if (prev.heartRate < 30 && !notifiedStatsRef2.current.heartRate) { lowStats.push('Heart Rate'); notifiedStatsRef2.current.heartRate = true; }
        if (lowStats.length > 0) {
          window.dispatchEvent(new CustomEvent('low-player-stat', {
            detail: { stats: lowStats, player: 'JASON ROY' }
          }));
        }
        return {
          energy: Math.max(0, prev.energy - Math.floor(Math.random() * 3 + 1)),
          fitness: Math.max(0, prev.fitness - Math.floor(Math.random() * 3 + 1)),
          hydration: Math.max(0, prev.hydration - Math.floor(Math.random() * 3 + 1)),
          heartRate: Math.max(0, prev.heartRate - Math.floor(Math.random() * 3 + 1)),
        };
      });
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const handleSortChange = (e) => {
    setSortBy(e.target.value);
  };

  return (
    <Layout 
      pageTitle="LIVE PLAYER INSIGHTS" 
      pageSubtitle="Real-time performance analytics and statistics"
    >
      <div className="lij-content">
        <div className="lij-searchbar-row">
          <div className="lij-searchbar">
            <FontAwesomeIcon icon={faSearch} style={{ marginRight: '8px' }} />
            <input
              type="text"
              className="lij-searchbar-input"
              placeholder="Search"
              style={{ background: 'transparent', border: 'none', color: '#fff', outline: 'none', width: '100%' }}
            />
          </div>
          <div className="lij-sortby-wrapper">
            <FontAwesomeIcon icon={faFilter} style={{ marginRight: '8px' }} />
            <select className="lij-sortby" value={sortBy} onChange={handleSortChange}>
              <option value="">Sort by</option>
              <option value="energy">Energy</option>
              <option value="fitness">Fitness</option>
              <option value="hydration">Hydration</option>
              <option value="heart_rate">Heart Rate</option>
            </select>
          </div>
        </div>
        
        {sortedPlayers.map((player) => (
          <div key={player.id} className="lij-blur-box">
            <div className="lij-player-card">
              <div className="lij-player-img-section">
                <div className="lij-player-img-bg">
                  <img src={player.image} alt="Player" className="lij-player-img" />
                </div>
              </div>
              <div className="lij-player-info-section" style={{ flexDirection: 'row', alignItems: 'center', gap: '32px' }}>
                <div style={{ display: 'flex', flexDirection: 'column', minWidth: 160 }}>
                  <div className="lij-player-name">{player.name}</div>
                  <div className="lij-player-role">{player.role}</div>
                </div>
                <div className="lij-player-stats-row" style={{ display: 'flex', gap: '32px', flex: 1, justifyContent: 'space-between' }}>
                  <div className="lij-stat-block" style={{ flex: 1, margin: '0 8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <span className="lij-stat-bar-value">{player.stats.energy}%</span>
                    </div>
                    <div className="lij-stat-bar-outer">
                      <div className="lij-stat-bar-fill" style={{ width: `${player.stats.energy}%`, background: getBarColor(player.stats.energy) }}></div>
                    </div>
                    <div className="lij-stat-bar-label">Energy</div>
                  </div>
                  <div className="lij-stat-block" style={{ flex: 1, margin: '0 8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <span className="lij-stat-bar-value">{player.stats.fitness}%</span>
                    </div>
                    <div className="lij-stat-bar-outer">
                      <div className="lij-stat-bar-fill" style={{ width: `${player.stats.fitness}%`, background: getBarColor(player.stats.fitness) }}></div>
                    </div>
                    <div className="lij-stat-bar-label">Fitness</div>
                  </div>
                  <div className="lij-stat-block" style={{ flex: 1, margin: '0 8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <span className="lij-stat-bar-value">{player.stats.hydration}%</span>
                    </div>
                    <div className="lij-stat-bar-outer">
                      <div className="lij-stat-bar-fill" style={{ width: `${player.stats.hydration}%`, background: getBarColor(player.stats.hydration) }}></div>
                    </div>
                    <div className="lij-stat-bar-label">Hydration</div>
                  </div>
                  <div className="lij-stat-block" style={{ flex: 1, margin: '0 8px' }}>
                    <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
                      <span className="lij-stat-bar-value">{player.stats.heartRate}%</span>
                    </div>
                    <div className="lij-stat-bar-outer">
                      <div className="lij-stat-bar-fill" style={{ width: `${player.stats.heartRate}%`, background: getBarColor(player.stats.heartRate) }}></div>
                    </div>
                    <div className="lij-stat-bar-label">Heart Rate</div>
                  </div>
                </div>
              </div>
              <div className="lij-player-action-section">
                <button className="lij-view-more-btn">
                  View More <FontAwesomeIcon icon={faArrowRight} style={{ marginLeft: 8 }} />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </Layout>
  );
}

export default LiveInsights;