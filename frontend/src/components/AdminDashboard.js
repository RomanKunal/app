import React, { useState, useEffect } from 'react';
import { eventsAPI, clubsAPI, adminAPI } from '../api';
import { 
  Shield, Plus, Edit, Trash2, Eye, User, Users, Calendar, 
  Settings, LogOut, Search, Filter, MoreHorizontal, 
  CheckCircle, XCircle, Ban, UserCheck, UserX, AlertCircle
} from 'lucide-react';

const AdminDashboard = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('events');
  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [students, setStudents] = useState([]);
  const [loading, setLoading] = useState(false);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    date: '',
    time: '',
    location: '',
    club: '',
    image: '',
    // Club specific
    name: '',
    category: '',
    color: 'from-blue-500 to-cyan-500',
    logo: ''
  });

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      switch (activeTab) {
        case 'events':
          const eventsResponse = await eventsAPI.getAll();
          setEvents(eventsResponse.data.events || []);
          break;
        case 'clubs':
          const clubsResponse = await clubsAPI.getAll();
          setClubs(clubsResponse.data || []);
          break;
        case 'students':
          const studentsResponse = await adminAPI.getStudents();
          setStudents(studentsResponse.data.students || []);
          break;
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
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
      color: 'from-blue-500 to-cyan-500',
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
      loadData();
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
        loadData();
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
        if (window.confirm('Are you sure you want to delete this student? This action cannot be undone.')) {
          await adminAPI.deleteStudent(studentId);
        }
      }
      loadData();
    } catch (error) {
      console.error('Error performing student action:', error);
    }
  };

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

  const StatCard = ({ title, value, icon: Icon, color }) => (
    <div className="glass-card p-6 card-3d">
      <div className="flex items-center justify-between">
        <div>
          <p className="text-gray-400 text-sm">{title}</p>
          <p className="text-2xl font-bold text-white mt-1">{value}</p>
        </div>
        <div className={`glass-card p-3 rounded-full ${color}`}>
          <Icon className="text-white" size={24} />
        </div>
      </div>
    </div>
  );

  const FormModal = () => (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="glass-card p-8 w-full max-w-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-2xl font-bold text-white">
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
                    <option value="from-blue-500 to-cyan-500">Blue to Cyan</option>
                    <option value="from-purple-500 to-pink-500">Purple to Pink</option>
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
  );

  return (
    <div className="min-h-screen animated-bg">
      {/* Header */}
      <header className="glass-card-dark sticky top-0 z-40 border-b border-white/10">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="glass-card p-3 rounded-full neon-blue">
                <Shield className="text-white" size={24} />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Admin Dashboard</h1>
                <p className="text-gray-400 text-sm">Manage college club system</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <div className="flex items-center space-x-3">
                <div className="glass-card p-2 rounded-full">
                  <User className="text-white" size={20} />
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
        {/* Stats Overview */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
          <StatCard 
            title="Total Events" 
            value={events.length} 
            icon={Calendar} 
            color="neon-blue" 
          />
          <StatCard 
            title="Active Clubs" 
            value={clubs.length} 
            icon={Users} 
            color="neon-purple" 
          />
          <StatCard 
            title="Registered Students" 
            value={students.length} 
            icon={User} 
            color="neon-pink" 
          />
        </div>

        {/* Navigation Tabs */}
        <div className="glass-card p-2 mb-8 flex space-x-2">
          {['events', 'clubs', 'students'].map((tab) => (
            <button
              key={tab}
              onClick={() => setActiveTab(tab)}
              className={`flex-1 py-3 px-6 rounded-lg font-medium transition-all capitalize ${
                activeTab === tab 
                  ? 'btn-primary' 
                  : 'text-gray-400 hover:text-white hover:bg-white/5'
              }`}
            >
              {tab === 'events' && <Calendar size={18} className="mr-2 inline" />}
              {tab === 'clubs' && <Users size={18} className="mr-2 inline" />}
              {tab === 'students' && <User size={18} className="mr-2 inline" />}
              {tab}
            </button>
          ))}
        </div>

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
              <button className="glass-button p-3 hover:neon-blue">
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

        {/* Content */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="glass-card p-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto mb-4"></div>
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
                          <div className="h-10 w-10 rounded-full bg-gradient-to-br from-blue-400 to-purple-500 flex items-center justify-center mr-3">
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
            {filteredItems().length > 0 ? (
              filteredItems().map((item) => (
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
                        <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-purple-500 rounded-lg flex items-center justify-center">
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
                        className="glass-button p-3 hover:neon-blue"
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
              ))
            ) : (
              <div className="glass-card p-12 text-center">
                <AlertCircle size={48} className="mx-auto mb-4 text-gray-400" />
                <h3 className="text-xl font-semibold text-white mb-2">No {activeTab} Found</h3>
                <p className="text-gray-400">
                  {searchTerm ? 'Try adjusting your search terms' : `No ${activeTab} are currently available`}
                </p>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Form Modal */}
      {showForm && <FormModal />}
    </div>
  );
};

export default AdminDashboard;