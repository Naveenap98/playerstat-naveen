import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { useNavigate } from 'react-router-dom';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
} from 'chart.js';
import mqtt from 'mqtt';

// Register ChartJS components
ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

// Helper function to get data from localStorage
const getStoredData = (deviceId) => {
  try {
    const storedData = localStorage.getItem(`accelerometerData_${deviceId}`);
    const storedTimestamps = localStorage.getItem(`timestamps_${deviceId}`);
    return {
      data: storedData ? JSON.parse(storedData) : { X: [], Y: [], Z: [] },
      timestamps: storedTimestamps ? JSON.parse(storedTimestamps) : []
    };
  } catch (error) {
    console.error('Error reading from localStorage:', error);
    return { data: { X: [], Y: [], Z: [] }, timestamps: [] };
  }
};

// Helper function to save data to localStorage
const saveData = (deviceId, data, timestamps) => {
  try {
    localStorage.setItem(`accelerometerData_${deviceId}`, JSON.stringify(data));
    localStorage.setItem(`timestamps_${deviceId}`, JSON.stringify(timestamps));
  } catch (error) {
    console.error('Error saving to localStorage:', error);
  }
};

const Graph = () => {
  const [selectedDevice1, setSelectedDevice1] = useState('001');
  const [selectedDevice2, setSelectedDevice2] = useState('002');
  const navigate = useNavigate();
  const [mqttClient, setMqttClient] = useState(null);
  const [deviceStatus, setDeviceStatus] = useState({});
  const MAX_DATA_POINTS = 1200; // Maximum number of data points to show

  // Initialize state with stored data for both devices
  const { data: storedData1, timestamps: storedTimestamps1 } = getStoredData(selectedDevice1);
  const { data: storedData2, timestamps: storedTimestamps2 } = getStoredData(selectedDevice2);
  
  // State for storing historical data for both devices
  const [sensorData1, setSensorData1] = useState({
    accelerometer: storedData1
  });
  const [sensorData2, setSensorData2] = useState({
    accelerometer: storedData2
  });

  // State for timestamps for both devices
  const [timestamps1, setTimestamps1] = useState(storedTimestamps1);
  const [timestamps2, setTimestamps2] = useState(storedTimestamps2);

  // Function to trim arrays to max length
  const trimArrays = (arr1, arr2, arr3, timestamps) => {
    if (arr1.length > MAX_DATA_POINTS) {
      return {
        X: arr1.slice(-MAX_DATA_POINTS),
        Y: arr2.slice(-MAX_DATA_POINTS),
        Z: arr3.slice(-MAX_DATA_POINTS),
        timestamps: timestamps.slice(-MAX_DATA_POINTS)
      };
    }
    return { X: arr1, Y: arr2, Z: arr3, timestamps };
  };

  // Function to clear data for a specific device
  const clearData = (deviceId) => {
    const emptyData = { X: [], Y: [], Z: [] };
    if (deviceId === selectedDevice1) {
      setSensorData1({ accelerometer: emptyData });
      setTimestamps1([]);
      saveData(selectedDevice1, emptyData, []);
    } else {
      setSensorData2({ accelerometer: emptyData });
      setTimestamps2([]);
      saveData(selectedDevice2, emptyData, []);
    }
  };

  // Update stored data when devices change
  useEffect(() => {
    const { data: data1, timestamps: timestamps1 } = getStoredData(selectedDevice1);
    const { data: data2, timestamps: timestamps2 } = getStoredData(selectedDevice2);
    setSensorData1({ accelerometer: data1 });
    setSensorData2({ accelerometer: data2 });
    setTimestamps1(timestamps1);
    setTimestamps2(timestamps2);
  }, [selectedDevice1, selectedDevice2]);

  // MQTT Configuration
  const MQTT_CLIENT_ID = 'graph-dashboard-' + Math.random().toString(16).substring(2, 8);
  const MQTT_TOPICS = [
    '+/acc',
    '+/UnitStatus'
  ];

  // Initialize MQTT connection
  useEffect(() => {
    const currentHost = window.location.hostname;
    const mqttUrl = `mqtt://${currentHost}:8083`;

    const client = mqtt.connect(mqttUrl, {
      clientId: MQTT_CLIENT_ID,
      clean: true,
      connectTimeout: 4000,
      reconnectPeriod: 1000
    });

    client.on('connect', () => {
      console.log('Connected to MQTT broker');
      MQTT_TOPICS.forEach(topic => {
        client.subscribe(topic, (err) => {
          if (!err) console.log(`Subscribed to ${topic}`);
        });
      });
    });

    client.on('message', (topic, message) => {
      const topicParts = topic.split('/');
      const deviceId = topicParts[0];
      const sensorType = topicParts[1];

      if (deviceId !== selectedDevice1 && deviceId !== selectedDevice2) return;

      if (sensorType === 'UnitStatus') {
        const status = message.toString().trim();
        const isOnline = status === '1';
        setDeviceStatus(prev => ({ ...prev, [deviceId]: isOnline }));
        return;
      }

      if (sensorType === 'acc') {
        const accParts = message.toString().split('/');
        if (accParts.length >= 3) {
          const timestamp = new Date().toLocaleTimeString();
          const newData = {
            X: [...(deviceId === selectedDevice1 ? sensorData1.accelerometer.X : sensorData2.accelerometer.X), Number(accParts[0])],
            Y: [...(deviceId === selectedDevice1 ? sensorData1.accelerometer.Y : sensorData2.accelerometer.Y), Number(accParts[1])],
            Z: [...(deviceId === selectedDevice1 ? sensorData1.accelerometer.Z : sensorData2.accelerometer.Z), Number(accParts[2])]
          };
          
          if (deviceId === selectedDevice1) {
            const trimmedData = trimArrays(newData.X, newData.Y, newData.Z, [...timestamps1, timestamp]);
            setSensorData1(prev => ({
              ...prev,
              accelerometer: {
                X: trimmedData.X,
                Y: trimmedData.Y,
                Z: trimmedData.Z
              }
            }));
            setTimestamps1(trimmedData.timestamps);
            saveData(selectedDevice1, {
              X: trimmedData.X,
              Y: trimmedData.Y,
              Z: trimmedData.Z
            }, trimmedData.timestamps);
          } else {
            const trimmedData = trimArrays(newData.X, newData.Y, newData.Z, [...timestamps2, timestamp]);
            setSensorData2(prev => ({
              ...prev,
              accelerometer: {
                X: trimmedData.X,
                Y: trimmedData.Y,
                Z: trimmedData.Z
              }
            }));
            setTimestamps2(trimmedData.timestamps);
            saveData(selectedDevice2, {
              X: trimmedData.X,
              Y: trimmedData.Y,
              Z: trimmedData.Z
            }, trimmedData.timestamps);
          }
        }
      }
    });

    setMqttClient(client);

    return () => {
      if (client) {
        MQTT_TOPICS.forEach(topic => client.unsubscribe(topic));
        client.end();
      }
    };
  }, [selectedDevice1, selectedDevice2, timestamps1, timestamps2, sensorData1, sensorData2]);

  // Chart options
  const chartOptions = {
    responsive: true,
    animation: {
      duration: 0
    },
    scales: {
      y: {
        beginAtZero: false,
        title: {
          display: true,
          text: 'Acceleration (g)',
          color: 'rgba(255, 255, 255, 0.7)',
          font: {
            size: 12,
            weight: '500'
          }
        },
        grid: {
          color: 'rgba(255, 255, 255, 0.1)',
          drawBorder: false
        },
        ticks: {
          color: 'rgba(255, 255, 255, 0.7)',
          font: {
            size: 11
          },
          callback: function(value) {
            return value.toFixed(1);
          }
        },
        suggestedMin: -16,
        suggestedMax: 16
      },
      x: {
        title: {
          display: true,
          text: 'Time',
          color: 'rgba(255, 255, 255, 0.7)',
          font: {
            size: 12,
            weight: '500'
          }
        },
        grid: {
          color: 'rgba(255, 255, 255, 0.1)',
          drawBorder: false
        },
        ticks: {
          color: 'rgba(255, 255, 255, 0.7)',
          font: {
            size: 11
          },
          maxRotation: 45,
          minRotation: 45
        }
      }
    },
    plugins: {
      legend: {
        position: 'top',
        labels: {
          color: 'rgba(255, 255, 255, 0.7)',
          font: {
            size: 12,
            weight: '500'
          },
          usePointStyle: true,
          pointStyle: 'circle'
        }
      },
      tooltip: {
        backgroundColor: 'rgba(26, 33, 66, 0.9)',
        titleColor: 'rgba(255, 255, 255, 0.9)',
        bodyColor: 'rgba(255, 255, 255, 0.7)',
        borderColor: 'rgba(255, 255, 255, 0.1)',
        borderWidth: 1,
        padding: 12,
        cornerRadius: 8,
        displayColors: true,
        usePointStyle: true,
        callbacks: {
          label: function(context) {
            return `${context.dataset.label}: ${context.parsed.y.toFixed(2)}g`;
          }
        }
      }
    },
    interaction: {
      intersect: false,
      mode: 'index'
    },
    elements: {
      line: {
        tension: 0.4,
        borderWidth: 2
      },
      point: {
        radius: 0,
        hitRadius: 10,
        hoverRadius: 0,
        hoverBorderWidth: 0
      }
    }
  };

  // Function to calculate dynamic scale
  const calculateScale = (data) => {
    const allValues = [...data.X, ...data.Y, ...data.Z];
    const max = Math.max(...allValues);
    const min = Math.min(...allValues);
    const padding = (max - min) * 0.1; // 10% padding
    return {
      min: Math.floor(min - padding),
      max: Math.ceil(max + padding)
    };
  };

  // Chart data for accelerometer
  const createAccelerometerData = (deviceId, data, timestamps) => {
    const scale = calculateScale(data);
    return {
      labels: timestamps,
      datasets: [
        {
          label: 'X-axis',
          data: data.X,
          borderColor: 'rgb(255, 99, 132)',
          backgroundColor: 'rgba(255, 99, 132, 0.1)',
          borderWidth: 2,
          fill: false,
          pointRadius: 0,
          pointHoverRadius: 0
        },
        {
          label: 'Y-axis',
          data: data.Y,
          borderColor: 'rgb(54, 162, 235)',
          backgroundColor: 'rgba(54, 162, 235, 0.1)',
          borderWidth: 2,
          fill: false,
          pointRadius: 0,
          pointHoverRadius: 0
        },
        {
          label: 'Z-axis',
          data: data.Z,
          borderColor: 'rgb(75, 192, 192)',
          backgroundColor: 'rgba(75, 192, 192, 0.1)',
          borderWidth: 2,
          fill: false,
          pointRadius: 0,
          pointHoverRadius: 0
        }
      ]
    };
  };

  const accelerometerData1 = createAccelerometerData(selectedDevice1, sensorData1.accelerometer, timestamps1);
  const accelerometerData2 = createAccelerometerData(selectedDevice2, sensorData2.accelerometer, timestamps2);

  // Create dynamic options for each chart
  const createChartOptions = (data) => {
    const scale = calculateScale(data);
    return {
      ...chartOptions,
      scales: {
        ...chartOptions.scales,
        y: {
          ...chartOptions.scales.y,
          min: scale.min,
          max: scale.max
        }
      }
    };
  };

  return (
    <Layout
      pageTitle={
        <div className="tm-heading-container">
          <div className="tm-heading-wrapper">
            <span>Data Visualization</span>
            <div className="tm-status-indicator" style={{ fontSize: '0.45em' }}>
              <svg
                width="8"
                height="8"
                viewBox="0 0 24 24"
                style={{
                  fill: deviceStatus[selectedDevice1] ? '#4ade80' : '#f87171',
                  animation: 'pulseAnimation 2s infinite',
                  marginRight: '3px'
                }}
              >
                <circle cx="12" cy="12" r="6" />
              </svg>
              <span style={{ 
                color: deviceStatus[selectedDevice1] ? '#4ade80' : '#f87171',
                fontWeight: '500',
                marginRight: '20px'
              }}>
                Device {selectedDevice1} - {deviceStatus[selectedDevice1] ? 'Online' : 'Offline'}
              </span>
              <svg
                width="8"
                height="8"
                viewBox="0 0 24 24"
                style={{
                  fill: deviceStatus[selectedDevice2] ? '#4ade80' : '#f87171',
                  animation: 'pulseAnimation 2s infinite',
                  marginRight: '3px'
                }}
              >
                <circle cx="12" cy="12" r="6" />
              </svg>
              <span style={{ 
                color: deviceStatus[selectedDevice2] ? '#4ade80' : '#f87171',
                fontWeight: '500'
              }}>
                Device {selectedDevice2} - {deviceStatus[selectedDevice2] ? 'Online' : 'Offline'}
              </span>
            </div>
          </div>
          <div className="tm-heading-wrapper" style={{ marginTop: '10px' }}>
            <div className="tm-device-selector" style={{ display: 'flex', gap: '10px' }}>
              <select 
                value={selectedDevice1} 
                onChange={(e) => setSelectedDevice1(e.target.value)}
                className="tm-device-select"
              >
                {Array.from({ length: 11 }, (_, i) => {
                  const deviceId = (i + 1).toString().padStart(3, '0');
                  return (
                    <option key={deviceId} value={deviceId}>
                      Device {deviceId}
                    </option>
                  );
                })}
              </select>
              <select 
                value={selectedDevice2} 
                onChange={(e) => setSelectedDevice2(e.target.value)}
                className="tm-device-select"
              >
                {Array.from({ length: 11 }, (_, i) => {
                  const deviceId = (i + 1).toString().padStart(3, '0');
                  return (
                    <option key={deviceId} value={deviceId}>
                      Device {deviceId}
                    </option>
                  );
                })}
              </select>
            </div>
            <div className="tm-button-group">
              <button 
                className="tm-track-buttons" 
                onClick={() => clearData(selectedDevice1)}
                style={{ backgroundColor: '#dc2626' }}
              >
                Clear Device {selectedDevice1}
              </button>
              <button 
                className="tm-track-buttons" 
                onClick={() => clearData(selectedDevice2)}
                style={{ backgroundColor: '#dc2626' }}
              >
                Clear Device {selectedDevice2}
              </button>
              <button className="tm-track-buttons" onClick={() => navigate('/test-mode')}>
                Back
              </button>
            </div>
          </div>
        </div>
      }
      pageSubtitle=""
    >
      <div style={{ 
        padding: '20px 0px 20px 0px',
        width: '100%',
        maxWidth: '100%',
        overflow: 'hidden',
        display: 'flex',
        flexDirection: 'row',
        flexWrap: 'wrap',
        gap: '20px'
      }}>
        <div style={{ 
          flex: '1 1 500px',
          minWidth: '300px',
          backgroundColor: 'rgba(26, 33, 66, 0.8)',
          backdropFilter: 'blur(30px)',
          filter: 'brightness(1.15)',
          borderRadius: '12px',
          padding: '20px',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          height: '50vh',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <div style={{
            flex: 1,
            width: '100%',
            height: '100%',
            position: 'relative'
          }}>
            <Line 
              options={{
                ...createChartOptions(sensorData1.accelerometer),
                maintainAspectRatio: false,
                responsive: true
              }}
              data={accelerometerData1} 
            />
          </div>
        </div>
        <div style={{ 
          flex: '1 1 500px',
          minWidth: '300px',
          backgroundColor: 'rgba(26, 33, 66, 0.8)',
          backdropFilter: 'blur(30px)',
          filter: 'brightness(1.15)',
          borderRadius: '12px',
          padding: '20px',
          boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1), 0 2px 4px -1px rgba(0, 0, 0, 0.06)',
          height: '50vh',
          display: 'flex',
          flexDirection: 'column'
        }}>
          <div style={{
            flex: 1,
            width: '100%',
            height: '100%',
            position: 'relative'
          }}>
            <Line 
              options={{
                ...createChartOptions(sensorData2.accelerometer),
                maintainAspectRatio: false,
                responsive: true
              }}
              data={accelerometerData2} 
            />
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default Graph; 