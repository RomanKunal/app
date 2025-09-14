import React, { useState, useEffect } from 'react';
import { eventsAPI, clubsAPI } from '../api';
import { 
  Calendar, Clock, MapPin, Users, Heart, Bookmark, Share2, 
  Search, Filter, Grid, List, User, LogOut, Bell, Settings,
  Star, Award, Trophy, Sparkles, ChevronRight, Plus, X
} from 'lucide-react';

const StudentDashboard = ({ user, onLogout }) => {
  const [activeTab, setActiveTab] = useState('events');
  const [events, setEvents] = useState([]);
  const [clubs, setClubs] = useState([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [viewMode, setViewMode] = useState('grid');
  const [selectedEvent, setSelectedEvent] = useState(null);
  const [selectedClub, setSelectedClub] = useState(null);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'events') {
        const response = await eventsAPI.getAll();
        setEvents(response.data.events || []);
      } else if (activeTab === 'clubs') {
        const response = await clubsAPI.getAll();
        setClubs(response.data || []);
      }
    } catch (error) {
      console.error('Error loading data:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleEventAction = async (eventId, action) => {
    try {
      if (action === 'register') {
        await eventsAPI.register(eventId);
      } else if (action === 'save') {
        await eventsAPI.save(eventId);
      }
      // Refresh data
      loadData();
    } catch (error) {
      console.error('Error performing action:', error);
    }
  };

  const handleClubAction = async (clubId, action) => {
    try {
      if (action === 'join') {
        await clubsAPI.join(clubId);
      } else if (action === 'leave') {
        await clubsAPI.leave(clubId);
      }
      // Refresh data
      loadData();
    } catch (error) {
      console.error('Error performing action:', error);
    }
  };

  const filteredEvents = events.filter(event =>
    event.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
    event.club.toLowerCase().includes(searchTerm.toLowerCase()) ||
    event.location.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const filteredClubs = clubs.filter(club =>
    club.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    club.category.toLowerCase().includes(searchTerm.toLowerCase()) ||
    club.description.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-US', { 
      weekday: 'short', 
      year: 'numeric', 
      month: 'short', 
      day: 'numeric' 
    });
  };

  const EventCard = ({ event }) => (
    <div className="glass-card p-6 card-3d card-hover-glow fade-in">
      <div className="relative mb-4">
        {event.image && (
          <img 
            src={event.image} 
            alt={event.title}
            className="w-full h-48 object-cover rounded-lg"
          />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 to-transparent rounded-lg"></div>
        <div className="absolute bottom-4 left-4 right-4">
          <h3 className="text-xl font-bold text-white mb-2">{event.title}</h3>
          <div className="flex items-center text-white/80 text-sm">
            <Calendar size={14} className="mr-2" />
            {formatDate(event.date)}
            <Clock size={14} className="ml-4 mr-2" />
            {event.time}
          </div>
        </div>
      </div>

      <div className="mb-4">
        <div className="flex items-center text-gray-300 text-sm mb-2">
          <MapPin size={14} className="mr-2" />
          {event.location}
        </div>
        <div className="flex items-center text-gray-300 text-sm mb-3">
          <Award size={14} className="mr-2" />
          {event.club}
        </div>
        <p className="text-gray-300 text-sm line-clamp-3">{event.description}</p>
      </div>

      <div className="flex items-center justify-between">
        <div className="flex items-center text-gray-400 text-sm">
          <Users size={14} className="mr-1" />
          {event.interested?.length || 0} interested
        </div>
        <div className="flex space-x-2">
          <button
            onClick={() => handleEventAction(event.id, 'save')}
            className="glass-button p-2 hover:neon-blue"
          >
            <Bookmark size={16} />
          </button>
          <button
            onClick={() => handleEventAction(event.id, 'register')}
            className="btn-primary px-4 py-2 text-sm"
          >
            Register
          </button>
        </div>
      </div>
    </div>
  );

  const ClubCard = ({ club }) => (
    <div className="glass-card p-6 card-3d card-hover-glow fade-in">
      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center">
          {club.logo && (
            <img 
              src={club.logo} 
              alt={club.name}
              className="w-12 h-12 rounded-full mr-4"
            />
          )}
          <div>
            <h3 className="text-xl font-bold text-white">{club.name}</h3>
            <p className="text-blue-300 text-sm">{club.category}</p>
          </div>
        </div>
        <div className="flex items-center text-gray-400 text-sm">
          <Users size={14} className="mr-1" />
          {club.members?.length || 0}
        </div>
      </div>

      <p className="text-gray-300 text-sm mb-4 line-clamp-3">{club.description}</p>

      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          <span className="status-active">
            {club.is_member ? 'Member' : 'Open'}
          </span>
          <div className="flex items-center text-gray-400 text-sm">
            <Star size={14} className="mr-1" />
            4.8
          </div>
        </div>
        <button
          onClick={() => handleClubAction(club.id, club.is_member ? 'leave' : 'join')}
          className={club.is_member ? "btn-secondary px-4 py-2 text-sm" : "btn-primary px-4 py-2 text-sm"}
        >
          {club.is_member ? 'Leave' : 'Join Club'}
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen animated-bg">
      {/* Header */}
      <header className="glass-card-dark sticky top-0 z-50 border-b border-white/10">
        <div className="container mx-auto px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-4">
              <div className="glass-card p-3 rounded-full neon-purple">
                <Trophy className="text-white" size={24} />
              </div>
              <div>
                <h1 className="text-2xl font-bold text-white">Student Portal</h1>
                <p className="text-gray-400 text-sm">Welcome back, {user.name}</p>
              </div>
            </div>

            <div className="flex items-center space-x-4">
              <button className="glass-button p-3 hover:neon-blue">
                <Bell size={20} />
              </button>
              <button className="glass-button p-3 hover:neon-purple">
                <Settings size={20} />
              </button>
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

      {/* Main Content */}
      <div className="container mx-auto px-6 py-8">
        {/* Navigation Tabs */}
        <div className="glass-card p-2 mb-8 flex space-x-2">
          <button
            onClick={() => setActiveTab('events')}
            className={`flex-1 py-3 px-6 rounded-lg font-medium transition-all ${
              activeTab === 'events' 
                ? 'btn-primary' 
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Calendar size={18} className="mr-2 inline" />
            Events
          </button>
          <button
            onClick={() => setActiveTab('clubs')}
            className={`flex-1 py-3 px-6 rounded-lg font-medium transition-all ${
              activeTab === 'clubs' 
                ? 'btn-primary' 
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <Users size={18} className="mr-2 inline" />
            Clubs
          </button>
          <button
            onClick={() => setActiveTab('profile')}
            className={`flex-1 py-3 px-6 rounded-lg font-medium transition-all ${
              activeTab === 'profile' 
                ? 'btn-primary' 
                : 'text-gray-400 hover:text-white hover:bg-white/5'
            }`}
          >
            <User size={18} className="mr-2 inline" />
            Profile
          </button>
        </div>

        {/* Search and Filters */}
        {(activeTab === 'events' || activeTab === 'clubs') && (
          <div className="glass-card p-6 mb-8">
            <div className="flex flex-col md:flex-row md:items-center md:justify-between space-y-4 md:space-y-0">
              <div className="flex items-center space-x-4">
                <div className="relative flex-1 md:w-80">
                  <Search className="absolute left-3 top-3.5 text-gray-400" size={18} />
                  <input
                    type="text"
                    placeholder={`Search ${activeTab}...`}
                    className="glass-input w-full pl-10 pr-4 py-3"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                  />
                </div>
                <button className="glass-button p-3 hover:neon-blue">
                  <Filter size={18} />
                </button>
              </div>

              <div className="flex items-center space-x-2">
                <button
                  onClick={() => setViewMode('grid')}
                  className={`glass-button p-3 ${viewMode === 'grid' ? 'neon-purple' : ''}`}
                >
                  <Grid size={18} />
                </button>
                <button
                  onClick={() => setViewMode('list')}
                  className={`glass-button p-3 ${viewMode === 'list' ? 'neon-purple' : ''}`}
                >
                  <List size={18} />
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Content */}
        {loading ? (
          <div className="flex justify-center items-center py-12">
            <div className="glass-card p-8">
              <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-400 mx-auto mb-4"></div>
              <p className="text-white text-center">Loading {activeTab}...</p>
            </div>
          </div>
        ) : activeTab === 'events' ? (
          <div className={`glass-grid ${viewMode === 'grid' ? 'glass-grid-2' : 'space-y-4'}`}>
            {filteredEvents.length > 0 ? (
              filteredEvents.map((event) => (
                <EventCard key={event.id} event={event} />
              ))
            ) : (
              <div className="glass-card p-12 text-center col-span-full">
                <Calendar size={48} className="mx-auto mb-4 text-gray-400" />
                <h3 className="text-xl font-semibold text-white mb-2">No Events Found</h3>
                <p className="text-gray-400">
                  {searchTerm ? 'Try adjusting your search terms' : 'No events are currently available'}
                </p>
              </div>
            )}
          </div>
        ) : activeTab === 'clubs' ? (
          <div className={`glass-grid ${viewMode === 'grid' ? 'glass-grid-2' : 'space-y-4'}`}>
            {filteredClubs.length > 0 ? (
              filteredClubs.map((club) => (
                <ClubCard key={club.id} club={club} />
              ))
            ) : (
              <div className="glass-card p-12 text-center col-span-full">
                <Users size={48} className="mx-auto mb-4 text-gray-400" />
                <h3 className="text-xl font-semibold text-white mb-2">No Clubs Found</h3>
                <p className="text-gray-400">
                  {searchTerm ? 'Try adjusting your search terms' : 'No clubs are currently available'}
                </p>
              </div>
            )}
          </div>
        ) : (
          // Profile Tab
          <div className="glass-grid glass-grid-2">
            <div className="glass-card p-6">
              <h3 className="text-xl font-bold text-white mb-6">Profile Information</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-gray-400 text-sm mb-1">Full Name</label>
                  <p className="text-white font-medium">{user.name}</p>
                </div>
                <div>
                  <label className="block text-gray-400 text-sm mb-1">Email</label>
                  <p className="text-white font-medium">{user.email}</p>
                </div>
                <div>
                  <label className="block text-gray-400 text-sm mb-1">Student ID</label>
                  <p className="text-white font-medium">{user.student_id || 'Not provided'}</p>
                </div>
                <div>
                  <label className="block text-gray-400 text-sm mb-1">Department</label>
                  <p className="text-white font-medium">{user.department || 'Not provided'}</p>
                </div>
                <div>
                  <label className="block text-gray-400 text-sm mb-1">Role</label>
                  <span className="status-active">{user.role}</span>
                </div>
              </div>
            </div>

            <div className="glass-card p-6">
              <h3 className="text-xl font-bold text-white mb-6">Activity Stats</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Events Registered</span>
                  <span className="text-white font-bold">{user.events_registered?.length || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Clubs Joined</span>
                  <span className="text-white font-bold">{user.clubs?.length || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Saved Events</span>
                  <span className="text-white font-bold">{user.saved_events?.length || 0}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-gray-400">Member Since</span>
                  <span className="text-white font-bold">
                    {new Date(user.created_at).toLocaleDateString()}
                  </span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default StudentDashboard;