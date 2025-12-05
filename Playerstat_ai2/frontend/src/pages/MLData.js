import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import { CircularProgressbar, buildStyles } from 'react-circular-progressbar';
import mqtt from 'mqtt';
import 'react-circular-progressbar/dist/styles.css';
import '../styles/SensorDashboard.css';
import { useNavigate } from 'react-router-dom';

// MQTT Configuration
const MQTT_BROKER = "acuforeasw";
const MQTT_PORT = 8083;
const MQTT_CLIENT_ID = 'ml-dashboard-' + Math.random().toString(16).substring(2, 8);

const circleContainerStyle = {
  width: '50%',
  minWidth: '50%',
  maxWidth: '50%'
};

const MLData = () => {
  // State for ML metrics
  const [mlMetrics, setMlMetrics] = useState({
    velocity: '-',
    distance: '-',
    predicted_hr: '-',
    avg_stress: '-',
    tee_total: '-',
    fitness_level: '-',
    hydration_level: '-',
    vo2_max: '-'
  });

  const [mqttClient, setMqttClient] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const [isBrokerConnected, setIsBrokerConnected] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState('001');
  const [currentTopic, setCurrentTopic] = useState('001/predictions');
  const [deviceStatus, setDeviceStatus] = useState({});

  const navigate = useNavigate();

  // Setup MQTT connection
  useEffect(() => {
    console.log('Initializing MQTT connection...', {
      broker: MQTT_BROKER,
      port: MQTT_PORT,
      clientId: MQTT_CLIENT_ID,
      topic: currentTopic
    });
    
    const client = mqtt.connect(`mqtt://${MQTT_BROKER}:${MQTT_PORT}`, {
      clientId: MQTT_CLIENT_ID,
      clean: true,
      connectTimeout: 4000,
      reconnectPeriod: 1000
    });

    client.on('connect', () => {
      console.log('Connected to MQTT broker successfully');
      setIsBrokerConnected(true);
      
      // Subscribe to predictions topic
      client.subscribe(currentTopic, (err) => {
        if (!err) {
          console.log(`Successfully subscribed to ${currentTopic}`);
        } else {
          console.error('Subscription error:', err);
        }
      });

      // Subscribe to UnitStatus topics for all devices
      for (let i = 1; i <= 11; i++) {
        const deviceId = i.toString().padStart(3, '0');
        const statusTopic = `${deviceId}/UnitStatus`;
        client.subscribe(statusTopic, (err) => {
          if (!err) {
            console.log(`Subscribed to status topic: ${statusTopic}`);
          }
        });
      }
    });

    client.on('message', (topic, message) => {
      // Handle UnitStatus messages
      if (topic.endsWith('/UnitStatus')) {
        const deviceId = topic.split('/')[0];
        const status = message.toString().trim();
        const isDeviceOnline = status === '1';
        
        console.log('Received UnitStatus:', {
          deviceId,
          status,
          isOnline: isDeviceOnline
        });

        setDeviceStatus(prev => ({
          ...prev,
          [deviceId]: isDeviceOnline
        }));

        // Update connection status if this is the selected device
        if (deviceId === selectedDevice) {
          setIsConnected(isDeviceOnline);
        }
        return;
      }
      
      // Handle prediction data
      if (topic.endsWith('/predictions')) {
        try {
          const data = JSON.parse(message.toString());
          console.log('Received prediction data:', {
            topic,
            data,
            timestamp: new Date().toISOString()
          });
          
          // Create new metrics object with current values
          const newMetrics = { ...mlMetrics };
          let hasValidData = false;

          // Update each metric if it exists in the data
          if (data.velocity !== undefined) {
            newMetrics.velocity = data.velocity.toFixed(1);
            hasValidData = true;
          }
          if (data.distance !== undefined) {
            newMetrics.distance = data.distance.toFixed(0);
            hasValidData = true;
          }
          if (data.predicted_hr !== undefined) {
            newMetrics.predicted_hr = data.predicted_hr.toFixed(0);
            hasValidData = true;
          }
          if (data.avg_stress !== undefined) {
            newMetrics.avg_stress = data.avg_stress.toFixed(1);
            hasValidData = true;
          }
          if (data.TEE_total !== undefined) {
            newMetrics.tee_total = data.TEE_total.toFixed(1);
            hasValidData = true;
          }
          if (data.fitness_level !== undefined) {
            newMetrics.fitness_level = data.fitness_level.toFixed(0);
            hasValidData = true;
          }
          if (data.hydration_level !== undefined) {
            newMetrics.hydration_level = data.hydration_level.toFixed(0);
            hasValidData = true;
          }
          if (data.vo2_max !== undefined) {
            newMetrics.vo2_max = data.vo2_max.toFixed(1);
            hasValidData = true;
          }

          // Update metrics if we received any valid data
          if (hasValidData) {
            console.log('Updating metrics with:', newMetrics);
            setMlMetrics(newMetrics);
          } else {
            console.warn('No valid data fields found in message:', data);
          }
        } catch (error) {
          console.error('Error processing message:', error);
        }
      }
    });

    client.on('error', (err) => {
      console.error('MQTT connection error:', err);
      setIsBrokerConnected(false);
      setIsConnected(false);
    });

    client.on('close', () => {
      console.log('MQTT connection closed');
      setIsBrokerConnected(false);
      setIsConnected(false);
    });

    client.on('reconnect', () => {
      console.log('Attempting to reconnect to MQTT broker');
      setIsBrokerConnected(false);
      setIsConnected(false);
    });

    setMqttClient(client);

    // Cleanup on component unmount
    return () => {
      if (client) {
        console.log('Cleaning up MQTT connection');
        // Unsubscribe from all topics
        client.unsubscribe(currentTopic);
        for (let i = 1; i <= 11; i++) {
          const deviceId = i.toString().padStart(3, '0');
          client.unsubscribe(`${deviceId}/UnitStatus`);
        }
        client.end();
      }
    };
  }, []);

  // Handle device selection change
  useEffect(() => {
    if (mqttClient && mqttClient.connected) {
      const newTopic = `${selectedDevice}/predictions`;
      console.log('Changing device subscription:', {
        oldTopic: currentTopic,
        newTopic,
        connected: mqttClient.connected,
        deviceStatus: deviceStatus[selectedDevice]
      });
      
      // Reset metrics when changing device
      setMlMetrics({
        velocity: '-',
        distance: '-',
        predicted_hr: '-',
        avg_stress: '-',
        tee_total: '-',
        fitness_level: '-',
        hydration_level: '-',
        vo2_max: '-'
      });
      
      // Update connection status based on device status
      setIsConnected(deviceStatus[selectedDevice] || false);
      
      // Unsubscribe from current topic
      mqttClient.unsubscribe(currentTopic, (err) => {
        if (!err) {
          console.log(`Successfully unsubscribed from ${currentTopic}`);
          
          // Subscribe to new topic
          mqttClient.subscribe(newTopic, (err) => {
            if (!err) {
              console.log(`Successfully subscribed to ${newTopic}`);
              setCurrentTopic(newTopic);
            } else {
              console.error('Error subscribing to new topic:', err);
            }
          });
        } else {
          console.error('Error unsubscribing from current topic:', err);
        }
      });
    }
  }, [selectedDevice, mqttClient]);

  // Circular indicator component
  const CircularIndicator = ({ value, maxValue, label, unit = '' }) => {
    // If value is '-', show no progress
    if (value === '-') {
      return (
        <div className="tm-circle">
          <div className="w-full h-full">
            <CircularProgressbar
              value={0}
              text="-"
              strokeWidth={10}
              styles={buildStyles({
                rotation: 0,
                strokeLinecap: 'round',
                textSize: '16px',
                pathTransitionDuration: 0.5,
                pathColor: '#E77B00',
                textColor: '#ffffff',
                trailColor: 'rgba(255, 255, 255, 0.2)',
                backgroundColor: 'rgba(255, 255, 255, 0.1)',
              })}
            />
          </div>
          <div className="tm-circle-label">{label}</div>
        </div>
      );
    }

    const percentage = (parseFloat(value) / maxValue) * 100;
    
    return (
      <div className="tm-circle">
        <div className="w-full h-full">
          <CircularProgressbar
            value={percentage}
            text={`${value}${unit}`}
            strokeWidth={10}
            styles={buildStyles({
              rotation: 0,
              strokeLinecap: 'round',
              textSize: '16px',
              pathTransitionDuration: 0.5,
              pathColor: '#E77B00',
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

  return (
    <Layout
      pageTitle={
        <div className="tm-heading-container">
          <div className="tm-heading-wrapper">
            <span>ML DATA</span>
            <div className="tm-status-indicator" style={{ fontSize: '0.45em' }}>
              <svg
                width="8"
                height="8"
                viewBox="0 0 24 24"
                style={{
                  fill: isConnected ? '#4ade80' : '#f87171',
                  animation: 'pulseAnimation 2s infinite',
                  marginRight: '3px'
                }}
              >
                <circle cx="12" cy="12" r="6" />
              </svg>
              <span style={{ 
                color: isConnected ? '#4ade80' : '#f87171',
                fontWeight: '500'
              }}>
                Device {selectedDevice} - {isConnected ? 'Online' : 'Offline'}
                {!isBrokerConnected && ' (Broker Disconnected)'}
              </span>
            </div>
          </div>
          <div className="tm-heading-wrapper" style={{ marginTop: '10px' }}>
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
              <button className="tm-track-buttons" onClick={() => navigate('/test-mode')}>
                Back
              </button>
            </div>
          </div>
        </div>
      }
      pageSubtitle="Machine Learning Metrics"
    >
      <div className="tm-test-mode-content">
        <div className="tm-test-mode-container">
          <div className="tm-sensor-dashboard">
            <div className="tm-background">
              <div className="tm-boxes-container">
                <div className="tm-box" style={{ width: '24%' }}>
                  <div className="tm-box-text">Velocity</div>
                  <div className="tm-circle-container" style={circleContainerStyle}>
                    <CircularIndicator
                      value={mlMetrics.velocity}
                      maxValue={10}
                      label="m/s"
                    />
                  </div>
                </div>

                <div className="tm-box" style={{ width: '24%' }}>
                  <div className="tm-box-text">Distance</div>
                  <div className="tm-circle-container" style={circleContainerStyle}>
                    <CircularIndicator
                      value={mlMetrics.distance}
                      maxValue={1000}
                      label="m"
                    />
                  </div>
                </div>

                <div className="tm-box" style={{ width: '24%' }}>
                  <div className="tm-box-text">Predicted Heart Rate</div>
                  <div className="tm-circle-container" style={circleContainerStyle}>
                    <CircularIndicator
                      value={mlMetrics.predicted_hr}
                      maxValue={200}
                      label="Bpm"
                    />
                  </div>
                </div>

                <div className="tm-box" style={{ width: '24%' }}>
                  <div className="tm-box-text">Average Stress</div>
                  <div className="tm-circle-container" style={circleContainerStyle}>
                    <CircularIndicator
                      value={mlMetrics.avg_stress}
                      maxValue={100}
                      label="%"
                    />
                  </div>
                </div>
              </div>

              <div className="tm-boxes-container" style={{ marginTop: '20px' }}>
                <div className="tm-box" style={{ width: '24%' }}>
                  <div className="tm-box-text">Energy Expenditure</div>
                  <div className="tm-circle-container" style={circleContainerStyle}>
                    <CircularIndicator
                      value={mlMetrics.tee_total}
                      maxValue={5000}
                      label="kcal"
                    />
                  </div>
                </div>

                <div className="tm-box" style={{ width: '24%' }}>
                  <div className="tm-box-text">Fitness Level</div>
                  <div className="tm-circle-container" style={circleContainerStyle}>
                    <CircularIndicator
                      value={mlMetrics.fitness_level}
                      maxValue={100}
                      label="%"
                    />
                  </div>
                </div>

                <div className="tm-box" style={{ width: '24%' }}>
                  <div className="tm-box-text">Hydration Level</div>
                  <div className="tm-circle-container" style={circleContainerStyle}>
                    <CircularIndicator
                      value={mlMetrics.hydration_level}
                      maxValue={100}
                      label="%"
                    />
                  </div>
                </div>

                <div className="tm-box" style={{ width: '24%' }}>
                  <div className="tm-box-text">VO2 Max</div>
                  <div className="tm-circle-container" style={circleContainerStyle}>
                    <CircularIndicator
                      value={mlMetrics.vo2_max}
                      maxValue={80}
                      label="%"
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Layout>
  );
};

export default MLData; 