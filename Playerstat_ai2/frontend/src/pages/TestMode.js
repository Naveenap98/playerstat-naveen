import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Layout from '../components/Layout';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import mqtt from 'mqtt';
import 'react-circular-progressbar/dist/styles.css';
import '../styles/SensorDashboard.css';
import api, { getPlayers, addPlayer, deletePlayer } from '../services/api';
import { FaPlus, FaUsers, FaCog, FaEllipsisH, FaUserPlus, FaUserFriends, FaCogs, FaUserCheck, FaFilePdf } from 'react-icons/fa';
import { generateReport } from '../services/reportService';
import DatePicker from 'react-datepicker';
import 'react-datepicker/dist/react-datepicker.css';

const mobileHeaderStyle = {
  '@media (max-width: 768px)': {
    flexDirection: 'column !important',
    alignItems: 'flex-start !important',
    gap: '4px !important'
  }
};

// Client ID remains the same
const MQTT_CLIENT_ID = 'sensor-dashboard-' + Math.random().toString(16).substring(2, 8);
const MQTT_TOPICS = [
  '+/acc',
  '+/gyro', 
  '+/magno',
  '+/ambient',
  '+/altitude',
  '+/lps',
  '+/bpm',
  '+/spo2',
  '+/bodyTemp',
  '+/btyVolt',
  '+/UnitStatus'
];

// List of all countries
const countryOptions = [
  "Afghanistan", "Albania", "Algeria", "Andorra", "Angola", "Antigua and Barbuda", "Argentina", "Armenia", "Australia", "Austria", "Azerbaijan",
  "Bahamas", "Bahrain", "Bangladesh", "Barbados", "Belarus", "Belgium", "Belize", "Benin", "Bhutan", "Bolivia", "Bosnia and Herzegovina", "Botswana", "Brazil", "Brunei", "Bulgaria", "Burkina Faso", "Burundi",
  "Cabo Verde", "Cambodia", "Cameroon", "Canada", "Central African Republic", "Chad", "Chile", "China", "Colombia", "Comoros", "Congo, Democratic Republic of the", "Congo, Republic of the", "Costa Rica", "Cote d'Ivoire", "Croatia", "Cuba", "Cyprus", "Czech Republic",
  "Denmark", "Djibouti", "Dominica", "Dominican Republic",
  "Ecuador", "Egypt", "El Salvador", "Equatorial Guinea", "Eritrea", "Estonia", "Eswatini", "Ethiopia",
  "Fiji", "Finland", "France",
  "Gabon", "Gambia", "Georgia", "Germany", "Ghana", "Greece", "Grenada", "Guatemala", "Guinea", "Guinea-Bissau", "Guyana",
  "Haiti", "Honduras", "Hungary",
  "Iceland", "India", "Indonesia", "Iran", "Iraq", "Ireland", "Israel", "Italy",
  "Jamaica", "Japan", "Jordan",
  "Kazakhstan", "Kenya", "Kiribati", "Korea, North", "Korea, South", "Kosovo", "Kuwait", "Kyrgyzstan",
  "Laos", "Latvia", "Lebanon", "Lesotho", "Liberia", "Libya", "Liechtenstein", "Lithuania", "Luxembourg",
  "Madagascar", "Malawi", "Malaysia", "Maldives", "Mali", "Malta", "Marshall Islands", "Mauritania", "Mauritius", "Mexico", "Micronesia", "Moldova", "Monaco", "Mongolia", "Montenegro", "Morocco", "Mozambique", "Myanmar (Burma)",
  "Namibia", "Nauru", "Nepal", "Netherlands", "New Zealand", "Nicaragua", "Niger", "Nigeria", "North Macedonia", "Norway",
  "Oman",
  "Pakistan", "Palau", "Palestine", "Panama", "Papua New Guinea", "Paraguay", "Peru", "Philippines", "Poland", "Portugal",
  "Qatar",
  "Romania", "Russia", "Rwanda",
  "Saint Kitts and Nevis", "Saint Lucia", "Saint Vincent and the Grenadines", "Samoa", "San Marino", "Sao Tome and Principe", "Saudi Arabia", "Senegal", "Serbia", "Seychelles", "Sierra Leone", "Singapore", "Slovakia", "Slovenia", "Solomon Islands", "Somalia", "South Africa", "South Sudan", "Spain", "Sri Lanka", "Sudan", "Suriname", "Sweden", "Switzerland", "Syria",
  "Taiwan", "Tajikistan", "Tanzania", "Thailand", "Timor-Leste", "Togo", "Tonga", "Trinidad and Tobago", "Tunisia", "Turkey", "Turkmenistan", "Tuvalu",
  "Uganda", "Ukraine", "United Arab Emirates", "United Kingdom", "United States", "Uruguay", "Uzbekistan",
  "Vanuatu", "Vatican City", "Venezuela", "Vietnam",
  "Yemen",
  "Zambia", "Zimbabwe"
];

