import React, { useState } from 'react';
import { getToken } from '../utils/auth';

interface PropertyQuickAdd {
  asking_price: number;
  bed: number;
  bath: number;
  total_area: number;
  location: string;
  property_type: string;
  building_name: string;
  unit_code: string;
  view_type: string;
  completion_status: string;
}

export default function LightningUpload() {
  const [property, setProperty] = useState<PropertyQuickAdd>({
    asking_price: 0,
    bed: 1,
    bath: 1,
    total_area: 0,
    location: '',
    property_type: 'Apartment',
    building_name: '',
    unit_code: '',
    view_type: 'City View',
    completion_status: 'Ready'
  });

  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      const response = await fetch('/api/v1/properties', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${getToken()}`
        },
        body: JSON.stringify(property)
      });

      if (response.ok) {
        setMessage('✅ Property added successfully!');
        // Reset form
        setProperty({
          asking_price: 0,
          bed: 1,
          bath: 1,
          total_area: 0,
          location: '',
          property_type: 'Apartment',
          building_name: '',
          unit_code: '',
          view_type: 'City View',
          completion_status: 'Ready'
        });
      } else {
        const error = await response.json();
        setMessage(`❌ Failed to add property: ${error.detail || 'Unknown error'}`);
      }
    } catch (error) {
      setMessage(`❌ Error: ${error.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="lightning-upload">
      <div className="header">
        <h2>⚡ Lightning Upload - Quick Add Property</h2>
        <p>Add a single property quickly (&lt; 1 minute)</p>
      </div>

      <form onSubmit={handleSubmit} className="quick-form">
        <div className="form-section">
          <h3>💰 Price & Details</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Price (AED)</label>
              <input
                type="number"
                placeholder="2,500,000"
                value={property.asking_price || ''}
                onChange={e => setProperty({...property, asking_price: Number(e.target.value)})}
                required
                min="100000"
                step="1000"
              />
            </div>
            
            <div className="form-group">
              <label>Bedrooms</label>
              <select
                value={property.bed}
                onChange={e => setProperty({...property, bed: Number(e.target.value)})}
              >
                <option value={0}>Studio</option>
                <option value={1}>1 Bed</option>
                <option value={2}>2 Beds</option>
                <option value={3}>3 Beds</option>
                <option value={4}>4+ Beds</option>
              </select>
            </div>

            <div className="form-group">
              <label>Bathrooms</label>
              <select
                value={property.bath}
                onChange={e => setProperty({...property, bath: Number(e.target.value)})}
              >
                <option value={1}>1 Bath</option>
                <option value={2}>2 Baths</option>
                <option value={3}>3 Baths</option>
                <option value={4}>4+ Baths</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Area (sqft)</label>
              <input
                type="number"
                placeholder="1200"
                value={property.total_area || ''}
                onChange={e => setProperty({...property, total_area: Number(e.target.value)})}
                required
                min="100"
                step="10"
              />
            </div>

            <div className="form-group">
              <label>Property Type</label>
              <select
                value={property.property_type}
                onChange={e => setProperty({...property, property_type: e.target.value})}
              >
                <option value="Apartment">Apartment</option>
                <option value="Villa">Villa</option>
                <option value="Townhouse">Townhouse</option>
                <option value="Penthouse">Penthouse</option>
              </select>
            </div>

            <div className="form-group">
              <label>View Type</label>
              <select
                value={property.view_type}
                onChange={e => setProperty({...property, view_type: e.target.value})}
              >
                <option value="City View">City View</option>
                <option value="Sea View">Sea View</option>
                <option value="Garden View">Garden View</option>
                <option value="Pool View">Pool View</option>
                <option value="No View">No View</option>
              </select>
            </div>
          </div>
        </div>

        <div className="form-section">
          <h3>📍 Location & Building</h3>
          <div className="form-row">
            <div className="form-group">
              <label>Location</label>
              <input
                type="text"
                placeholder="Dubai Marina"
                value={property.location}
                onChange={e => setProperty({...property, location: e.target.value})}
                required
                list="locations"
              />
              <datalist id="locations">
                <option value="Dubai Marina" />
                <option value="Downtown Dubai" />
                <option value="Palm Jumeirah" />
                <option value="Business Bay" />
                <option value="Jumeirah Village Circle" />
                <option value="Arabian Ranches" />
                <option value="Emirates Hills" />
                <option value="Al Barsha" />
              </datalist>
            </div>

            <div className="form-group">
              <label>Building Name</label>
              <input
                type="text"
                placeholder="Marina Heights Tower"
                value={property.building_name}
                onChange={e => setProperty({...property, building_name: e.target.value})}
                required
              />
            </div>

            <div className="form-group">
              <label>Unit Code</label>
              <input
                type="text"
                placeholder="1204"
                value={property.unit_code}
                onChange={e => setProperty({...property, unit_code: e.target.value})}
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>Completion Status</label>
              <select
                value={property.completion_status}
                onChange={e => setProperty({...property, completion_status: e.target.value})}
              >
                <option value="Ready">Ready</option>
                <option value="Under Construction">Under Construction</option>
                <option value="Off-Plan">Off-Plan</option>
              </select>
            </div>
          </div>
        </div>

        <button type="submit" disabled={loading} className="btn-primary">
          {loading ? '⏳ Adding...' : '⚡ Add Property (Lightning Fast!)'}
        </button>

        {message && (
          <div className={`message ${message.includes('✅') ? 'success' : 'error'}`}>
            {message}
          </div>
        )}
      </form>

      <style>{`
        .lightning-upload {
          padding: 2rem;
          background: white;
          border-radius: 12px;
          box-shadow: 0 4px 6px rgba(0,0,0,0.1);
          max-width: 800px;
          margin: 0 auto;
        }

        .header {
          text-align: center;
          margin-bottom: 2rem;
        }

        .header h2 {
          color: #1a365d;
          margin-bottom: 0.5rem;
        }

        .header p {
          color: #718096;
          font-size: 1.1rem;
        }

        .quick-form {
          margin-top: 2rem;
        }

        .form-section {
          margin-bottom: 2rem;
          padding: 1.5rem;
          background: #f7fafc;
          border-radius: 8px;
          border-left: 4px solid #3182ce;
        }

        .form-section h3 {
          color: #2d3748;
          margin-bottom: 1rem;
          font-size: 1.2rem;
        }

        .form-row {
          display: flex;
          gap: 1rem;
          margin-bottom: 1rem;
        }

        .form-group {
          flex: 1;
        }

        .form-group label {
          display: block;
          margin-bottom: 0.5rem;
          font-weight: 600;
          color: #4a5568;
        }

        .form-group input,
        .form-group select {
          width: 100%;
          padding: 0.75rem;
          border: 2px solid #e2e8f0;
          border-radius: 6px;
          font-size: 1rem;
          transition: border-color 0.2s;
        }

        .form-group input:focus,
        .form-group select:focus {
          outline: none;
          border-color: #3182ce;
          box-shadow: 0 0 0 3px rgba(49, 130, 206, 0.1);
        }

        .btn-primary {
          width: 100%;
          padding: 1rem;
          background: linear-gradient(135deg, #3182ce, #2c5aa0);
          color: white;
          border: none;
          border-radius: 8px;
          font-size: 1.1rem;
          font-weight: bold;
          cursor: pointer;
          transition: all 0.2s;
          margin-top: 1rem;
        }

        .btn-primary:hover:not(:disabled) {
          background: linear-gradient(135deg, #2c5aa0, #2a4d8c);
          transform: translateY(-1px);
          box-shadow: 0 4px 12px rgba(49, 130, 206, 0.3);
        }

        .btn-primary:disabled {
          background: #a0aec0;
          cursor: not-allowed;
          transform: none;
          box-shadow: none;
        }

        .message {
          margin-top: 1rem;
          padding: 1rem;
          border-radius: 6px;
          text-align: center;
          font-weight: 600;
        }

        .message.success {
          background: #f0fff4;
          color: #22543d;
          border: 1px solid #9ae6b4;
        }

        .message.error {
          background: #fed7d7;
          color: #742a2a;
          border: 1px solid #feb2b2;
        }

        @media (max-width: 768px) {
          .form-row {
            flex-direction: column;
          }
          
          .lightning-upload {
            padding: 1rem;
          }
        }
      `}</style>
    </div>
  );
}
