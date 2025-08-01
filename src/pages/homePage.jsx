import React, { useEffect, useState } from 'react';
import { Upload, FileText, Trash2, Eye, LogOut, Music, AlertCircle, Download } from 'lucide-react';
import {
  uploadPdf,
  listPdfs,
  getSignedUrl,
  deletePdf,
} from '../supabase/supabaseStorage';
import { supabase } from '../supabase/supabaseClient';
import { signOut } from '../supabase/auth';
import { useNavigate } from 'react-router-dom';

export default function HomePage() {
  const [pdfs, setPdfs] = useState([]);
  const [user, setUser] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    supabase.auth.getUser().then(({ data: { user } }) => {
      setUser(user);
      if (user) {
        loadPdfs(user.id);
      } else {
        navigate('/login');
      }
    });
  }, [navigate]);

  const loadPdfs = async (userId) => {
    try {
      const files = await listPdfs(userId);
      const signedUrls = await Promise.all(
        files.map(async (file) => ({
          name: file.name,
          path: `${userId}/${file.name}`,
          url: await getSignedUrl(`${userId}/${file.name}`),
          size: formatFileSize(file.metadata?.size || 0),
          uploadedAt: file.created_at || new Date().toISOString(),
        }))
      );
      setPdfs(signedUrls);
    } catch (err) {
      setError('Failed to load PDFs: ' + err.message);
      console.error('Error loading PDFs:', err.message);
    }
  };

  const formatFileSize = (bytes) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  const handleFileUpload = async (files) => {
    if (!user) return;
    
    setUploading(true);
    setError('');

    try {
      for (const file of files) {
        if (!file.type.includes('pdf')) {
          setError('Please select only PDF files');
          continue;
        }
        if (file.size > 10 * 1024 * 1024) {
          setError('File size must be less than 10MB');
          continue;
        }
        
        await uploadPdf(file, user.id);
      }
      await loadPdfs(user.id);
    } catch (err) {
      setError('Upload failed: ' + err.message);
      console.error('Upload error:', err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleFileSelect = (e) => {
    const selectedFiles = Array.from(e.target.files);
    handleFileUpload(selectedFiles);
    e.target.value = '';
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const droppedFiles = Array.from(e.dataTransfer.files);
    handleFileUpload(droppedFiles);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setDragOver(false);
  };

  const handleDelete = async (filePath) => {
    try {
      await deletePdf(filePath);
      await loadPdfs(user.id);
    } catch (err) {
      setError('Delete failed: ' + err.message);
      console.error('Delete error:', err.message);
    }
  };

  const handleOpen = (filePath) => {
    navigate(`/pdf/${encodeURIComponent(filePath)}`);
  };

  const handleSignOut = async () => {
    try {
      await signOut();
      navigate('/login');
    } catch (err) {
      setError('Sign out failed: ' + err.message);
    }
  };

  return (
    <div className="min-h-screen w-screen bg-[#020c1b] overflow-hidden">

      {/* /Background image */}
      <div
        className="absolute inset-0 bg-cover bg-center bg-no-repeat"
        style={{
          backgroundImage: `url('https://media.istockphoto.com/id/1498657258/vector/abstract-dark-blue-blurred-defocused-gradient-background-with-dynamic-effect.jpg?s=612x612&w=0&k=20&c=vMPhXTUdwfOK04ZM7k7qRPahqb3EogVJSWI5NmFpo9U=')`
        }}
      />
      
      
      <div className="absolute inset-0 bg-gradient-to-br from-blue-950/60 via-slate-900/50 to-indigo-950/60" />
      <div className="absolute inset-0 overflow-hidden">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-blue-800/15 rounded-full blur-3xl animate-pulse"></div>
        <div className="absolute bottom-1/4 right-1/4 w-80 h-80 bg-indigo-700/10 rounded-full blur-3xl animate-pulse" style={{animationDelay: '2s'}}></div>
        <div className="absolute top-1/2 left-1/2 transform -translate-x-1/2 -translate-y-1/2 w-72 h-72 bg-slate-700/8 rounded-full blur-3xl animate-pulse" style={{animationDelay: '4s'}}></div>
      </div>
      <div className="absolute inset-0 bg-black/50" />
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-20 left-10 text-blue-400/40 animate-bounce drop-shadow-[0_0_8px_rgba(59,130,246,0.3)]" style={{animationDelay: '0s', animationDuration: '3s'}}>
          <Music className="w-8 h-8" />
        </div>
        <div className="absolute top-40 right-20 text-indigo-400/35 animate-bounce drop-shadow-[0_0_6px_rgba(99,102,241,0.25)]" style={{animationDelay: '1s', animationDuration: '4s'}}>
          <Music className="w-6 h-6" />
        </div>
        <div className="absolute bottom-32 left-16 text-slate-400/40 animate-bounce drop-shadow-[0_0_10px_rgba(148,163,184,0.3)]" style={{animationDelay: '2s', animationDuration: '3.5s'}}>
          <Music className="w-10 h-10" />
        </div>
        <div className="absolute bottom-20 right-10 text-blue-500/35 animate-bounce drop-shadow-[0_0_8px_rgba(59,130,246,0.25)]" style={{animationDelay: '0.5s', animationDuration: '2.5s'}}>
          <Music className="w-7 h-7" />
        </div>
      </div>

      {/* Header */}
      <div className="relative z-10 bg-black/30 backdrop-blur-2xl border-b border-slate-600/40">
        <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <Music className="w-8 h-8 text-blue-400 drop-shadow-[0_0_8px_rgba(59,130,246,0.4)]" />
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-400 via-slate-300 to-indigo-400 bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(59,130,246,0.2)]">
              FlowSheet
            </h1>
          </div>
          
          <div className="flex items-center space-x-4">
            <span className="text-gray-300 text-sm">
              Welcome, {user?.email}
            </span>
            <button
              onClick={handleSignOut}
              className="flex items-center space-x-2 px-4 py-2 bg-white/10 hover:bg-white/20 border border-gray-600/50 hover:border-gray-500/70 rounded-xl text-gray-300 hover:text-white transition-all duration-200 transform hover:scale-[1.02]"
            >
              <LogOut className="w-4 h-4" />
              <span>Sign Out</span>
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="relative z-10 max-w-6xl mx-auto p-6">
        <div className="text-center mb-8">
          <h2 className="text-4xl font-bold bg-gradient-to-r from-blue-400 via-slate-300 to-indigo-400 bg-clip-text text-transparent drop-shadow-[0_0_15px_rgba(59,130,246,0.2)] mb-4">
            Your PDF Library
          </h2>
          <p className="text-gray-300 text-lg">Upload and manage your music sheets and documents</p>
        </div>

        {/* Error Display */}
        {error && (
          <div className="mb-6 bg-red-500/20 border border-red-500/50 rounded-2xl p-4 backdrop-blur-2xl">
            <div className="flex items-center space-x-2">
              <AlertCircle className="w-5 h-5 text-red-400" />
              <p className="text-red-200">{error}</p>
            </div>
          </div>
        )}

        {/* Upload Section */}
        <div className="bg-black/50 backdrop-blur-2xl rounded-3xl p-8 shadow-2xl border border-slate-600/40 hover:border-slate-500/50 transition-all duration-300 shadow-slate-900/20 mb-8">
          <div
            className={`relative border-2 border-dashed rounded-2xl p-8 text-center transition-all duration-300 ${
              dragOver
                ? 'border-blue-400 bg-blue-500/10 scale-[1.02]'
                : 'border-slate-600/50 bg-white/5 hover:border-slate-500/70 hover:bg-white/10'
            }`}
            onDrop={handleDrop}
            onDragOver={handleDragOver}
            onDragLeave={handleDragLeave}
          >
            <input
              type="file"
              multiple
              accept="application/pdf"
              onChange={handleFileSelect}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
              disabled={uploading}
            />
            
            <div className="space-y-4">
              <div className="flex justify-center">
                <Upload 
                  className={`w-16 h-16 transition-colors drop-shadow-[0_0_8px_rgba(59,130,246,0.3)] ${
                    dragOver ? 'text-blue-400' : 'text-gray-400'
                  }`} 
                />
              </div>
              
              <div>
                <p className="text-xl font-semibold text-white mb-2">
                  {dragOver ? 'Drop your PDFs here' : 'Upload PDF Files'}
                </p>
                <p className="text-gray-400">
                  Drag and drop or click to browse • Max 10MB per file
                </p>
              </div>
              
              {uploading && (
                <div className="flex items-center justify-center space-x-2 text-blue-400">
                  <div className="w-6 h-6 border-2 border-blue-400/30 border-t-blue-400 rounded-full animate-spin"></div>
                  <span>Uploading...</span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* PDF's */}
        <div className="bg-black/50 backdrop-blur-2xl rounded-3xl shadow-2xl border border-slate-600/40 hover:border-slate-500/50 transition-all duration-300 shadow-slate-900/20">
          <div className="p-6 border-b border-slate-600/40">
            <h3 className="text-xl font-semibold text-white flex items-center space-x-2">
              <FileText className="w-6 h-6 text-blue-400 drop-shadow-[0_0_8px_rgba(59,130,246,0.3)]" />
              <span>Your Documents ({pdfs.length})</span>
            </h3>
          </div>
          
          <div className="p-6">
            {pdfs.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-16 h-16 text-gray-500 mx-auto mb-4 drop-shadow-[0_0_8px_rgba(148,163,184,0.2)]" />
                <p className="text-gray-400 text-lg mb-2">No PDFs uploaded yet</p>
                <p className="text-gray-500 text-sm">Upload your first PDF to get started</p>
              </div>
            ) : (
              <div className="max-h-96 overflow-y-auto pr-2 space-y-3">
                {pdfs.map((pdf, index) => (
                  <div
                    key={pdf.path}
                    className="group bg-white/5 hover:bg-white/10 border border-slate-600/40 hover:border-slate-500/70 rounded-2xl p-4 transition-all duration-200 cursor-pointer transform hover:scale-[1.02] shadow-slate-900/20"
                    onClick={() => handleOpen(pdf.path)}
                  >
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4 min-w-0 flex-1">
                        <div className="flex-shrink-0">
                          <div className="w-12 h-12 bg-red-500/20 border border-red-500/30 rounded-xl flex items-center justify-center group-hover:bg-red-500/30 transition-colors">
                            <FileText className="w-6 h-6 text-red-400 drop-shadow-[0_0_4px_rgba(239,68,68,0.3)]" />
                          </div>
                        </div>
                        
                        <div className="min-w-0 flex-1">
                          <h4 className="text-white font-medium truncate group-hover:text-blue-300 transition-colors">
                            {pdf.name}
                          </h4>
                          <div className="flex items-center space-x-4 text-sm text-gray-400 mt-1">
                            <span>{pdf.size}</span>
                            <span>•</span>
                            <span>
                              {new Date(pdf.uploadedAt).toLocaleDateString()}
                            </span>
                          </div>
                        </div>
                      </div>
                      
                      <div className="flex items-center space-x-2 opacity-0 group-hover:opacity-100 transition-opacity">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpen(pdf.path);
                          }}
                          className="p-2 bg-blue-500/20 hover:bg-blue-500/30 border border-blue-500/30 rounded-xl text-blue-400 hover:text-blue-300 transition-all duration-200 transform hover:scale-110"
                          title="View PDF"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                        
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            window.open(pdf.url, '_blank');
                          }}
                          className="p-2 bg-green-500/20 hover:bg-green-500/30 border border-green-500/30 rounded-xl text-green-400 hover:text-green-300 transition-all duration-200 transform hover:scale-110"
                          title="Download PDF"
                        >
                          <Download className="w-4 h-4" />
                        </button>
                        
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDelete(pdf.path);
                          }}
                          className="p-2 bg-red-500/20 hover:bg-red-500/30 border border-red-500/30 rounded-xl text-red-400 hover:text-red-300 transition-all duration-200 transform hover:scale-110"
                          title="Delete PDF"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
      <div className="absolute top-20 left-10 w-3 h-3 bg-blue-500/30 rounded-full animate-ping drop-shadow-[0_0_4px_rgba(59,130,246,0.4)] z-0"></div>
      <div className="absolute bottom-20 right-20 w-2 h-2 bg-indigo-500/30 rounded-full animate-ping drop-shadow-[0_0_3px_rgba(99,102,241,0.4)] z-0" style={{animationDelay: '1s'}}></div>
      <div className="absolute top-1/2 left-20 w-1 h-1 bg-slate-400/40 rounded-full animate-pulse drop-shadow-[0_0_2px_rgba(148,163,184,0.3)] z-0"></div>
      <div className="absolute top-32 right-32 w-2 h-2 bg-blue-400/30 rounded-full animate-pulse drop-shadow-[0_0_3px_rgba(59,130,246,0.3)] z-0" style={{animationDelay: '2s'}}></div>
    </div>
  );
}