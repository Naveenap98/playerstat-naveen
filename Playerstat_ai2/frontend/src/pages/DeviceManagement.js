import React, { useState, useEffect } from 'react';
import Layout from '../components/Layout';
import api, { getDevices } from '../services/api';
import '../styles/DeviceManagement.css';

const DeviceManagement = () => {
  const [devices, setDevices] = useState([]);
  const [players, setPlayers] = useState([]);
  const [showAddDeviceModal, setShowAddDeviceModal] = useState(false);
  const [newDeviceId, setNewDeviceId] = useState('');
  const [showAssignModal, setShowAssignModal] = useState(false);
  const [selectedDevice, setSelectedDevice] = useState(null);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [showDeleteConfirmModal, setShowDeleteConfirmModal] = useState(false);
  const [deviceToDelete, setDeviceToDelete] = useState(null);
  const [showUnassignConfirmModal, setShowUnassignConfirmModal] = useState(false);
  const [deviceToUnassign, setDeviceToUnassign] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [retryCount, setRetryCount] = useState(0);

  // Fetch devices and players on component mount
  useEffect(() => {
    const initializeData = async () => {
      setIsLoading(true);
      try {
        // Try to fetch both devices and players
        const [devicesData, playersData] = await Promise.all([
          getDevices(),
          api.get('/players').then(res => res.data)
        ]);
        
        setDevices(devicesData);
        setPlayers(playersData);
        setError('');
        setRetryCount(0); // Reset retry count on success
      } catch (error) {
        console.error('Error fetching initial data:', error);
        
        // If we haven't tried too many times, retry automatically
        if (retryCount < 3) {
          setTimeout(() => {
            setRetryCount(prev => prev + 1);
          }, 1000 * (retryCount + 1));
        } else {
          setIsLoading(false);
          setError('Failed to load data. Please refresh the page.');
        }
        return; // Exit early to keep loading state true during retries
      }
      setIsLoading(false);
    };

    initializeData();
  }, [retryCount]); // Re-run when retryCount changes

  // Clear success message after 5 seconds
  useEffect(() => {
    if (successMessage) {
      const timer = setTimeout(() => {
        setSuccessMessage('');
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [successMessage]);

  const fetchDevices = async () => {
    try {
      const data = await getDevices();
      setDevices(data);
      setError('');
    } catch (error) {
      console.error('Error fetching devices:', error);
      setError('Failed to fetch devices');
    }
  };

  const handleAddDevice = async () => {
    if (!newDeviceId.match(/^\d{3}$/)) {
      setError('Device ID must be a 3-digit number (e.g., 001)');
      return;
    }

    try {
      const response = await api.post('/devices', { device_id: newDeviceId });
      
      // Check if the response contains an error
      if (response.data?.error) {
        if (response.data.error.includes('already exists')) {
          setError(`Device ID ${newDeviceId} already exists`);
        } else {
          setError(response.data.error);
        }
        return;
      }
      
      setShowAddDeviceModal(false);
      setNewDeviceId('');
      setError('');
      setSuccessMessage(`Device ${newDeviceId} added successfully!`);
      fetchDevices();
    } catch (error) {
      console.error('Error adding device:', error);
      
      // Check if the error response contains a message about device already existing
      if (error.response?.data?.error?.includes('already exists')) {
        setError(`Device ID ${newDeviceId} already exists`);
      } else {
        setError('Failed to add device');
      }
    }
  };

  const handleAssignPlayer = async (deviceId, playerId) => {
    try {
      // Close modal immediately
      setShowAssignModal(false);
      setSelectedDevice(null);
      
      // Make the API call
      const response = await api.put(`/devices/${deviceId}/assign`, { player_id: playerId });
      
      if (response.data.error) {
        setError(response.data.error);
        return;
      }

      // Update local state immediately
      setDevices(prevDevices => 
        prevDevices.map(device => 
          device.id === deviceId 
            ? { ...device, assigned_to: playerId }
            : device
        )
      );

      // Update players state
      setPlayers(prevPlayers =>
        prevPlayers.map(player =>
          player.id === playerId
            ? { ...player, device_id: devices.find(d => d.id === deviceId)?.device_id }
            : player
        )
      );

      // Notify about the assignment
      window.notifyPlayerAssignment();
      
    } catch (error) {
      console.error('Error assigning player:', error);
      if (error.response?.data?.error) {
        setError(error.response.data.error);
      } else {
        setError('Failed to assign player');
      }
    }
  };

  const handleUnassignPlayer = async (deviceId) => {
    try {
      await api.put(`/devices/${deviceId}/unassign`);
      
      // Update local state immediately
      setDevices(prevDevices =>
        prevDevices.map(device =>
          device.id === deviceId
            ? { ...device, assigned_to: null }
            : device
        )
      );

      // Update players state
      setPlayers(prevPlayers =>
        prevPlayers.map(player =>
          player.device_id === devices.find(d => d.id === deviceId)?.device_id
            ? { ...player, device_id: null }
            : player
        )
      );
      
      // Close the confirmation modal
      setDeviceToUnassign(null);
      setShowUnassignConfirmModal(false);

      // Notify about the unassignment
      window.notifyPlayerUnassignment();
      
    } catch (error) {
      console.error('Error unassigning player:', error);
      setError('Failed to unassign player');
    }
  };

  const handleDeleteDevice = async (deviceId) => {
    try {
      await api.delete(`/devices/${deviceId}`);
      setDevices(prevDevices => prevDevices.filter(device => device.id !== deviceId));
      setDeviceToDelete(null);
      setShowDeleteConfirmModal(false);
      setError('');
    } catch (error) {
      console.error('Error deleting device:', error);
      setError('Failed to delete device');
    }
  };

  const openDeleteConfirmation = (device) => {
    setDeviceToDelete(device);
    setShowDeleteConfirmModal(true);
  };

  const openUnassignConfirmation = (device) => {
    setDeviceToUnassign(device);
    setShowUnassignConfirmModal(true);
  };

  const getAssignedPlayerName = (device) => {
    if (!device.assigned_to) return 'Not assigned';
    const player = players.find(p => p.id === device.assigned_to);
    return player ? player.name : 'Not assigned';
  };

  const isPlayerAssigned = (playerId) => {
    return devices.some(device => device.assigned_to === playerId);
  };

  return (
    <Layout
      pageTitle="DEVICE MANAGEMENT"
      pageSubtitle="Manage and configure devices"
    >
      <div className="device-management-content">
        <div className="device-management-header">
          <h2 className="devices-heading">Devices</h2>
          <div className="device-management-buttons">
            <button 
              className="back-button"
              onClick={() => window.history.back()}
            >
              Back
            </button>
            <button 
              className="add-device-button"
              onClick={() => setShowAddDeviceModal(true)}
            >
              Add New Device
            </button>
          </div>
        </div>

        {isLoading ? (
          <div className="dm-loading">
            <div className="dm-loading-spinner"></div>
            <p>Loading devices and players...</p>
          </div>
        ) : error ? (
          <div className="dm-error">
            <p>{error}</p>
            {retryCount < 3 && (
              <button 
                onClick={() => setRetryCount(prev => prev + 1)}
                className="dm-retry-button"
              >
                Retry
              </button>
            )}
          </div>
        ) : (
          <>
            {error && <div className="error-message">{error}</div>}
            {successMessage && <div className="success-message">{successMessage}</div>}

            <div className="device-cards-container">
              {devices.map(device => (
                <div key={device.id} className="device-card">
                  <div className="device-card-header">
                    <h3>Device ID: {device.device_id}</h3>
                    <button 
                      className="delete-button"
                      onClick={() => openDeleteConfirmation(device)}
                      title="Delete device"
                    >
                      <i className="fas fa-trash-alt"></i>
                    </button>
                  </div>
                  <p>Assigned to: {getAssignedPlayerName(device)}</p>
                  {device.assigned_to ? (
                    <button 
                      className="unassign-button"
                      onClick={() => openUnassignConfirmation(device)}
                    >
                      Unassign
                    </button>
                  ) : (
                    <button 
                      className="assign-button"
                      onClick={() => {
                        setSelectedDevice(device);
                        setShowAssignModal(true);
                      }}
                    >
                      Assign to Player
                    </button>
                  )}
                </div>
              ))}
            </div>

            {/* Add Device Modal */}
            {showAddDeviceModal && (
              <div className="modal-overlay">
                <div className="modal">
                  <div className="modal-header">
                    <h2>Add New Device</h2>
                    <button 
                      className="modal-close-button"
                      onClick={() => {
                        setShowAddDeviceModal(false);
                        setNewDeviceId('');
                        setError('');
                      }}
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                  {error && <div className="modal-error-message">{error}</div>}
                  <input
                    type="text"
                    placeholder="Enter Device ID (e.g., 001)"
                    value={newDeviceId}
                    onChange={(e) => setNewDeviceId(e.target.value)}
                    maxLength={3}
                  />
                  <div className="modal-buttons">
                    <button onClick={handleAddDevice}>Add Device</button>
                  </div>
                </div>
              </div>
            )}

            {/* Delete Confirmation Modal */}
            {showDeleteConfirmModal && deviceToDelete && (
              <div className="modal-overlay">
                <div className="delete-confirm-modal">
                  <div className="modal-header">
                    <h2>Confirm Deletion</h2>
                    <button 
                      className="modal-close-button"
                      onClick={() => {
                        setShowDeleteConfirmModal(false);
                        setDeviceToDelete(null);
                      }}
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                  <div className="delete-confirm-content">
                    <div className="delete-warning-icon">
                      <i className="fas fa-exclamation-triangle"></i>
                    </div>
                    <p>Are you sure you want to delete the device <span className="highlight">{deviceToDelete.device_id}</span>?</p>
                    <p className="delete-warning">This action cannot be undone.</p>
                  </div>
                  <div className="delete-confirm-buttons">
                    <button
                      className="delete-confirm-button"
                      onClick={() => handleDeleteDevice(deviceToDelete.id)}
                    >
                      Delete
                    </button>
                    <button
                      className="delete-cancel-button"
                      onClick={() => {
                        setShowDeleteConfirmModal(false);
                        setDeviceToDelete(null);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Unassign Confirmation Modal */}
            {showUnassignConfirmModal && deviceToUnassign && (
              <div className="modal-overlay">
                <div className="unassign-confirm-modal">
                  <div className="modal-header">
                    <h2>Confirm Unassign</h2>
                    <button 
                      className="modal-close-button"
                      onClick={() => {
                        setShowUnassignConfirmModal(false);
                        setDeviceToUnassign(null);
                      }}
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                  <div className="unassign-confirm-content">
                    <div className="unassign-warning-icon">
                      <i className="fas fa-user-minus"></i>
                    </div>
                    <p>Are you sure you want to unassign the player from device <span className="highlight">{deviceToUnassign.device_id}</span>?</p>
                    <p>Currently assigned to: <span className="highlight">{getAssignedPlayerName(deviceToUnassign)}</span></p>
                  </div>
                  <div className="unassign-confirm-buttons">
                    <button
                      className="unassign-confirm-button"
                      onClick={() => handleUnassignPlayer(deviceToUnassign.id)}
                    >
                      Yes, Unassign
                    </button>
                    <button
                      className="unassign-cancel-button"
                      onClick={() => {
                        setShowUnassignConfirmModal(false);
                        setDeviceToUnassign(null);
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Assign Player Modal */}
            {showAssignModal && selectedDevice && (
              <div className="modal-overlay">
                <div className="modal">
                  <div className="modal-header">
                    <h2>Assign Device to Player</h2>
                    <button 
                      className="modal-close-button"
                      onClick={() => {
                        setShowAssignModal(false);
                        setSelectedDevice(null);
                      }}
                    >
                      <i className="fas fa-times"></i>
                    </button>
                  </div>
                  <p className="modal-subtitle">Device ID: <span className="highlight">{selectedDevice.device_id}</span></p>
                  
                  <div className="player-list">
                    {players.length === 0 ? (
                      <div className="no-players-message">No players available</div>
                    ) : (
                      players.map(player => (
                        <div 
                          key={player.id} 
                          className={`player-item ${isPlayerAssigned(player.id) ? 'player-assigned' : 'player-unassigned'}`}
                        >
                          <span className="player-name">{player.name}</span>
                          {isPlayerAssigned(player.id) ? (
                            <span className="assigned-badge">Already Assigned</span>
                          ) : (
                            <button 
                              className="assign-player-button"
                              onClick={() => handleAssignPlayer(selectedDevice.id, player.id)}
                            >
                              Assign
                            </button>
                          )}
                        </div>
                      ))
                    )}
                  </div>
                  
                  <div className="modal-buttons">
                    <button onClick={() => {
                      setShowAssignModal(false);
                      setSelectedDevice(null);
                    }}>Cancel</button>
                  </div>
                </div>
              </div>
            )}
          </>
        )}
      </div>
    </Layout>
  );
};

export default DeviceManagement; 