import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { useNavigate } from 'react-router-dom';
import { Users, Upload, FileText, LogOut, LayoutDashboard, CheckCircle, Trash2, AlertCircle, RefreshCw, List, Grid, FileSpreadsheet } from 'lucide-react';

const Dashboard = () => {
  const [agents, setAgents] = useState([]);
  const [leads, setLeads] = useState([]);
  const [file, setFile] = useState(null);
  const [loading, setLoading] = useState(false);
  const [viewMode, setViewMode] = useState('distributed'); // 'distributed' or 'master'
  
  // Form State
  const [newAgent, setNewAgent] = useState({ name: '', email: '', mobile: '', password: '' });
  
  // Separate messages to keep UI clean
  const [agentMessage, setAgentMessage] = useState({ text: '', type: '' });
  const [systemMessage, setSystemMessage] = useState({ text: '', type: '' });
  
  const navigate = useNavigate();
  const userInfo = JSON.parse(localStorage.getItem('userInfo'));
  
  const config = {
    headers: { Authorization: `Bearer ${userInfo?.token}` },
  };

  useEffect(() => {
    if(!userInfo) {
      navigate('/login');
    } else {
      fetchData();
    }
  }, [navigate]);

  const fetchData = async () => {
    try {
      const agentRes = await axios.get('/api/agents', config);
      const leadRes = await axios.get('/api/leads', config); 
      setAgents(agentRes.data);
      setLeads(leadRes.data);
    } catch (error) {
      if(error.response?.status === 401) logout();
    }
  };

  // --- 1. CREATE AGENT ---
  const handleCreateAgent = async (e) => {
    e.preventDefault();
    setAgentMessage({ text: '', type: '' }); 
    
    // Frontend validation for immediate feedback
    if (newAgent.password.length < 6) {
        setAgentMessage({ text: 'Password must be at least 6 characters.', type: 'error' });
        return;
    }

    try {
      await axios.post('/api/agents', newAgent, config);
      setAgentMessage({ text: 'Agent created successfully!', type: 'success' });
      setNewAgent({ name: '', email: '', mobile: '', password: '' }); 
      fetchData(); 
      setTimeout(() => setAgentMessage({ text: '', type: '' }), 3000);
    } catch (error) {
      setAgentMessage({ text: error.response?.data?.message || 'Error creating agent', type: 'error' });
    }
  };

  // --- 2. UPLOAD FILE ---
  const handleFileUpload = async (e) => {
    e.preventDefault();
    if(!file) return;
    
    setLoading(true);
    const formData = new FormData();
    formData.append('file', file);

    try {
      const { data } = await axios.post('/api/upload', formData, config);
      setSystemMessage({ text: `Success! ${data.leadsCreated} tasks processed.`, type: 'success' });
      setFile(null);
      // Reset file input value manually
      document.getElementById('fileInput').value = "";
      fetchData();
    } catch (error) {
      setSystemMessage({ text: error.response?.data?.message || 'Upload failed', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  // --- 3. REDISTRIBUTE (Re-assign existing leads) ---
  const handleRedistribute = async () => {
    if(agents.length === 0) return alert("You need agents to distribute tasks!");
    
    try {
        setLoading(true);
        // Using PUT request to update existing leads
        const { data } = await axios.put('/api/leads', {}, config); 
        setSystemMessage({ text: data.message, type: 'success' });
        fetchData();
    } catch (error) {
        setSystemMessage({ text: 'Redistribution failed', type: 'error' });
    } finally {
        setLoading(false);
    }
  };

  // --- 4. RESET / CLEAR ALL ---
  const handleReset = async () => {
    if(!window.confirm('Are you sure? This deletes ALL leads. Use "Redistribute" if you just want to re-assign.')) return;
    
    try {
      await axios.delete('/api/leads', config);
      setSystemMessage({ text: 'All data cleared.', type: 'success' });
      fetchData();
    } catch (error) {
      setSystemMessage({ text: 'Error clearing data', type: 'error' });
    }
  };

  const logout = () => {
    localStorage.removeItem('userInfo');
    navigate('/login');
  };

  return (
    <div className="min-h-screen bg-slate-50 font-sans text-slate-800">
      
      {/* --- NAVBAR --- */}
      <nav className="bg-white shadow-sm border-b border-slate-200 px-6 py-4 flex justify-between items-center sticky top-0 z-50">
        <div className="flex items-center gap-2 text-indigo-600">
          <LayoutDashboard size={28} />
          <h1 className="text-xl font-bold tracking-tight text-slate-900">TaskDistributor</h1>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-sm font-medium text-slate-600 hidden sm:block">Admin: {userInfo?.email}</span>
          <button onClick={logout} className="flex items-center gap-2 bg-slate-100 text-slate-600 px-4 py-2 rounded-lg hover:bg-slate-200 transition-colors text-sm font-medium">
            <LogOut size={18} /> Logout
          </button>
        </div>
      </nav>

      <main className="max-w-7xl mx-auto p-6 lg:p-8 space-y-8">
        
        {/* --- SYSTEM GLOBAL ALERT --- */}
        {systemMessage.text && (
          <div className={`p-4 rounded-lg flex items-center gap-3 shadow-sm animate-fade-in ${
            systemMessage.type === 'success' ? 'bg-green-50 text-green-700 border border-green-200' : 'bg-red-50 text-red-700 border border-red-200'
          }`}>
            {systemMessage.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
            <span className="font-medium">{systemMessage.text}</span>
            <button onClick={() => setSystemMessage({text:'', type:''})} className="ml-auto text-sm underline opacity-70">Dismiss</button>
          </div>
        )}

        {/* --- STATS CARDS --- */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex justify-between items-center transition-transform hover:scale-[1.01]">
             <div><p className="text-slate-500 text-sm font-medium">Total Agents</p><p className="text-3xl font-bold text-slate-800">{agents.length}</p></div>
             <div className="bg-blue-50 p-3 rounded-full text-blue-600"><Users size={24} /></div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 flex justify-between items-center transition-transform hover:scale-[1.01]">
             <div><p className="text-slate-500 text-sm font-medium">Total Uploaded Leads</p><p className="text-3xl font-bold text-slate-800">{leads.length}</p></div>
             <div className="bg-indigo-50 p-3 rounded-full text-indigo-600"><FileText size={24} /></div>
          </div>
          <div className="bg-gradient-to-r from-indigo-500 to-purple-600 p-6 rounded-xl shadow-md text-white flex justify-between items-center">
             <div><p className="text-indigo-100 text-sm font-medium">System Status</p><p className="text-2xl font-bold">Active</p></div>
             <div className="bg-white/20 p-3 rounded-full text-white"><CheckCircle size={24} /></div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          
          {/* --- LEFT COLUMN: CREATE AGENT --- */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100 h-fit sticky top-24">
            <h2 className="text-lg font-bold text-slate-800 mb-4 flex items-center gap-2 border-b pb-4">
              <Users size={20} className="text-indigo-600"/> Add Agent
            </h2>
            
            {/* Agent Form Specific Alert */}
            {agentMessage.text && (
                <div className={`mb-4 p-3 rounded text-sm flex items-center gap-2 ${agentMessage.type === 'error' ? 'bg-red-50 text-red-600' : 'bg-green-50 text-green-600'}`}>
                    <AlertCircle size={16} /> {agentMessage.text}
                </div>
            )}

            <form onSubmit={handleCreateAgent} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Name</label>
                <input type="text" placeholder="John Doe" className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={newAgent.name} onChange={(e) => setNewAgent({...newAgent, name: e.target.value})} required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Email</label>
                <input type="email" placeholder="john@example.com" className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={newAgent.email} onChange={(e) => setNewAgent({...newAgent, email: e.target.value})} required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Mobile</label>
                <input type="text" placeholder="+1234567890" className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={newAgent.mobile} onChange={(e) => setNewAgent({...newAgent, mobile: e.target.value})} required />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-500 uppercase mb-1">Password</label>
                <input type="password" placeholder="Min 6 chars" className="w-full border border-slate-300 rounded-lg p-2.5 text-sm focus:ring-2 focus:ring-indigo-500 outline-none"
                  value={newAgent.password} onChange={(e) => setNewAgent({...newAgent, password: e.target.value})} required />
              </div>
              <button type="submit" className="w-full bg-slate-900 text-white py-2.5 rounded-lg hover:bg-slate-800 transition-all font-medium text-sm shadow-lg shadow-slate-200 mt-2">
                Create Agent
              </button>
            </form>
          </div>

          {/* --- RIGHT COLUMN: UPLOAD & ACTIONS --- */}
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white p-6 rounded-xl shadow-sm border border-slate-100">
              <div className="flex flex-wrap justify-between items-center mb-6 gap-4 border-b pb-4">
                <h2 className="text-lg font-bold text-slate-800 flex items-center gap-2">
                  <Upload size={20} className="text-indigo-600"/> Manage Data
                </h2>
                
                {/* ACTION BUTTONS (Only show if leads exist) */}
                {leads.length > 0 && (
                  <div className="flex gap-2">
                    <button onClick={handleRedistribute} disabled={loading} className="flex items-center gap-1.5 text-xs font-bold text-purple-700 bg-purple-50 px-4 py-2 rounded-lg border border-purple-100 hover:bg-purple-100 transition-colors">
                        <RefreshCw size={14} className={loading ? "animate-spin" : ""} /> Redistribute
                    </button>
                    <button onClick={handleReset} className="flex items-center gap-1.5 text-xs font-bold text-red-600 bg-red-50 px-4 py-2 rounded-lg border border-red-100 hover:bg-red-100 transition-colors">
                        <Trash2 size={14} /> Clear All
                    </button>
                  </div>
                )}
              </div>

              <div className="bg-indigo-50 border border-indigo-100 p-4 rounded-lg mb-6">
                <div className="flex gap-3">
                    <FileSpreadsheet className="text-indigo-600 mt-1 flex-shrink-0" size={20} />
                    <p className="text-sm text-indigo-900 leading-relaxed">
                        <strong>Instruction:</strong> Upload a <b>CSV</b> or <b>Excel (.xlsx, .xls)</b> file.<br/>
                        Headers required: <code>FirstName, Phone, Notes</code>.<br/>
                        <span className="text-xs opacity-75">Tasks will be distributed equally among your {agents.length} agents.</span>
                    </p>
                </div>
              </div>

              <form onSubmit={handleFileUpload} className="flex flex-col sm:flex-row gap-3 items-center bg-slate-50 p-4 rounded-xl border border-dashed border-slate-300">
                <input 
                  id="fileInput"
                  type="file" 
                  onChange={(e) => setFile(e.target.files[0])}
                  className="block w-full text-sm text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-white file:text-indigo-700 hover:file:bg-indigo-50 cursor-pointer" 
                  accept=".csv, .xlsx, .xls"
                />
                <button type="submit" disabled={agents.length === 0 || loading || !file} className="w-full sm:w-auto px-6 py-2 rounded-full text-white text-sm font-medium shadow-sm transition-all bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 disabled:cursor-not-allowed">
                  {loading ? 'Processing...' : 'Upload File'}
                </button>
              </form>
            </div>

            {/* --- DATA VIEW TOGGLE --- */}
            <div className="flex items-center gap-4 border-b border-slate-200">
                <button onClick={() => setViewMode('distributed')} className={`flex items-center gap-2 pb-3 text-sm font-medium transition-colors ${viewMode === 'distributed' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
                    <Grid size={16}/> Agent Distribution
                </button>
                <button onClick={() => setViewMode('master')} className={`flex items-center gap-2 pb-3 text-sm font-medium transition-colors ${viewMode === 'master' ? 'text-indigo-600 border-b-2 border-indigo-600' : 'text-slate-500 hover:text-slate-700'}`}>
                    <List size={16}/> Master List (Raw Data)
                </button>
            </div>

            {/* --- VIEW 1: AGENT DISTRIBUTION (CARDS) --- */}
            {viewMode === 'distributed' && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {agents.length === 0 ? (
                      <div className="col-span-2 text-center py-12 bg-white rounded-xl border border-dashed border-slate-300">
                        <Users className="mx-auto text-slate-300 mb-2" size={48} />
                        <p className="text-slate-500">No agents found.</p>
                      </div>
                  ) : (
                    agents.map(agent => {
                        const agentLeads = leads.filter(l => (l.assignedTo?._id === agent._id) || (l.assignedTo === agent._id));
                        return (
                        <div key={agent._id} className="bg-white rounded-lg shadow-sm border border-slate-200 h-80 flex flex-col hover:shadow-md transition-shadow">
                            <div className="p-4 bg-slate-50 border-b border-slate-100 flex justify-between items-start">
                            <div>
                                <h4 className="font-bold text-slate-700">{agent.name}</h4>
                                <p className="text-xs text-slate-500">{agent.email}</p>
                            </div>
                            <span className={`text-xs font-bold px-2 py-1 rounded-full ${agentLeads.length > 0 ? 'bg-indigo-100 text-indigo-700' : 'bg-slate-200 text-slate-500'}`}>
                                {agentLeads.length} Items
                            </span>
                            </div>
                            <div className="overflow-y-auto p-0 flex-1 scrollbar-thin scrollbar-thumb-slate-200">
                                {agentLeads.length === 0 ? <p className="text-xs text-slate-400 p-4 text-center italic mt-10">No tasks assigned.</p> : (
                                    <table className="w-full text-xs text-left">
                                        <thead className="bg-white text-slate-500 sticky top-0 z-10 shadow-sm">
                                            <tr><th className="px-4 py-2 font-semibold bg-slate-50">Name</th><th className="px-4 py-2 font-semibold bg-slate-50">Phone</th></tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-50">
                                            {agentLeads.map((l, i) => (
                                                <tr key={i} className="hover:bg-slate-50"><td className="px-4 py-2 font-medium text-slate-700">{l.firstName}</td><td className="px-4 py-2 text-slate-500 font-mono">{l.phone}</td></tr>
                                            ))}
                                        </tbody>
                                    </table>
                                )}
                            </div>
                        </div>
                        );
                    })
                  )}
                </div>
            )}

            {/* --- VIEW 2: MASTER LIST (TABLE) --- */}
            {viewMode === 'master' && (
                <div className="bg-white rounded-lg shadow-sm border border-slate-200 overflow-hidden">
                    <div className="overflow-x-auto max-h-[500px]">
                        <table className="w-full text-sm text-left relative">
                            <thead className="bg-slate-100 text-slate-600 uppercase text-xs sticky top-0 z-10">
                                <tr>
                                    <th className="px-4 py-3 font-semibold">First Name</th>
                                    <th className="px-4 py-3 font-semibold">Phone</th>
                                    <th className="px-4 py-3 font-semibold">Notes</th>
                                    <th className="px-4 py-3 font-semibold">Assigned To</th>
                                </tr>
                            </thead>
                            <tbody className="divide-y divide-slate-100">
                                {leads.map((lead) => (
                                    <tr key={lead._id} className="hover:bg-slate-50 transition-colors">
                                        <td className="px-4 py-3 font-medium text-slate-800">{lead.firstName}</td>
                                        <td className="px-4 py-3 text-slate-600 font-mono text-xs">{lead.phone}</td>
                                        <td className="px-4 py-3 text-slate-500 text-xs italic">{lead.notes || '-'}</td>
                                        <td className="px-4 py-3">
                                            <span className="bg-indigo-50 text-indigo-700 px-2 py-1 rounded text-xs font-semibold border border-indigo-100">
                                                {lead.assignedTo?.name || 'Unknown'}
                                            </span>
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                        {leads.length === 0 && <p className="text-center p-12 text-slate-400">No data available.</p>}
                    </div>
                </div>
            )}

          </div>
        </div>
      </main>
    </div>
  );
};

export default Dashboard;