const TestMode = () => {
  const navigate = useNavigate();
  
  // State for MQTT connection
  const [mqttBroker, setMqttBroker] = useState('');
  const [mqttClient, setMqttClient] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [deviceStatus, setDeviceStatus] = useState({});
  const [isLoading, setIsLoading] = useState(true);
  const [selectedDevice, setSelectedDevice] = useState('001');

  // State for player management
  const [showAddPlayerModal, setShowAddPlayerModal] = useState(false);
  const [showPlayersListModal, setShowPlayersListModal] = useState(false);
  const [players, setPlayers] = useState([]);
  const [newPlayer, setNewPlayer] = useState({
    name: '',
    age: '',
    weight: '',
    height: '',
    gender: 'M',
    position: '',
    jerseyNumber: '',
    country: '',
    image: null
  });
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [playerToDelete, setPlayerToDelete] = useState(null);

  // State for notification
  const [showNotification, setShowNotification] = useState(false);
  const [notificationMessage, setNotificationMessage] = useState('');

  // State for mobile management
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  // State for recording
  const [isRecording, setIsRecording] = useState(false);

  // State for report generation
  const [isGeneratingReport, setIsGeneratingReport] = useState(false);

  // State for date picker
  const [showDateModal, setShowDateModal] = useState(false);
  const [selectedReportDate, setSelectedReportDate] = useState(null);

  // Fetch players from the API
  const fetchPlayers = async () => {
    try {
      const data = await getPlayers();
      setPlayers(data);
    } catch (error) {
      console.error('Error in fetchPlayers:', error);
      // Show error in UI
      setNotificationMessage('Failed to fetch players. Please try again.');
      setShowNotification(true);
      setTimeout(() => setShowNotification(false), 3000);
    }
  };

  // Add new player
  const handleAddPlayer = async (e) => {
    e.preventDefault();
    try {
      await addPlayer(newPlayer);
      setShowAddPlayerModal(false);
      setNewPlayer({
        name: '',
        age: '',
        weight: '',
        height: '',
        gender: 'M',
        position: '',
        jerseyNumber: '',
        country: '',
        image: null
      });
      fetchPlayers(); // Refresh the players list
      
      // Show success notification
      setNotificationMessage('Player added successfully!');
      setShowNotification(true);
      setTimeout(() => setShowNotification(false), 3000);
    } catch (error) {
      console.error('Error in handleAddPlayer:', error);
      // Show error in UI
      setNotificationMessage('Failed to add player. Please try again.');
      setShowNotification(true);
      setTimeout(() => setShowNotification(false), 3000);
    }
  };

  // Update delete player function
  const handleDeletePlayer = async (playerId) => {
    setPlayerToDelete(playerId);
    setShowDeleteConfirm(true);
  };

  const confirmDelete = async () => {
    try {
      await deletePlayer(playerToDelete);
      fetchPlayers(); // Refresh the players list
      setShowDeleteConfirm(false);
      setPlayerToDelete(null);
      
      // Show success notification
      setNotificationMessage('Player deleted successfully!');
      setShowNotification(true);
      setTimeout(() => setShowNotification(false), 3000);
    } catch (error) {
      console.error('Error in confirmDelete:', error);
      // Show error in UI
      setNotificationMessage('Failed to delete player. Please try again.');
      setShowNotification(true);
      setTimeout(() => setShowNotification(false), 3000);
    }
  };

  // State for sensor data - now supporting multiple devices
  const [sensorData, setSensorData] = useState(() => {
    // Initialize data structure for all possible devices (001-011)
    const initialData = {};
    for (let i = 1; i <= 11; i++) {
      const deviceId = i.toString().padStart(3, '0');
      initialData[deviceId] = {
        accelerometer: { X: '0', Y: '0', Z: '0' },
        health: { heartRate: '0', spO2: '0', temperature: '0' },
        device: { battery: '0' },
        gyroscope: { X: '0', Y: '0', Z: '0' },
        magnetometer: { X: '0', Y: '0', Z: '0' },
        environmental: { temp: '0', humidity: '0', pressure: '0', altitude: '0' },
        gnss: {
          north: '0',
          east: '0',
          speed: '0',
          latitude: '0',
          longitude: '0',
          heading: '0'
        },
        lps: {
          anchor1: '0',
          anchor2: '0',
          anchor3: '0',
          anchor4: '0'
        }
      };
    }
    return initialData;
  });

  // Get the current host automatically
  useEffect(() => {
    // Get the hostname and port from current URL
    const currentHost = window.location.hostname;
    
    // Construct MQTT broker URL using the same hostname as the React app is served from
    // This assumes MQTT broker is on the same host as the web server
    const mqttUrl = `mqtt://${currentHost}:8083`;
    
    console.log('Detected MQTT broker address:', mqttUrl);
    setMqttBroker(mqttUrl);
    setIsLoading(false);
  }, []);

  // Initialize MQTT connection once we have the broker address
  useEffect(() => {
    if (!mqttBroker || isLoading) {
      return;
    }
    
    console.log('Initializing MQTT connection to', mqttBroker);
    
    // Initialize device status to offline
    setDeviceStatus(prev => {
      const initialStatus = {};
      for (let i = 1; i <= 11; i++) {
        const deviceId = i.toString().padStart(3, '0');
        initialStatus[deviceId] = 'offline';
      }
      return initialStatus;
    });
    
    // Create MQTT client
    const client = mqtt.connect(mqttBroker, {
      clientId: MQTT_CLIENT_ID,
      clean: true,
      connectTimeout: 4000,
      reconnectPeriod: 1000
    });
    
    // MQTT connection handlers
    client.on('connect', () => {
      console.log('Connected to MQTT broker');
      
      // Subscribe to all topics
      MQTT_TOPICS.forEach(topic => {
        client.subscribe(topic, (err) => {
          if (!err) {
            console.log(`Subscribed to ${topic}`);
          } else {
            console.error(`Failed to subscribe to ${topic}:`, err);
          }
        });
      });
    });
    
    // Handle connection errors
    client.on('error', (err) => {
      console.error('MQTT connection error:', err);
      setIsConnected(false);
    });
    
    // Handle reconnect
    client.on('reconnect', () => {
      console.log('Attempting to reconnect to MQTT broker');
      setIsConnected(false);
    });
    
    // Handle message reception
    client.on('message', (topic, message) => {
      const payload = message.toString();
      console.log(`Received message on topic ${topic}:`, payload);
      
      // Process received message based on topic
      const topicParts = topic.split('/');
      const deviceId = topicParts[0];
      const sensorType = topicParts[1];

      // Handle UnitStatus messages immediately and separately
      if (sensorType === 'UnitStatus') {
        console.log('UnitStatus message received:', {
          deviceId,
          payload,
          timestamp: new Date().toISOString()
        });

        const statusValue = payload.trim();
        if (statusValue === "1" || statusValue === "0") {
          const newStatus = statusValue === "1" ? 'online' : 'offline';
          console.log(`Immediate status update for device ${deviceId}: ${newStatus}`);
          
          // Update status immediately
          setDeviceStatus(prev => {
            const updated = { ...prev, [deviceId]: newStatus };
            console.log('New device statuses:', updated);
            return updated;
          });

          // Update connection status if this is the selected device
          if (deviceId === selectedDevice) {
            setIsConnected(statusValue === "1");
          }
        } else {
          console.warn(`Invalid UnitStatus value received: ${statusValue}`);
        }
        return;
      }

      // Process other sensor messages
      processMessage(topic, payload);
    });
    
    // Save client reference
    setMqttClient(client);
    
    // Cleanup on component unmount
    return () => {
      console.log('Cleaning up MQTT connection');
      if (client) {
        MQTT_TOPICS.forEach(topic => client.unsubscribe(topic));
        client.end();
      }
    };
  }, [mqttBroker, isLoading]);

  // Process incoming MQTT messages
  const processMessage = (topic, payload) => {
    const topicParts = topic.split('/');
    const deviceId = topicParts[0];
    const sensorType = topicParts[1];
    
    try {
      switch (sensorType) {
        case 'acc':
          // Handle accelerometer data
          const accParts = payload.split('/');
          if (accParts.length >= 3) {
            const x = Number(accParts[0]).toFixed(2);
            const y = Number(accParts[1]).toFixed(2);
            const z = Number(accParts[2]).toFixed(2);
            
            setSensorData(prevData => ({
              ...prevData,
              [deviceId]: {
                ...prevData[deviceId],
                accelerometer: { X: x, Y: y, Z: z }
              }
            }));
          }
          break;
          
        case 'gyro':
          // Expected format: "x/y/z"
          const gyroParts = payload.split('/');
          if (gyroParts.length >= 3) {
            const x = Number(gyroParts[0]).toFixed(2);
            const y = Number(gyroParts[1]).toFixed(2);
            const z = Number(gyroParts[2]).toFixed(2);
            
            setSensorData(prevData => ({
              ...prevData,
              [deviceId]: {
                ...prevData[deviceId],
                gyroscope: { X: x, Y: y, Z: z }
              }
            }));
          }
          break;
          
        case 'magno':
          // Expected format: "x/y/z"
          const magnoParts = payload.split('/');
          if (magnoParts.length >= 3) {
            const x = Number(magnoParts[0]).toFixed(2);
            const y = Number(magnoParts[1]).toFixed(2);
            const z = Number(magnoParts[2]).toFixed(2);
            
            setSensorData(prevData => ({
              ...prevData,
              [deviceId]: {
                ...prevData[deviceId],
                magnetometer: { X: x, Y: y, Z: z }
              }
            }));
          }
          break;
          
        case 'ambient':
          // Format: "temp/pressure/humidity" 
          const ambientParts = payload.split('/');
          if (ambientParts.length >= 3) {
            const temp = Number(ambientParts[0]).toFixed(2);
            const pressure = Number(ambientParts[1]).toFixed(2);
            const humidity = Number(ambientParts[2]).toFixed(2);
            
            setSensorData(prevData => ({
              ...prevData,
              [deviceId]: {
                ...prevData[deviceId],
                environmental: { 
                  ...prevData[deviceId].environmental,
                  temp, 
                  pressure, 
                  humidity 
                }
              }
            }));
          }
          break;
        
        case 'altitude':
          // Format: "altitude_value"
          const altitude = Number(payload).toFixed(2);
          
          setSensorData(prevData => ({
            ...prevData,
            [deviceId]: {
              ...prevData[deviceId],
              environmental: { 
                ...(prevData[deviceId]?.environmental || {}),
                altitude 
              }
            }
          }));
          break;
        
        case 'lps':
          // Format: "anchor1/anchor2/anchor3/anchor4"
          const lpsParts = payload.split('/');
          if (lpsParts.length >= 4) {
            const anchor1 = Number(lpsParts[0]).toFixed(2);
            const anchor2 = Number(lpsParts[1]).toFixed(2);
            const anchor3 = Number(lpsParts[2]).toFixed(2);
            const anchor4 = Number(lpsParts[3]).toFixed(2);
            
            setSensorData(prevData => ({
              ...prevData,
              [deviceId]: {
                ...prevData[deviceId],
                lps: { anchor1, anchor2, anchor3, anchor4 }
              }
            }));
          }
          break;
        
        case 'bpm':
          // Format: "heart_rate"
          const heartRate = Number(payload).toFixed(2);
          
          setSensorData(prevData => ({
            ...prevData,
            [deviceId]: {
              ...prevData[deviceId],
              health: { 
                ...prevData[deviceId].health,
                heartRate 
              }
            }
          }));
          break;
        
        case 'spo2':
          // Format: "spo2_value"
          const spO2 = Number(payload).toFixed(2);
          
          setSensorData(prevData => ({
            ...prevData,
            [deviceId]: {
              ...prevData[deviceId],
              health: { 
                ...prevData[deviceId].health,
                spO2 
              }
            }
          }));
          break;
        
        case 'bodyTemp':
          // Format: "temperature"
          const temperature = Number(payload).toFixed(2);
          
          setSensorData(prevData => ({
            ...prevData,
            [deviceId]: {
              ...prevData[deviceId],
              health: { 
                ...prevData[deviceId].health,
                temperature 
              }
            }
          }));
          break;
        
        case 'btyVolt':
          // Format: "voltage"
          const battery = Number(payload).toFixed(2);
          
          setSensorData(prevData => ({
            ...prevData,
            [deviceId]: {
              ...prevData[deviceId],
              device: { battery }
            }
          }));
          break;
        
        default:
          console.log(`Unhandled topic type: ${sensorType}`);
      }
      
    } catch (error) {
      console.error(`Error processing message for topic ${topic}:`, error);
    }
  };

  // Check connection status
  useEffect(() => {
    const checkConnection = () => {
      const currentStatus = deviceStatus[selectedDevice];
      console.log('Connection check:', {
        selectedDevice,
        currentStatus,
        allStatuses: deviceStatus
      });
      
      // Strictly set connection based on current device status
      setIsConnected(currentStatus === 'online');
    };

    // Run check immediately and set up interval
    checkConnection();
    const connectionInterval = setInterval(checkConnection, 1000);
    
    return () => clearInterval(connectionInterval);
  }, [deviceStatus, selectedDevice]);

  // Circular indicator component
  const CircularIndicator = ({ value, maxValue, label, unit = '', isMotionSensor = false }) => {
    let displayValue = value;
    let percentage = 0;
    
    if (isMotionSensor) {
      const absValue = Math.abs(parseFloat(value) || 0);
      const absMaxValue = Math.abs(maxValue);
      percentage = (absValue / absMaxValue) * 100;
      displayValue = Number(value).toFixed(2);
    } else {
      const numValue = parseFloat(value) || 0;
      percentage = (numValue / maxValue) * 100;
      displayValue = value;
    }
    
    // Limit percentage to 100
    percentage = Math.min(percentage, 100);
    
    return (
      <div className="tm-circle">
        <div className="w-full h-full">
          <CircularProgressbar
            value={percentage}
            text={`${displayValue}${unit}`}
            strokeWidth={10}
            counterClockwise={isMotionSensor && parseFloat(value) < 0}
            styles={buildStyles({
              rotation: 0,
              strokeLinecap: 'round',
              textSize: '16px',
              pathTransitionDuration: 0.5,
              pathColor: isMotionSensor ? (parseFloat(value) < 0 ? '#ff4d4d' : '#E77B00') : '#E77B00',
              textColor: '#ffffff',
              trailColor: 'rgba(255, 255, 255, 0.2)',
              backgroundColor: 'rgba(255, 255, 255, 0.1)',
            })}
          />
        </div>
        <div className="tm-circle-label">{label}</div>
      </div>
    );
  };

  // Updated handler for Track Player button
  const handleTrackPlayer = () => {
    navigate('/track-player-live');
  };

  // Add handler for Device Management
  const handleDeviceManagement = () => {
    navigate('/device-management');
  };

  // Add handler for generating report
  const handleGenerateReport = () => {
    setShowDateModal(true);
  };

  const handleDateConfirm = async () => {
    if (!selectedReportDate) return;
    setIsGeneratingReport(true);
    setShowDateModal(false);
    try {
      const result = await generateReport(selectedDevice, selectedReportDate);
      setNotificationMessage(result.message);
      setShowNotification(true);
      setTimeout(() => setShowNotification(false), 3000);
    } catch (error) {
      setNotificationMessage(error.response?.data?.error || 'Failed to generate report. Please try again.');
      setShowNotification(true);
      setTimeout(() => setShowNotification(false), 3000);
    } finally {
      setIsGeneratingReport(false);
    }
  };

  return (
    <Layout
      pageTitle={
        <div className="mobile-header-container" style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          alignItems: 'center', 
          width: '100%',
          ...mobileHeaderStyle
        }}>
          <span style={{ 
            display: 'inline-block',
            whiteSpace: 'nowrap'
          }}>DEVELOPER MODE</span>
          <span className="tm-status-indicator" style={{ 
            fontSize: '0.45em',
            whiteSpace: 'nowrap',
            display: 'flex',
            alignItems: 'center'
          }}>
            <svg
              width="8"
              height="8"
              viewBox="0 0 24 24"
              style={{
                fill: deviceStatus[selectedDevice] === 'online' ? '#4ade80' : '#f87171',
                animation: 'pulseAnimation 2s infinite',
                marginRight: '3px',
                flexShrink: 0
              }}
            >
              <circle cx="12" cy="12" r="6" />
            </svg>
            <span style={{ 
              color: deviceStatus[selectedDevice] === 'online' ? '#4ade80' : '#f87171', 
              fontWeight: '500',
              display: 'inline-block',
              marginRight: '10px'
            }}>
              Device {selectedDevice} - {deviceStatus[selectedDevice] === 'online' ? 'Online' : 'Offline'}
            </span>
            <button
              onClick={() => setIsRecording(prev => !prev)}
              style={{
                backgroundColor: isRecording ? '#dc3545' : '#1A2142CC',
                color: 'white',
                border: 'none',
                padding: '6px 16px',
                borderRadius: '6px',
                fontSize: '1em',
                cursor: 'pointer',
                transition: 'background-color 0.3s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                marginRight: '8px'
              }}
            >
              <svg
                width="10"
                height="10"
                viewBox="0 0 24 24"
                style={{
                  fill: isRecording ? '#ffffff' : '#ffffff'
                }}
              >
                <circle cx="12" cy="12" r="6" />
              </svg>
              {isRecording ? 'Stop Recording' : 'Start Recording'}
            </button>
            <button
              onClick={handleGenerateReport}
              disabled={isGeneratingReport}
              style={{
                backgroundColor: isGeneratingReport ? '#6c757d' : '#1A2142CC',
                color: 'white',
                border: 'none',
                padding: '6px 16px',
                borderRadius: '6px',
                fontSize: '1em',
                cursor: isGeneratingReport ? 'not-allowed' : 'pointer',
                transition: 'background-color 0.3s ease',
                display: 'flex',
                alignItems: 'center',
                gap: '6px',
                opacity: isGeneratingReport ? 0.7 : 1
              }}
            >
              <FaFilePdf size={10} />
              {isGeneratingReport ? 'Generating...' : 'Generate Report'}
            </button>
          </span>
        </div>
      }
      pageSubtitle="Development and testing environment"
    >
      <div className="tm-test-mode-content">
        <div className="tm-test-mode-container">
          
          {isLoading ? (
            <div className="tm-loading">
              <p>Loading MQTT configuration...</p>
            </div>
          ) : (
            <div className="tm-sensor-dashboard">
              <div className="tm-background">
                <div className="tm-heading-container">
                  <div className="tm-heading-wrapper">
                    <div className="tm-device-selector">
                      <select 
                        value={selectedDevice} 
                        onChange={(e) => setSelectedDevice(e.target.value)}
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
                      <button className="tm-track-buttons" onClick={() => navigate('/graph')}>
                        Graph
                      </button>
                      <button className="tm-track-buttons" onClick={() => navigate('/ml-data')}>
                        ML Data
                      </button>
                      <button className="tm-track-buttons" onClick={() => setShowAddPlayerModal(true)}>
                        Add Player
                      </button>
                      <button className="tm-track-buttons" onClick={() => {
                        fetchPlayers();
                        setShowPlayersListModal(true);
                      }}>
                        View Players
                      </button>
                      <button className="tm-track-buttons" onClick={handleTrackPlayer}>
                        Track Player
                      </button>
                      <button className="tm-track-buttons" onClick={handleDeviceManagement}>
                        Device Management
                      </button>
                    </div>
                  </div>
                </div>

                <div className="tm-boxes-container">
                  <div className="tm-box">
                    <div className="tm-box-text">Accelerometer</div>
                    <div className="tm-circle-container">
                      <CircularIndicator value={sensorData[selectedDevice].accelerometer.X} maxValue={2} label="X-axis" isMotionSensor={true} />
                      <CircularIndicator value={sensorData[selectedDevice].accelerometer.Y} maxValue={2} label="Y-axis" isMotionSensor={true} />
                      <CircularIndicator value={sensorData[selectedDevice].accelerometer.Z} maxValue={2} label="Z-axis" isMotionSensor={true} />
                    </div>
                  </div>

                  <div className="tm-box">
                    <div className="tm-box-text">Health Metrics</div>
                    <div className="tm-circle-container">
                      <CircularIndicator value={sensorData[selectedDevice].health.heartRate} maxValue={200} label="Bpm"/>
                      <CircularIndicator value={sensorData[selectedDevice].health.spO2} maxValue={100} label="SpO2" unit="%" />
                      <CircularIndicator value={sensorData[selectedDevice].health.temperature} maxValue={45} label="Temp" unit="°C" />
                    </div>
                  </div>

                  <div className="tm-box">
                    <div className="tm-box-text">Battery</div>
                    <div className="tm-circle-container">
                      <CircularIndicator value={sensorData[selectedDevice].device.battery} maxValue={100} label="Battery" unit="v" />
                    </div>
                  </div>
                </div>

                <div className="tm-boxes-container">
                  <div className="tm-box" style={{ width: '42.5%' }}>
                    <div className="tm-box-text">Gyroscope</div>
                    <div className="tm-circle-container">
                      <CircularIndicator value={sensorData[selectedDevice].gyroscope.X} maxValue={4} label="X-axis" isMotionSensor={true} />
                      <CircularIndicator value={sensorData[selectedDevice].gyroscope.Y} maxValue={4} label="Y-axis" isMotionSensor={true} />
                      <CircularIndicator value={sensorData[selectedDevice].gyroscope.Z} maxValue={4} label="Z-axis" isMotionSensor={true} />
                    </div>
                  </div>

                  <div className="tm-box" style={{ width: '57%' }}>
                    <div className="tm-box-text">Environmental Sensors</div>
                    <div className="tm-circle-container tm-environmental">
                      <CircularIndicator value={sensorData[selectedDevice].environmental.temp} maxValue={50} label="Temp" unit="°C" />
                      <CircularIndicator value={sensorData[selectedDevice].environmental.humidity} maxValue={100} label="Humidity" unit="%" />
                      <CircularIndicator value={sensorData[selectedDevice].environmental.pressure} maxValue={1100} label="Pressure" unit="hpa"/>
                      <CircularIndicator value={sensorData[selectedDevice].environmental.altitude} maxValue={300} label="Altitude" unit="m" />
                    </div>
                  </div>
                </div>

                <div className="tm-boxes-container">
                  <div className="tm-box" style={{ width: '42.5%' }}>
                    <div className="tm-box-text">Magnetometer</div>
                    <div className="tm-circle-container">
                      <CircularIndicator value={sensorData[selectedDevice].magnetometer.X} maxValue={4} label="X-axis" isMotionSensor={true} />
                      <CircularIndicator value={sensorData[selectedDevice].magnetometer.Y} maxValue={4} label="Y-axis" isMotionSensor={true} />
                      <CircularIndicator value={sensorData[selectedDevice].magnetometer.Z} maxValue={4} label="Z-axis" isMotionSensor={true} />
                    </div>
                  </div>

                  <div className="tm-box" style={{ width: '57%' }}>
                    <div className="tm-box-text">LPS Anchor Distance</div>
                    <div className="tm-rectangle-grid tm-single-row">
                      {Object.entries(sensorData[selectedDevice].lps).map(([key, value], index) => (
                        <div key={key} className="tm-rectangle-box">
                          <div className="tm-rectangle-text">{value} m</div>
                          <div className="tm-rectangle-label">Anchor {index + 1}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Mobile Management Toggle */}
                <div className="tm-mobile-management">
                  <button 
                    className="tm-mobile-toggle"
                    onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                  >
                    <FaEllipsisH />
                  </button>
                  
                  <div className={`tm-mobile-menu ${isMobileMenuOpen ? 'open' : ''}`}>
                    <button 
                      className="tm-mobile-menu-item"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        navigate('/ml-data');
                      }}
                    >
                      <FaCog /> ML Data
                    </button>
                    <button 
                      className="tm-mobile-menu-item"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setShowAddPlayerModal(true);
                      }}
                    >
                      <FaUserPlus /> Add Player
                    </button>
                    <button 
                      className="tm-mobile-menu-item"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        setShowPlayersListModal(true);
                      }}
                    >
                      <FaUserFriends /> View Players
                    </button>
                    <button 
                      className="tm-mobile-menu-item"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        handleTrackPlayer();
                      }}
                    >
                      <FaUserCheck /> Track Player
                    </button>
                    <button 
                      className="tm-mobile-menu-item"
                      onClick={() => {
                        setIsMobileMenuOpen(false);
                        handleDeviceManagement();
                      }}
                    >
                      <FaCogs /> Device Management
                    </button>
                  </div>
                </div>

                {/* Add Player Modal */}
                {showAddPlayerModal && (
                  <div className="tm-modal-overlay">
                    <div className="tm-modal">
                      <div className="tm-modal-header">
                        <h2>Add New Player</h2>
                        <button 
                          className="tm-modal-close"
                          onClick={() => setShowAddPlayerModal(false)}
                        >
                          ×
                        </button>
                      </div>
                      <form onSubmit={handleAddPlayer} className="tm-modal-form">
                        <div className="tm-form-grid">
                          <div className="tm-form-group">
                            <label>Name</label>
                            <input
                              type="text"
                              value={newPlayer.name}
                              onChange={(e) => setNewPlayer({...newPlayer, name: e.target.value})}
                              placeholder="Enter player name"
                              required
                            />
                          </div>
                          <div className="tm-form-group">
                            <label>Age</label>
                            <input
                              type="number"
                              value={newPlayer.age}
                              onChange={(e) => setNewPlayer({...newPlayer, age: e.target.value})}
                              placeholder="Enter age in years"
                              required
                            />
                          </div>
                          <div className="tm-form-group">
                            <label>Weight (kg)</label>
                            <input
                              type="number"
                              step="0.01"
                              value={newPlayer.weight}
                              onChange={(e) => setNewPlayer({...newPlayer, weight: e.target.value})}
                              placeholder="Enter weight"
                              required
                            />
                          </div>
                          <div className="tm-form-group">
                            <label>Height (cm)</label>
                            <input
                              type="number"
                              step="0.01"
                              value={newPlayer.height}
                              onChange={(e) => setNewPlayer({...newPlayer, height: e.target.value})}
                              placeholder="Enter height"
                              required
                            />
                          </div>
                          <div className="tm-form-group">
                            <label>Gender</label>
                            <select
                              value={newPlayer.gender}
                              onChange={(e) => setNewPlayer({...newPlayer, gender: e.target.value})}
                              required
                            >
                              <option value="M">Male</option>
                              <option value="F">Female</option>
                            </select>
                          </div>
                          <div className="tm-form-group">
                            <label>Position</label>
                            <select
                              value={newPlayer.position}
                              onChange={(e) => setNewPlayer({...newPlayer, position: e.target.value})}
                              required
                            >
                              <option value="">Select position</option>
                              <option value="Goalkeeper">Goalkeeper</option>
                              <option value="Defender">Defender</option>
                              <option value="Midfielder">Midfielder</option>
                              <option value="Forward">Forward</option>
                            </select>
                          </div>
                          <div className="tm-form-group">
                            <label>Jersey Number</label>
                            <input
                              type="number"
                              value={newPlayer.jerseyNumber}
                              onChange={(e) => setNewPlayer({...newPlayer, jerseyNumber: e.target.value})}
                              placeholder="Enter jersey number"
                              required
                            />
                          </div>
                          <div className="tm-form-group">
                            <label>Country</label>
                            <select
                              value={newPlayer.country}
                              onChange={(e) => setNewPlayer({...newPlayer, country: e.target.value})}
                              required
                            >
                              <option value="">Select country</option>
                              {countryOptions.map((country) => (
                                <option key={country} value={country}>{country}</option>
                              ))}
                            </select>
                          </div>
                          <div className="tm-form-group">
                            <label>Player Image</label>
                            <input
                              type="file"
                              accept="image/*"
                              onChange={(e) => setNewPlayer({...newPlayer, image: e.target.files[0]})}
                              className="tm-file-input"
                            />
                          </div>
                        </div>
                        <div className="tm-modal-actions">
                          <button type="button" className="tm-modal-cancel" onClick={() => setShowAddPlayerModal(false)}>
                            Cancel
                          </button>
                          <button type="submit" className="tm-modal-submit">
                            Add Player
                          </button>
                        </div>
                      </form>
                    </div>
                  </div>
                )}

                {/* Players List Modal */}
                {showPlayersListModal && (
                  <div className="tm-modal-overlay">
                    <div className="tm-modal tm-players-modal">
                      <div className="tm-modal-header">
                        <h2>Players List</h2>
                        <button 
                          className="tm-modal-close"
                          onClick={() => setShowPlayersListModal(false)}
                        >
                          ×
                        </button>
                      </div>
                      <div className="tm-players-grid">
                        {players.length > 0 ? (
                          players.map((player) => (
                            <div key={player.id} className="tm-player-card">
                              <div className="tm-player-card-header">
                                <h3>{player.name}</h3>
                                <button 
                                  className="tm-player-delete"
                                  onClick={() => handleDeletePlayer(player.id)}
                                  title="Delete Player"
                                >
                                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                                    <path d="M3 6h18M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2" />
                                  </svg>
                                </button>
                              </div>
                              <div className="tm-player-details">
                                {player.image_path && (
                                  <div className="tm-player-image">
                                    <img 
                                      src={`${api.defaults.baseURL.replace('/api', '')}/uploads/player_images/${player.image_path}`} 
                                      alt={player.name}
                                      onError={(e) => {
                                        e.target.onerror = null;
                                        e.target.src = '/images/default_player.png';
                                      }}
                                    />
                                  </div>
                                )}
                                <div className="tm-player-stats">
                                  <div className="tm-player-stat">
                                    <span className="tm-stat-label">Age</span>
                                    <span className="tm-stat-value">{player.age} years</span>
                                  </div>
                                  <div className="tm-player-stat">
                                    <span className="tm-stat-label">Weight</span>
                                    <span className="tm-stat-value">{player.weight} kg</span>
                                  </div>
                                  <div className="tm-player-stat">
                                    <span className="tm-stat-label">Height</span>
                                    <span className="tm-stat-value">{player.height} cm</span>
                                  </div>
                                  <div className="tm-player-stat">
                                    <span className="tm-stat-label">Gender</span>
                                    <span className="tm-stat-value">{player.gender === 'M' ? 'Male' : 'Female'}</span>
                                  </div>
                                  <div className="tm-player-stat">
                                    <span className="tm-stat-label">Position</span>
                                    <span className="tm-stat-value">{player.position}</span>
                                  </div>
                                  <div className="tm-player-stat">
                                    <span className="tm-stat-label">Jersey #</span>
                                    <span className="tm-stat-value">{player.jersey_number}</span>
                                  </div>
                                  <div className="tm-player-stat">
                                    <span className="tm-stat-label">Country</span>
                                    <span className="tm-stat-value">{player.country}</span>
                                  </div>
                                </div>
                              </div>
                            </div>
                          ))
                        ) : (
                          <div className="tm-empty-state">
                            <div className="tm-empty-state-icon">
                              <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1">
                                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2" />
                                <circle cx="9" cy="7" r="4" />
                                <path d="M23 21v-2a4 4 0 0 0-3-3.87" />
                                <path d="M16 3.13a4 4 0 0 1 0 7.75" />
                              </svg>
                            </div>
                            <div className="tm-empty-state-message">No Players Found</div>
                            <div className="tm-empty-state-submessage">Add new players to start tracking their performance</div>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                )}

                {/* Custom Delete Confirmation Dialog */}
                {showDeleteConfirm && (
                  <div className="tm-confirm-dialog-overlay">
                    <div className="tm-confirm-dialog">
                      <div className="tm-confirm-dialog-title">Delete Player</div>
                      <div className="tm-confirm-dialog-message">
                        Are you sure you want to delete this player? This action cannot be undone.
                      </div>
                      <div className="tm-confirm-dialog-actions">
                        <button 
                          className="tm-confirm-dialog-button cancel"
                          onClick={() => {
                            setShowDeleteConfirm(false);
                            setPlayerToDelete(null);
                          }}
                        >
                          Cancel
                        </button>
                        <button 
                          className="tm-confirm-dialog-button confirm"
                          onClick={confirmDelete}
                        >
                          Delete
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                {/* Success Notification */}
                {showNotification && (
                  <div className="tm-notification">
                    <div className="tm-notification-icon">
                      <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                        <path d="M20 6L9 17l-5-5" strokeLinecap="round" strokeLinejoin="round"/>
                      </svg>
                    </div>
                    <div className="tm-notification-message">
                      {notificationMessage}
                    </div>
                  </div>
                )}

                {/* Date Picker Modal */}
                {showDateModal && (
                  <div className="tm-modal-overlay">
                    <div className="tm-modal">
                      <div className="tm-modal-header">
                        <h2>Select Report Date</h2>
                        <button className="tm-modal-close" onClick={() => setShowDateModal(false)}>×</button>
                      </div>
                      <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
                        <DatePicker
                          selected={selectedReportDate}
                          onChange={date => setSelectedReportDate(date)}
                          maxDate={new Date()}
                          dateFormat="ddMMMyyyy"
                          placeholderText="Select a date"
                          inline
                        />
                        <button
                          className="tm-modal-submit"
                          style={{ marginTop: 16 }}
                          onClick={handleDateConfirm}
                          disabled={!selectedReportDate}
                        >
                          Generate Report
                        </button>
                      </div>
                    </div>
                  </div>
                )}

                <div className="tm-footer">
                  {mqttBroker && <div className="tm-broker-info">MQTT Broker: {mqttBroker}</div>}
                </div>
              </div>
            </div>
          )}
          
        </div>
      </div>
    </Layout>
  );
};

export default TestMode;