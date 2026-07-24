import React, { useState, useEffect, useRef } from 'react';
import { Camera, RefreshCw, Upload, Check, FileText, Search, User, AlertTriangle, HelpCircle } from 'lucide-react';
import Tesseract from 'tesseract.js';

function EmployeeDashboard({ user, token, apiBase }) {
  const [consumers, setConsumers] = useState([]);
  const [selectedConsumerId, setSelectedConsumerId] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  
  // OCR & Image States
  const [imageSrc, setImageSrc] = useState(null);
  const [ocrLoading, setOcrLoading] = useState(false);
  const [ocrProgress, setOcrProgress] = useState(0);
  const [confidenceScore, setConfidenceScore] = useState(null);
  const [readingValue, setReadingValue] = useState('');
  const [isCameraActive, setIsCameraActive] = useState(false);
  
  // Receipt State
  const [generatedBill, setGeneratedBill] = useState(null);
  
  // Messaging
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const videoRef = useRef(null);
  const canvasRef = useRef(null);
  const streamRef = useRef(null);

  // Fetch consumers list on mount
  useEffect(() => {
    fetchConsumers();
  }, []);

  // Clean up camera stream on unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  const fetchConsumers = async () => {
    try {
      const response = await fetch(`${apiBase}/consumers`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setConsumers(data);
        if (data.length > 0) {
          setSelectedConsumerId(data[0].id);
        }
      }
    } catch (err) {
      setError('Failed to load consumers');
    }
  };

  const handleSearch = async (e) => {
    e.preventDefault();
    if (!searchQuery.trim()) {
      fetchConsumers();
      return;
    }

    try {
      const response = await fetch(`${apiBase}/consumers/search?query=${encodeURIComponent(searchQuery)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await response.json();
      if (response.ok) {
        setConsumers(data);
        if (data.length > 0) {
          setSelectedConsumerId(data[0].id);
        } else {
          setSelectedConsumerId('');
        }
      }
    } catch (err) {
      setError('Consumer search failed');
    }
  };

  // Camera Management
  const startCamera = async () => {
    setError('');
    setIsCameraActive(true);
    setImageSrc(null);
    setGeneratedBill(null);
    try {
      const constraints = { video: { facingMode: 'environment' } };
      const stream = await navigator.mediaDevices.getUserMedia(constraints);
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err) {
      console.error(err);
      setIsCameraActive(false);
      setError('Could not access camera. Try uploading an image or generating a mock meter image instead.');
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const captureFrame = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext('2d');
      
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;
      context.drawImage(video, 0, 0, canvas.width, canvas.height);
      
      const dataUrl = canvas.toDataURL('image/jpeg');
      setImageSrc(dataUrl);
      stopCamera();
      runOCR(dataUrl);
    }
  };

  // Local File Upload
  const handleFileUpload = (e) => {
    setError('');
    setGeneratedBill(null);
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => {
        setImageSrc(reader.result);
        runOCR(reader.result);
      };
      reader.readAsDataURL(file);
    }
  };

  // Generate a mock meter image (For offline sandbox testing)
  const generateMockMeterImage = () => {
    setError('');
    setGeneratedBill(null);
    stopCamera();

    const canvas = document.createElement('canvas');
    canvas.width = 400;
    canvas.height = 250;
    const ctx = canvas.getContext('2d');

    // Draw background outer box
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, 400, 250);

    // Draw meter dial bezel
    ctx.fillStyle = '#0f172a';
    ctx.fillRect(20, 20, 360, 210);

    // Draw a digital screen
    ctx.fillStyle = '#020617';
    ctx.fillRect(40, 50, 320, 100);
    ctx.strokeStyle = '#00e5ff';
    ctx.lineWidth = 2;
    ctx.strokeRect(40, 50, 320, 100);

    // Draw random number digits
    const mockValue = Math.floor(1000 + Math.random() * 8999).toString(); // e.g. "4852"
    ctx.font = 'bold 48px monospace';
    ctx.fillStyle = '#00e5ff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(mockValue, 200, 100);

    // Draw labels below
    ctx.font = '14px sans-serif';
    ctx.fillStyle = '#64748b';
    ctx.fillText('kWh - AC Static Electricity Meter', 200, 180);
    ctx.fillStyle = '#10b981';
    ctx.fillText('POWERPULSE INC.', 200, 205);

    const dataUrl = canvas.toDataURL('image/jpeg');
    setImageSrc(dataUrl);
    runOCR(dataUrl);
  };

  // Perform Tesseract.js OCR
  const runOCR = async (imageBlob) => {
    setOcrLoading(true);
    setOcrProgress(0);
    setConfidenceScore(null);
    setReadingValue('');
    
    try {
      const result = await Tesseract.recognize(imageBlob, 'eng', {
        logger: (m) => {
          if (m.status === 'recognizing') {
            setOcrProgress(Math.round(m.progress * 100));
          }
        }
      });

      const text = result.data.text;
      // Filter out non-numeric digits
      const digits = text.replace(/[^0-9]/g, '');
      const parsedDigits = digits ? parseInt(digits, 10).toString() : '';

      setReadingValue(parsedDigits);
      setConfidenceScore(Math.round(result.data.confidence));
      
      if (!parsedDigits) {
        setError('OCR complete but no digits were recognized. Please input reading manually.');
      } else {
        setSuccess('OCR completed successfully.');
      }
    } catch (err) {
      console.error(err);
      setError('OCR engine failed to load. Please enter reading value manually.');
    } finally {
      setOcrLoading(false);
    }
  };

  // Submit reading to backend to generate bill
  const handleSubmitReading = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (!selectedConsumerId) {
      setError('Please select a consumer first');
      return;
    }

    if (!readingValue) {
      setError('Please input a verified meter reading');
      return;
    }

    try {
      const response = await fetch(`${apiBase}/readings`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          consumer_id: selectedConsumerId,
          reading_value: Number(readingValue),
          ocr_confidence_score: confidenceScore || 100
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.message || 'Failed to submit meter reading');
      }

      setSuccess('Bill generated successfully!');
      setGeneratedBill(data.bill);
      
      // Reset OCR state but keep image source for review
      setReadingValue('');
      setConfidenceScore(null);
    } catch (err) {
      setError(err.message);
    }
  };

  const selectedConsumer = consumers.find(c => c.id === selectedConsumerId);

  return (
    <div className="dashboard-container">
      <div className="dashboard-header">
        <div className="dashboard-title">
          <h1>EB Auditor Console</h1>
          <p>Read client meters using camera OCR and audit instant bills</p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error">
          <AlertTriangle size={18} />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="alert alert-success">
          <Check size={18} />
          <span>{success}</span>
        </div>
      )}

      <div className="grid-2">
        {/* Step 1: Select Consumer & Capture Meter */}
        <div className="glass-card">
          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <User size={20} style={{ color: '#00e5ff' }} />
            1. Select Consumer Account
          </h2>

          <form onSubmit={handleSearch} style={{ display: 'flex', gap: '0.5rem', marginBottom: '1rem' }}>
            <div style={{ position: 'relative', flex: 1 }}>
              <Search size={16} style={{ position: 'absolute', left: '12px', top: '50%', transform: 'translateY(-50%)', color: '#64748b' }} />
              <input
                type="text"
                className="form-input"
                placeholder="Search by Meter ID, Name, or Email"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                style={{ paddingLeft: '2.5rem' }}
              />
            </div>
            <button type="submit" className="btn btn-secondary" style={{ width: 'auto' }}>Search</button>
          </form>

          <div className="form-group">
            <label htmlFor="consumerSelect">Target Consumer Account</label>
            <select
              id="consumerSelect"
              className="form-input"
              value={selectedConsumerId}
              onChange={(e) => {
                setSelectedConsumerId(e.target.value);
                setGeneratedBill(null);
              }}
            >
              {consumers.length === 0 ? (
                <option value="">-- No Consumers Found --</option>
              ) : (
                consumers.map(c => (
                  <option key={c.id} value={c.id}>
                    {c.name} ({c.meter_id}) - {c.email}
                  </option>
                ))
              )}
            </select>
          </div>

          {selectedConsumer && (
            <div style={{ padding: '1rem', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '10px', border: '1px solid var(--border-color)', marginBottom: '1.5rem', fontSize: '0.85rem' }}>
              <div style={{ fontWeight: 600, color: '#94a3b8', marginBottom: '0.25rem' }}>Consumer Details:</div>
              <div>Address: {selectedConsumer.address}</div>
              <div>Phone: {selectedConsumer.phone}</div>
            </div>
          )}

          <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem', marginTop: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Camera size={20} style={{ color: '#00e5ff' }} />
            2. Capture Meter Display
          </h2>

          {isCameraActive ? (
            <div style={{ marginBottom: '1rem' }}>
              <div className="webcam-container">
                <video ref={videoRef} autoPlay playsInline muted className="webcam-video"></video>
                <div className="webcam-overlay">
                  <div className="webcam-guide animate-pulse-cyan">Align Meter Numbers Here</div>
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', marginTop: '1rem' }}>
                <button type="button" className="btn btn-primary" onClick={captureFrame}>
                  Snap & Run OCR
                </button>
                <button type="button" className="btn btn-secondary" onClick={stopCamera}>
                  Cancel
                </button>
              </div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem', marginBottom: '1rem' }}>
              <button type="button" className="btn btn-primary" onClick={startCamera}>
                <Camera size={18} />
                Start Device Webcam
              </button>
              
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <label className="btn btn-secondary" style={{ flex: 1, margin: 0 }}>
                  <Upload size={18} />
                  Upload Photo
                  <input type="file" accept="image/*" onChange={handleFileUpload} style={{ display: 'none' }} />
                </label>

                <button type="button" className="btn btn-secondary" onClick={generateMockMeterImage} style={{ flex: 1 }}>
                  <RefreshCw size={18} />
                  Mock Meter (Demo)
                </button>
              </div>
            </div>
          )}

          {ocrLoading && (
            <div style={{ marginTop: '1.5rem', padding: '1rem', background: 'rgba(255, 255, 255, 0.02)', borderRadius: '10px', border: '1px solid rgba(255, 255, 255, 0.05)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.85rem', marginBottom: '0.5rem' }}>
                <span style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                  <div className="loader" style={{ width: '14px', height: '14px', borderWidth: '2px' }}></div>
                  OCR engine recognizing characters...
                </span>
                <span>{ocrProgress}%</span>
              </div>
              <div className="progress-bar-container">
                <div className="progress-bar-fill" style={{ width: `${ocrProgress}%` }}></div>
              </div>
            </div>
          )}

          {/* Hidden Canvas used for video capture rendering */}
          <canvas ref={canvasRef} style={{ display: 'none' }}></canvas>
        </div>

        {/* Step 2: OCR Results, Verification & Submission */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
          
          {imageSrc && (
            <div className="glass-card">
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Check size={20} style={{ color: '#10b981' }} />
                3. OCR Extraction Audit
              </h2>
              
              <div style={{ display: 'flex', gap: '1rem', alignItems: 'flex-start', marginBottom: '1.5rem' }}>
                <img 
                  src={imageSrc} 
                  alt="Captured Meter" 
                  style={{ width: '120px', height: '90px', objectFit: 'cover', borderRadius: '8px', border: '1px solid var(--border-color)' }} 
                />
                <div style={{ flex: 1, fontSize: '0.85rem' }}>
                  <div style={{ fontWeight: 600, color: '#94a3b8' }}>Scanned Source Preview</div>
                  <div style={{ marginTop: '0.5rem' }}>
                    OCR Confidence Score:{' '}
                    {confidenceScore !== null ? (
                      <strong style={{ color: confidenceScore > 70 ? '#10b981' : '#f59e0b' }}>
                        {confidenceScore}%
                      </strong>
                    ) : (
                      'N/A'
                    )}
                  </div>
                </div>
              </div>

              <form onSubmit={handleSubmitReading}>
                <div className="form-group">
                  <label htmlFor="readingInput">
                    Verified Reading Value (kWh)
                  </label>
                  <input
                    id="readingInput"
                    type="number"
                    className="form-input"
                    placeholder="Enter/correct reading digits"
                    value={readingValue}
                    onChange={(e) => setReadingValue(e.target.value)}
                    required
                  />
                  <small style={{ color: '#64748b', display: 'block', marginTop: '0.25rem' }}>
                    Auditor notice: Always check the scanned source above. Correct reading manually if OCR generated errors.
                  </small>
                </div>

                <button type="submit" className="btn btn-success" disabled={ocrLoading || !selectedConsumerId}>
                  <FileText size={18} />
                  Verify & Generate Bill
                </button>
              </form>
            </div>
          )}

          {/* Generated Bill Print Receipt */}
          {generatedBill && (
            <div className="glass-card">
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '1.25rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <FileText size={20} style={{ color: '#00e5ff' }} />
                Digital Bill Receipt
              </h2>
              
              <div className="receipt-box">
                <div className="receipt-header">
                  <div className="receipt-title">POWERPULSE BOARD</div>
                  <div style={{ fontSize: '0.75rem', color: '#64748b' }}>BILL RECEIPT INVOICE</div>
                </div>
                
                <div className="receipt-row">
                  <span>Consumer:</span>
                  <span>{selectedConsumer ? selectedConsumer.name : 'Unknown'}</span>
                </div>
                <div className="receipt-row">
                  <span>Meter Connection:</span>
                  <span>{selectedConsumer ? selectedConsumer.meter_id : 'N/A'}</span>
                </div>
                <div className="receipt-row">
                  <span>Invoice ID:</span>
                  <span>{generatedBill.id.substring(0, 10).toUpperCase()}...</span>
                </div>
                <div className="receipt-row">
                  <span>Date Generated:</span>
                  <span>{new Date(generatedBill.generated_date).toLocaleDateString()}</span>
                </div>
                <div className="receipt-row">
                  <span>Due Date:</span>
                  <span>{new Date(generatedBill.due_date).toLocaleDateString()}</span>
                </div>

                <div className="receipt-divider"></div>

                <div className="receipt-row">
                  <span>Current Reading:</span>
                  <span>{generatedBill.current_reading} kWh</span>
                </div>
                <div className="receipt-row">
                  <span>Previous Reading:</span>
                  <span>{generatedBill.previous_reading} kWh</span>
                </div>
                <div className="receipt-row" style={{ fontWeight: 700 }}>
                  <span>Usage Units:</span>
                  <span>{generatedBill.usage_units} Units</span>
                </div>

                <div className="receipt-divider"></div>

                {generatedBill.breakdown && generatedBill.breakdown.map((item, idx) => (
                  <div className="receipt-row" key={idx} style={{ color: '#94a3b8', fontSize: '0.8rem' }}>
                    <span>Slab: {item.slab} ({item.units} units × ₹{item.rate})</span>
                    <span>₹{item.cost.toFixed(2)}</span>
                  </div>
                ))}

                <div className="receipt-divider"></div>

                <div className="receipt-row receipt-total">
                  <span>TOTAL AMOUNT:</span>
                  <span>₹{generatedBill.total_amount.toFixed(2)}</span>
                </div>
                
                <div style={{ textAlign: 'center', marginTop: '1rem', fontSize: '0.75rem', color: '#10b981', fontWeight: 600 }}>
                  *** BILL GENERATED & POSTED INSTANTLY ***
                </div>
              </div>
            </div>
          )}

        </div>
      </div>
    </div>
  );
}

export default EmployeeDashboard;
