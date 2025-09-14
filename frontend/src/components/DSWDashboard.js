import React, { useState, useEffect } from 'react';
import { eventsAPI, clubsAPI, adminAPI } from '../api';
import { 
  Crown, Shield, Plus, Edit, Trash2, User, Users, Calendar, 
  Settings, LogOut, Search, Filter, BarChart3, TrendingUp,
  Award, Star, Activity, CheckCircle, XCircle, Ban, UserCheck, UserX
} from 'lucide-react';

const DSWDashboard = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('overview');
  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [stats, setStats] = useState({
    totalEvents: 0,
    totalClubs: 0,
    totalStudents: 0,
    activeEvents: 0,
    blockedStudents: 0
  });

  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    location: '',
    club: '',
    image: '',
    name: '',
    category: '',
    color: 'from-purple-500 to-pink-500',
    logo: ''
  });

  useEffect(() => {
    loadAllData();
  }, []);

  useEffect(() => {
    if (activeTab !== 'overview') {
      loadTabData();
    }
  }, [activeTab]);

  const loadAllData = async () => {
    setLoading(true);
    try {
      const [eventsRes, clubsRes, studentsRes] = await Promise.all([
        eventsAPI.getAll(),
        clubsAPI.getAll(),
        adminAPI.getStudents()
      ]);

      const eventsData = eventsRes.data.events || [];
      const clubsData = clubsRes.data || [];
      const studentsData = studentsRes.data.students || [];

      setEvents(eventsData);
      setClubs(clubsData);
      setStudents(studentsData);

      // Calculate stats
      setStats({
        totalEvents: eventsData.length,
        totalClubs: clubsData.length,
        totalStudents: studentsData.length,
        activeEvents: eventsData.filter(e => e.status === 'open').length,
        blockedStudents: studentsData.filter(s => s.is_blocked).length
      });
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const loadTabData = async () => {
    // Data is already loaded, no need to reload
  };

  const resetForm = () => {
    setFormData({
      title: '',
      description: '',
      date: '',
      time: '',
      location: '',
      club: '',
      image: '',
      name: '',
      category: '',
      color: 'from-purple-500 to-pink-500',
      logo: ''
    });
    setEditingItem(null);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      if (activeTab === 'events') {
        const eventData = {
          title: formData.title,
          description: formData.description,
          date: formData.date,
          time: formData.time,
          location: formData.location,
          club: formData.club,
          image: formData.image
        };

        if (editingItem) {
          await eventsAPI.update(editingItem.id, eventData);
        } else {
          await eventsAPI.create(eventData);
        }
      } else if (activeTab === 'clubs') {
        const clubData = {
          name: formData.name,
          description: formData.description,
          category: formData.category,
          color: formData.color,
          logo: formData.logo
        };

        if (editingItem) {
          await clubsAPI.update(editingItem.id, clubData);
        } else {
          await clubsAPI.create(clubData);
        }
      }

      setShowForm(false);
      resetForm();
      loadAllData();
    } catch (error) {
      console.error('Error saving:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEdit = (item) => {
    setEditingItem(item);
    if (activeTab === 'events') {
      setFormData({
        title: item.title,
        description: item.description,
        date: item.date,
        time: item.time,
        location: item.location,
        club: item.club,
        image: item.image
      });
    } else if (activeTab === 'clubs') {
      setFormData({
        name: item.name,
        description: item.description,
        category: item.category,
        color: item.color,
        logo: item.logo
      });
    }
    setShowForm(true);
  };

  const handleDelete = async (id) => {
    if (window.confirm('Are you sure you want to delete this item?')) {
      try {
        if (activeTab === 'events') {
          await eventsAPI.delete(id);
        } else if (activeTab === 'clubs') {
          await clubsAPI.delete(id);
        }
        loadAllData();
      } catch (error) {
        console.error('Error deleting:', error);
      }
    }
  };

  const handleStudentAction = async (studentId, action) => {
    try {
      if (action === 'block') {
        await adminAPI.blockStudent(studentId);
      } else if (action === 'unblock') {
        await adminAPI.unblockStudent(studentId);
      } else if (action === 'delete') {
        if (window.confirm('Are you sure you want to delete this student?')) {
          await adminAPI.deleteStudent(studentId);
        }
      }
      loadAllData();
    } catch (error) {
      console.error('Error performing student action:', error);
    }
  };

  const StatCard = ({ title, value, icon: Icon, color, subtitle }) => (
    <div className="glass-card p-6 card-3d">
      <div className="flex items-center justify-between mb-4">
        <div className={`glass-card p-3 rounded-full ${color}`}>
          <Icon className="text-white" size={24} />
        </div>
        <div className="text-right">
          <p className="text-3xl font-bold text-white">{value}</p>
          <p className="text-gray-400 text-sm">{title}</p>
        </div>
      </div>
      {subtitle && (
        <div className="flex items-center text-green-400 text-sm">
          <TrendingUp size={14} className="mr-1" />
          {subtitle}
        </div>
      )}
    </div>
  );

  const OverviewTab = () => (
    <div className="space-y-8">
      {/* Stats Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard 
          title="Total Events" 
          value={stats.totalEvents} 
          icon={Calendar} 
          color="neon-purple"
          subtitle="+12% from last month"
        />
        <StatCard 
          title="Active Clubs" 
          value={stats.totalClubs} 
          icon={Users} 
          color="neon-blue"
          subtitle="+8% from last month"
        />
        <StatCard 
          title="Students Enrolled" 
          value={stats.totalStudents} 
          icon={User} 
          color="neon-pink"
          subtitle="+15% from last month"
        />
        <StatCard 
          title="System Health" 
          value="98.5%" 
          icon={Activity} 
          color="neon-blue"
          subtitle="All systems operational"
        />
      </div>

      {/* Recent Activity */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white">Recent Events</h3>
            <button 
              onClick={() => setActiveTab('events')}
              className="text-blue-400 hover:text-blue-300 text-sm"
            >
              View all
            </button>
          </div>
          <div className="space-y-4">
            {events.slice(0, 5).map((event) => (
              <div key={event.id} className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-pink-500 rounded-lg flex items-center justify-center">
                  <Calendar className="text-white" size={16} />
                </div>
                <div className="flex-1">
                  <p className="text-white font-medium">{event.title}</p>
                  <p className="text-gray-400 text-sm">{event.club}</p>
                </div>
                <span className="status-active text-xs">
                  {new Date(event.date).toLocaleDateString()}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="glass-card p-6">
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-xl font-bold text-white">Top Performing Clubs</h3>
            <button 
              onClick={() => setActiveTab('clubs')}
              className="text-blue-400 hover:text-blue-300 text-sm"
            >
              View all
            </button>
          </div>
          <div className="space-y-4">
            {clubs.slice(0, 5).map((club) => (
              <div key={club.id} className="flex items-center space-x-4">
                <div className="w-12 h-12 bg-gradient-to-br from-blue-400 to-purple-500 rounded-lg flex items-center justify-center">
                  <Users className="text-white" size={16} />
                </div>
                <div className="flex-1">
                  <p className="text-white font-medium">{club.name}</p>
                  <p className="text-gray-400 text-sm">{club.category}</p>
                </div>
                <div className="text-right">
                  <p className="text-white font-bold">{club.members?.length || 0}</p>
                  <p className="text-gray-400 text-xs">members</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* System Status */}
      <div className="glass-card p-6">
        <h3 className="text-xl font-bold text-white mb-6">System Overview</h3>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="text-center">
            <div className="w-16 h-16 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <CheckCircle className="text-green-400" size={32} />
            </div>
            <h4 className="text-white font-semibold mb-2">Active Events</h4>
            <p className="text-gray-400 text-sm">{stats.activeEvents} events currently open for registration</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-blue-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Award className="text-blue-400" size={32} />
            </div>
            <h4 className="text-white font-semibold mb-2">Club Participation</h4>
            <p className="text-gray-400 text-sm">Average 85% student engagement across clubs</p>
          </div>
          <div className="text-center">
            <div className="w-16 h-16 bg-purple-500/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <Star className="text-purple-400" size={32} />
            </div>
            <h4 className="text-white font-semibold mb-2">System Rating</h4>
            <p className="text-gray-400 text-sm">4.8/5 average satisfaction from students</p>
          </div>
        </div>
      </div>
    </div>
  );

  const filteredItems = () => {
    const items = activeTab === 'events' ? events : activeTab === 'clubs' ? clubs : students;
    return items.filter(item => {
      const searchableText = activeTab === 'events' 
        ? `${item.title} ${item.club} ${item.location}`.toLowerCase()
        : activeTab === 'clubs'
        ? `${item.name} ${item.category} ${item.description}`.toLowerCase()
        : `${item.name} ${item.email} ${item.student_id}`.toLowerCase();
      
      return searchableText.includes(searchTerm.toLowerCase());
    });
  };

  return (
    <div className="min-h-screen animated-bg">
      {/* Header */}
      <header className="glass-card-dark sticky top-0 z-40 border-b border-white/10">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="glass-card p-3 rounded-full" style={{background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)'}}>
                <Crown className="text-white" size={24} />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-gradient-rainbow">DSW Control Center</h1>
                <p className="text-gray-400 text-sm">Dean of Student Welfare • Supreme Access</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                <div className="glass-card p-2 rounded-full">
                  <Crown className="text-white" size={20} />
                </div>
                <span className="text-white font-medium">{user.name}</span>
                <button
                  onClick={onLogout}
                  className="btn-danger px-4 py-2"
                >
                  <LogOut size={16} className="mr-2" />
                  Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div className="container mx-auto px-6 py-8">
        {/* Navigation Tabs */}
        <div className="glass-card p-2 mb-8 flex space-x-2">
          {['overview', 'events', 'clubs', 'students', 'analytics'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 px-6 rounded-lg font-medium transition-all capitalize ${
                activeTab === tab 
                  ? 'btn-primary' 
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {tab === 'overview' && <BarChart3 size={18} className="mr-2 inline" />}
              {tab === 'events' && <Calendar size={18} className="mr-2 inline" />}
              {tab === 'clubs' && <Users size={18} className="mr-2 inline" />}
              {tab === 'students' && <User size={18} className="mr-2 inline" />}
              {tab === 'analytics' && <TrendingUp size={18} className="mr-2 inline" />}
              {tab}
            </button>
          ))}
        </div>

        {/* Content based on active tab */}
        {activeTab === 'overview' ? (
          <OverviewTab />
        ) : activeTab === 'analytics' ? (
          <div className="glass-card p-8 text-center">
            <BarChart3 size={64} className="mx-auto mb-4 text-gray-400" />
            <h3 className="text-2xl font-bold text-white mb-2">Advanced Analytics</h3>
            <p className="text-gray-400">Detailed analytics and reporting features coming soon...</p>
          </div>
        ) : (
          <>
            {/* Controls */}
            <div className="glass-card p-6 mb-8">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
                <div className="flex items-center space-x-4">
                  <div className="relative">
                    <Search className="absolute left-3 top-3.5 text-gray-400" size={18} />
                    <input
                      type="text"
                      placeholder={`Search ${activeTab}...`}
                      className="glass-input pl-10 pr-4 py-3 w-80"
                      value={searchTerm}
                      onChange={(e) => setSearchTerm(e.target.value)}
                    />
                  </div>
                  <button className="glass-button p-3 hover:neon-purple">
                    <Filter size={18} />
                  </button>
                </div>

                {activeTab !== 'students' && (
                  <button
                    onClick={() => {
                      resetForm();
                      setShowForm(true);
                    }}
                    className="btn-primary px-6 py-3"
                  >
                    <Plus size={18} className="mr-2" />
                    Add {activeTab.slice(0, -1)}
                  </button>
                )}
              </div>
            </div>

            {/* Content List */}
            {loading ? (
              <div className="flex justify-center items-center py-12">
                <div className="glass-card p-8">
                  <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-purple-400 mx-auto mb-4"></div>
                  <p className="text-white text-center">Loading {activeTab}...</p>
                </div>
              </div>
            ) : activeTab === 'students' ? (
              <div className="glass-card overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-white/5">
                      <tr>
                        <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Student</th>
                        <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Email</th>
                        <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Student ID</th>
                        <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Department</th>
                        <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Status</th>
                        <th className="px-6 py-4 text-left text-sm font-medium text-gray-300">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-white/10">
                      {filteredItems().map((student) => (
                        <tr key={student.id} className="hover:bg-white/5">
                          <td className="px-6 py-4">
                            <div className="flex items-center">
                              <div className="h-10 w-10 rounded-full bg-gradient-to-br from-purple-400 to-pink-500 flex items-center justify-center mr-3">
                                <User size={16} className="text-white" />
                              </div>
                              <span className="text-white font-medium">{student.name}</span>
                            </div>
                          </td>
                          <td className="px-6 py-4 text-gray-300">{student.email}</td>
                          <td className="px-6 py-4 text-gray-300">{student.student_id || 'N/A'}</td>
                          <td className="px-6 py-4">
                            <span className="status-active">{student.department || 'N/A'}</span>
                          </td>
                          <td className="px-6 py-4">
                            {student.is_blocked ? (
                              <span className="status-blocked">
                                <Ban size={12} />
                                Blocked
                              </span>
                            ) : (
                              <span className="status-active">
                                <CheckCircle size={12} />
                                Active
                              </span>
                            )}
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center space-x-2">
                              {student.is_blocked ? (
                                <button
                                  onClick={() => handleStudentAction(student.id, 'unblock')}
                                  className="btn-success px-3 py-1 text-sm"
                                >
                                  <UserCheck size={14} className="mr-1" />
                                  Unblock
                                </button>
                              ) : (
                                <button
                                  onClick={() => handleStudentAction(student.id, 'block')}
                                  className="btn-danger px-3 py-1 text-sm"
                                >
                                  <UserX size={14} className="mr-1" />
                                  Block
                                </button>
                              )}
                              <button
                                onClick={() => handleStudentAction(student.id, 'delete')}
                                className="glass-button p-2 hover:neon-pink"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredItems().map((item) => (
                  <div key={item.id} className="glass-card p-6 fade-in">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center space-x-4">
                        {item.image || item.logo ? (
                          <img 
                            src={item.image || item.logo} 
                            alt={item.title || item.name}
                            className="w-16 h-16 rounded-lg object-cover"
                          />
                        ) : (
                          <div className="w-16 h-16 bg-gradient-to-br from-purple-400 to-pink-500 rounded-lg flex items-center justify-center">
                            {activeTab === 'events' ? <Calendar className="text-white" size={24} /> : <Users className="text-white" size={24} />}
                          </div>
                        )}
                        <div>
                          <h3 className="text-xl font-bold text-white">{item.title || item.name}</h3>
                          <p className="text-gray-400 text-sm">
                            {activeTab === 'events' 
                              ? `${item.club} • ${new Date(item.date).toLocaleDateString()}`
                              : `${item.category} • ${item.members?.length || 0} members`
                            }
                          </p>
                          <p className="text-gray-300 text-sm mt-1 line-clamp-2">{item.description}</p>
                        </div>
                      </div>
                      <div className="flex items-center space-x-2">
                        <button
                          onClick={() => handleEdit(item)}
                          className="glass-button p-3 hover:neon-purple"
                        >
                          <Edit size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(item.id)}
                          className="glass-button p-3 hover:neon-pink"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}
      </div>

      {/* Form Modal - Similar to AdminDashboard but with purple theme */}
      {showForm && (
        <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
          <div className="glass-card p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-2xl font-bold text-gradient-rainbow">
                {editingItem ? 'Edit' : 'Create New'} {activeTab.slice(0, -1)}
              </h3>
              <button
                onClick={() => {
                  setShowForm(false);
                  resetForm();
                }}
                className="glass-button p-2 hover:neon-pink"
              >
                <XCircle size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Same form content as AdminDashboard */}
              {activeTab === 'events' ? (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-white text-sm font-medium mb-2">Event Title</label>
                      <input
                        type="text"
                        className="glass-input w-full px-4 py-3"
                        value={formData.title}
                        onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-white text-sm font-medium mb-2">Club/Organization</label>
                      <input
                        type="text"
                        className="glass-input w-full px-4 py-3"
                        value={formData.club}
                        onChange={(e) => setFormData({ ...formData, club: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Description</label>
                    <textarea
                      rows="3"
                      className="glass-input w-full px-4 py-3"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-white text-sm font-medium mb-2">Date</label>
                      <input
                        type="date"
                        className="glass-input w-full px-4 py-3"
                        value={formData.date}
                        onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-white text-sm font-medium mb-2">Time</label>
                      <input
                        type="time"
                        className="glass-input w-full px-4 py-3"
                        value={formData.time}
                        onChange={(e) => setFormData({ ...formData, time: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-white text-sm font-medium mb-2">Location</label>
                      <input
                        type="text"
                        className="glass-input w-full px-4 py-3"
                        value={formData.location}
                        onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Image URL</label>
                    <input
                      type="url"
                      className="glass-input w-full px-4 py-3"
                      value={formData.image}
                      onChange={(e) => setFormData({ ...formData, image: e.target.value })}
                      placeholder="https://example.com/image.jpg"
                    />
                  </div>
                </>
              ) : (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-white text-sm font-medium mb-2">Club Name</label>
                      <input
                        type="text"
                        className="glass-input w-full px-4 py-3"
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        required
                      />
                    </div>
                    <div>
                      <label className="block text-white text-sm font-medium mb-2">Category</label>
                      <input
                        type="text"
                        className="glass-input w-full px-4 py-3"
                        value={formData.category}
                        onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-white text-sm font-medium mb-2">Description</label>
                    <textarea
                      rows="3"
                      className="glass-input w-full px-4 py-3"
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      required
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-white text-sm font-medium mb-2">Theme Color</label>
                      <select
                        className="glass-input w-full px-4 py-3"
                        value={formData.color}
                        onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                      >
                        <option value="from-purple-500 to-pink-500">Purple to Pink</option>
                        <option value="from-blue-500 to-cyan-500">Blue to Cyan</option>
                        <option value="from-green-500 to-blue-500">Green to Blue</option>
                        <option value="from-red-500 to-orange-500">Red to Orange</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-white text-sm font-medium mb-2">Logo URL</label>
                      <input
                        type="url"
                        className="glass-input w-full px-4 py-3"
                        value={formData.logo}
                        onChange={(e) => setFormData({ ...formData, logo: e.target.value })}
                        placeholder="https://example.com/logo.jpg"
                      />
                    </div>
                  </div>
                </>
              )}

              <div className="flex justify-end space-x-4 pt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    resetForm();
                  }}
                  className="btn-secondary px-6 py-3"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="btn-primary px-6 py-3"
                  disabled={loading}
                >
                  {loading ? 'Saving...' : editingItem ? 'Update' : 'Create'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default DSWDashboard;