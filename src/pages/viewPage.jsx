import React, { useCallback, useEffect, useState, useRef } from 'react';
import { ArrowLeft, AlertCircle, Loader, FileText, Camera, CameraOff, ChevronLeft, ChevronRight } from 'lucide-react';
import { useParams, useNavigate } from 'react-router-dom';
import { getSignedUrl } from '../supabase/supabaseStorage';
import { supabase } from '../supabase/supabaseClient';
import FaceTracking from '../backend/faceTracking';

export default function ViewPage() {
  const { filePath } = useParams();
  const navigate = useNavigate();
  const [pdfUrl, setPdfUrl] = useState('');
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [numPages, setNumPages] = useState(null);
  const [pageNumber, setPageNumber] = useState(1);
  const [faceTrackingEnabled, setFaceTrackingEnabled] = useState(false);
  const pdfContainerRef = useRef(null);

  
const goToNextPage = useCallback(() => {
  setPageNumber((prev) => Math.min(prev + 1, numPages || 999));
}, [numPages]);

  const goToPreviousPage = useCallback(() => {
  setPageNumber((prev) => Math.max(prev - 1, 1));
}, []);

  const handleFaceTrackingAction = (direction) => {
    
    
    if (direction === 'right') {
      goToNextPage();
    } else if (direction === 'left') {
      goToPreviousPage();
    }
  };
  useEffect(() => {
    if (pdfContainerRef.current && pdfUrl) {
      pdfContainerRef.current.innerHTML = '';
      const objectElement = document.createElement('object');
      objectElement.data = `${pdfUrl}#page=${pageNumber}&toolbar=0&navpanes=0&scrollbar=0&view=FitV&zoom=page-width`;
      objectElement.type = 'application/pdf';
      objectElement.style.width = '100%';
      objectElement.style.height = '100%';
      objectElement.style.border = 'none';
      objectElement.style.overflow = 'hidden';
    
      const embedElement = document.createElement('embed');
      embedElement.src = `${pdfUrl}#page=${pageNumber}&toolbar=0&navpanes=0&scrollbar=0&view=FitH&zoom=page-width`;
      embedElement.type = 'application/pdf';
      embedElement.style.width = '100%';
      embedElement.style.height = '100%';
      embedElement.style.border = 'none';
      
      objectElement.appendChild(embedElement);
    
      const wrapper = document.createElement('div');
      wrapper.style.width = '100%';
      wrapper.style.height = '100%';
      wrapper.style.overflow = 'hidden';
      wrapper.style.position = 'relative';
      
      wrapper.appendChild(objectElement);
      pdfContainerRef.current.appendChild(wrapper);
      
      const preventScroll = (e) => {
        e.preventDefault();
        e.stopPropagation();
        
        if (e.deltaY > 0) {
          goToNextPage();
        } else if (e.deltaY < 0) {
          goToPreviousPage();
        }
      };
      
      wrapper.addEventListener('wheel', preventScroll, { passive: false });
      
      return () => {
        wrapper?.removeEventListener('wheel', preventScroll);
      };
    }
  }, [pageNumber, pdfUrl]);

  useEffect(() => {
    const checkAuth = async () => {
      const { data: { user } } = await supabase.auth.getUser();
      console.log('ViewPage - User check:', user);
      setUser(user);
      if (!user) {
        console.log('ViewPage - No user, redirecting to login');
        navigate('/login');
      }
    };
    checkAuth();
  }, [navigate]);

  useEffect(() => {
    const loadPdf = async () => {
      if (!filePath) {
        setError('No file path provided');
        setLoading(false);
        return;
      }

      try {
        setLoading(true);
        setError('');
        const decodedPath = decodeURIComponent(filePath);
        const signedUrl = await getSignedUrl(decodedPath);
        setPdfUrl(signedUrl);
      } catch (err) {
        setError('Failed to load PDF: ' + err.message);
        console.error('Error loading PDF:', err.message);
      } finally {
        setLoading(false);
      }
    };

    loadPdf();
  }, [filePath]);

  const handleBack = () => {
    navigate('/home');
  };

  const handlePlayButton = () => {
    setFaceTrackingEnabled(!faceTrackingEnabled);
  };

  const getFileName = () => {
    if (!filePath) return 'Unknown File';
    return decodeURIComponent(filePath).split('/').pop();
  };

  // Keyboard nav
  useEffect(() => {
  const handleKeyPress = (e) => {
    if (e.key === 'ArrowLeft') goToPreviousPage();
    else if (e.key === 'ArrowRight') goToNextPage();
  };

     window.addEventListener('keydown', handleKeyPress);
  return () => window.removeEventListener('keydown', handleKeyPress);
}, [goToPreviousPage, goToNextPage]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 flex items-center justify-center">
        <div className="bg-white/10 backdrop-blur-sm rounded-2xl p-8 text-center border border-white/20">
          <Loader className="h-12 w-12 animate-spin text-blue-400 mx-auto mb-4" />
          <p className="text-white/90 text-lg">Loading PDF...</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 flex items-center justify-center p-4">
        <div className="max-w-md mx-auto bg-white/10 backdrop-blur-sm rounded-2xl p-8 text-center border border-white/20">
          <AlertCircle className="h-16 w-16 text-red-400 mx-auto mb-4" />
          <h2 className="text-xl font-semibold text-white mb-2">Error Loading PDF</h2>
          <p className="text-white/70 mb-6">{error}</p>
          <button
            onClick={handleBack}
            className="bg-blue-600 hover:bg-blue-700 text-white px-6 py-3 rounded-xl transition-all duration-200 font-medium shadow-lg hover:shadow-blue-500/25 flex items-center space-x-2 mx-auto"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Home</span>
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-indigo-900 flex flex-col relative">
      {/* Header */}
      <div className="bg-white/10 backdrop-blur-sm border-b border-white/20 shadow-lg">
        <div className="max-w-7xl mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <button
                onClick={handleBack}
                className="text-white/80 hover:text-white hover:bg-white/10 p-2 rounded-xl transition-all duration-200"
                title="Back to Home"
              >
                <ArrowLeft className="h-6 w-6" />
              </button>
              <div className="flex items-center space-x-3">
                <div className="p-2 bg-blue-500/20 rounded-xl">
                  <FileText className="h-6 w-6 text-blue-400" />
                </div>
                <div>
                  <h1 className="text-xl font-semibold text-white truncate max-w-md">
                    {getFileName()}
                  </h1>
                  <p className="text-sm text-white/60">
                    Page {pageNumber} {numPages && `of ${numPages}`}
                  </p>
                </div>
              </div>
            </div>
            
            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-2 bg-white/10 rounded-xl px-4 py-2">
                <button
                  onClick={goToPreviousPage}
                  disabled={pageNumber <= 1}
                  className="text-white/80 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed p-1 rounded hover:bg-white/10 transition-all duration-200"
                  title="Previous Page"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>
                <span className="text-white text-sm px-3 min-w-[60px] text-center">
                  {pageNumber}
                </span>
                <button
                  onClick={goToNextPage}
                  disabled={numPages && pageNumber >= numPages}
                  className="text-white/80 hover:text-white disabled:opacity-50 disabled:cursor-not-allowed p-1 rounded hover:bg-white/10 transition-all duration-200"
                  title="Next Page"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </div>
              
              {/* Face Tracking button */}
              <button
                onClick={handlePlayButton}
                className={`${
                  faceTrackingEnabled 
                    ? 'bg-red-600 hover:bg-red-700' 
                    : 'bg-blue-600 hover:bg-blue-700'
                } text-white px-4 py-2 rounded-xl transition-all duration-200 flex items-center space-x-2`}
                title={faceTrackingEnabled ? "Stop Face Tracking" : "Start Face Tracking"}
              >
                {faceTrackingEnabled ? (
                  <CameraOff className="h-5 w-5" />
                ) : (
                  <Camera className="h-5 w-5" />
                )}
                <span className="hidden sm:inline">
                  {faceTrackingEnabled ? 'Stop' : 'Start'} Tracking
                </span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="flex-1 flex">
        {/* PDF's */}
        <div className="flex-1 flex items-center justify-center p-8">
          {pdfUrl ? (
            <div className="w-full h-full max-h-[80vh] bg-white rounded-lg shadow-2xl overflow-hidden relative">
              <div 
                ref={pdfContainerRef}
                className="w-full h-full"
                style={{
                  overflow: 'hidden',
                  position: 'relative'
                }}
              />
              
             
            
              <div className="absolute bottom-4 right-4 bg-black/70 text-white text-xs px-3 py-2 rounded-lg">
                Use ← → keys or scroll wheel to navigate
              </div>
            </div>
          ) : (
            <div className="flex items-center justify-center h-full">
              <div className="text-center">
                <div className="p-4 bg-white/10 rounded-2xl mb-4 inline-block">
                  <AlertCircle className="h-12 w-12 text-white/60 mx-auto" />
                </div>
                <p className="text-white/70 text-lg">No PDF URL available</p>
              </div>
            </div>
          )}
        </div>

        {faceTrackingEnabled && (
          <div className="w-80 bg-black/20 backdrop-blur-sm border-l border-white/20 p-4">
            <div className="mb-4">
              <h3 className="text-white font-semibold mb-2">Face Tracking Active</h3>
              <p className="text-white/70 text-sm mb-4">
                Turn your head <strong>LEFT</strong> for previous page, <strong>RIGHT</strong> for next page
              </p>
              <div className="text-xs text-white/50 mb-4">
                Current page: {pageNumber}
              </div>
            </div>
            <FaceTracking onAction={handleFaceTrackingAction} />
          </div>
        )}
      </div>

      <div className="fixed bottom-4 left-4 bg-black/50 text-white text-xs p-2 rounded">
        Page: {pageNumber} | Face Tracking: {faceTrackingEnabled ? 'ON' : 'OFF'}
      </div>
    </div>
  );
}