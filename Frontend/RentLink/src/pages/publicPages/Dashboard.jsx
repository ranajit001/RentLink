import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useOutlet } from 'react-router-dom';
import { 
  Home, 
  Search, 
  Building, 
  Users, 
  MessageSquare, 
  Heart, 
  FileText, 
  Settings, 
  User, 
  PlusCircle,
  Eye,
  Calendar,
  TrendingUp,
  Bell,
  House,
  CircleX,
  CircleCheck,
  CircleAlert,
  Camera,
  Loader2,
  HelpCircle,
  LogOut,
  ChevronDown,
  ChevronRight,
  Menu,
  X
} from 'lucide-react';

import { useAuth } from '../../context/AuthContext';
import './Dashboard.css';
import { Modal } from '../Tenant/MaintenanceRequest';
import { landlordOptions, tenantOptions } from '../../utils/SidebarOptions';    
import baseApi from '../../utils/baseApi';

const MAX_PHOTO_SIZE = 5 * 1024 * 1024; // same limit as the backend

const ProfileModal = ({ onClose, onSaved }) => {
  const { auth, loginOrRegister } = useAuth();
  const user = auth.user;
  const [name, setName] = useState(user.name || '');
  const [contactInfo, setContactInfo] = useState(user.contactInfo || '');
  const [photo, setPhoto] = useState(null); // { file, url } once a new one is chosen
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);

  // Free the preview when it is replaced or the popup closes
  useEffect(() => () => photo && URL.revokeObjectURL(photo.url), [photo]);

  const choosePhoto = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!file.type.startsWith('image/') || file.size > MAX_PHOTO_SIZE) {
      setError('Choose an image up to 5 MB.');
      return;
    }
    setError('');
    setPhoto({ file, url: URL.createObjectURL(file) });
  };

  const saveProfile = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('name', name);
    formData.append('contactInfo', contactInfo);
    if (photo) formData.append('profilePic', photo.file);

    setSaving(true);
    setError('');
    try {
      const res = await fetch(`${baseApi}/api/auth/profile`, {
        method: 'PATCH',
        headers: { Authorization: `Bearer ${auth.accessToken}` },
        body: formData,
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.message || 'Could not update your profile.');
        return;
      }
      loginOrRegister({ user: data.user, accessToken: auth.accessToken });
      onSaved();
    } catch (err) {
      console.error('Profile update failed:', err);
      setError('Something went wrong. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  const picture = photo?.url || user.profilePic;
  const inputClass =
    'block w-full mt-1 px-3 py-2.5 border border-gray-300 rounded-lg font-normal text-gray-900 focus:outline-2 focus:outline-indigo-600';

  return (
    <Modal title="Edit profile" onClose={onClose}>
      <form onSubmit={saveProfile} className="flex flex-col gap-5">
        <label className="flex flex-col items-center gap-2 mx-auto rounded-lg text-sm font-medium text-indigo-700 cursor-pointer focus-within:outline-2 focus-within:outline-offset-4 focus-within:outline-indigo-600">
          <span className="relative">
            {picture ? (
              <img src={picture} alt="Your profile" className="w-24 h-24 rounded-full object-cover bg-gray-100" />
            ) : (
              <span className="flex items-center justify-center w-24 h-24 rounded-full text-3xl font-semibold text-white bg-gradient-to-br from-[#667eea] to-[#764ba2]">
                {name.trim().charAt(0).toUpperCase() || '?'}
              </span>
            )}
            <span className="absolute bottom-0 right-0 p-2 rounded-full bg-indigo-600 text-white border-2 border-white">
              <Camera size={14} />
            </span>
          </span>
          {picture ? 'Change photo' : 'Add photo'}
          <input type="file" accept="image/*" onChange={choosePhoto} className="sr-only" />
        </label>

        <label className="text-sm font-medium text-gray-700">
          Name
          <input
            type="text"
            required
            maxLength={100}
            autoComplete="name"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className={inputClass}
          />
        </label>

        <label className="text-sm font-medium text-gray-700">
          Mobile number
          <input
            type="tel"
            required
            autoComplete="tel"
            value={contactInfo}
            onChange={(e) => setContactInfo(e.target.value)}
            className={inputClass}
          />
        </label>

        {error && <p role="alert" className="text-sm text-red-700">{error}</p>}

        <div className="flex justify-end gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-gray-300 text-sm font-medium text-gray-700 hover:bg-gray-50 cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-indigo-600 text-white text-sm font-medium hover:bg-indigo-700 disabled:opacity-60 cursor-pointer disabled:cursor-not-allowed"
          >
            {saving && <Loader2 size={16} className="animate-spin" />}
            {saving ? 'Saving...' : 'Save changes'}
          </button>
        </div>
      </form>
    </Modal>
  );
};

export const Dashboard = () => {
  const navigate = useNavigate();
  // Pages open the popup with showMessage({ type, title, text }), where type is 'success' or 'error'
  const [message, setMessage] = useState(null);
  const [editingProfile, setEditingProfile] = useState(false);
  const outlet = useOutlet({ showMessage: setMessage }); // null until a sidebar option is opened
  const { auth, logout } = useAuth();
  const user = auth.user;
  const [expandedMenus, setExpandedMenus] = useState({});
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [isMobile, setIsMobile] = useState(window.innerWidth <= 768);

  useEffect(() => {
    const handleResize = () => {
      setIsMobile(window.innerWidth <= 768);
      if (window.innerWidth > 768) {
        setSidebarOpen(false);
      }
    };

    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const toggleSidebar = () => {
    setSidebarOpen(!sidebarOpen);
  };

  const toggleMenu = (menuKey) => {
    setExpandedMenus(prev => ({
      ...prev,
      [menuKey]: !prev[menuKey]
    }));
  };

  const handleLogout = () => {
    logout();
  };

  const handleMenuItemClick = (path) => {
    if (path) {
      navigate(path);
    }
    // Close sidebar on mobile after navigation
    if (isMobile) {
      setSidebarOpen(false);
    }
  };

  const renderMenuItem = (item) => (
    <div key={item.key} className="menu-item-wrapper">
      <div 
        className={`menu-item ${item.submenu ? 'has-submenu' : ''}`}
        onClick={() => {
          if (item.submenu) {
            toggleMenu(item.key);
          } else if (item.path) {
            handleMenuItemClick(item.path);
          }
        }}
      >
        <div className="menu-item-content">
          <span className="menu-icon">{item.icon}</span>
          <span className="menu-label">{item.label}</span>
          {item.badge && <span className="menu-badge">{item.badge}</span>}
        </div>
        {item.submenu && (
          <span className="menu-chevron">
            {expandedMenus[item.key] ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
          </span>
        )}
      </div>
      
      {item.submenu && expandedMenus[item.key] && (
        <div className="submenu">
          {item.submenu.map((subItem, index) => (
            <div 
              key={index} 
              className="submenu-item" 
              onClick={() => handleMenuItemClick(subItem.path)}
            >
              <span className="submenu-label">{subItem.label}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const roleBasedMenuItems = () => {
    return user?.role === 'landlord' ? landlordOptions :
      user?.role === 'tenant' ? tenantOptions : [
        {
          key: 'properties',
          icon: <House size={20} />,
          label: 'Manage Properties',
          path: 'properties',
          submenu: [
            { label: 'Search Properties', path: 'properties/search-properties' }
          ]
        },
      ]
  }

  // Default content, shown until an option is chosen from the sidebar
  const renderDefaultContent = () => {
    const sections = user?.role === 'landlord' ? landlordOptions : tenantOptions;

    return (
      <div className="max-w-5xl mx-auto p-4 md:p-8">
        <div className="rounded-xl p-6 mb-8 text-white bg-gradient-to-br from-[#667eea] to-[#764ba2]">
          <h1 className="text-2xl md:text-3xl font-bold mb-1 break-words">
            Welcome{user?.name ? `, ${user.name}` : ''}
          </h1>
          <p>
            {user?.role === 'landlord'
              ? 'Manage your properties, rents and maintenance requests.'
              : 'Find a home, and keep track of your rentals, payments and requests.'}
          </p>
        </div>

        {sections.map((section) => (
          <div key={section.key} className="mb-7">
            <h2 className="text-lg font-semibold text-gray-800 mb-3">{section.label}</h2>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {section.submenu.map((item) => (
                <button
                  key={item.path}
                  type="button"
                  onClick={() => handleMenuItemClick(item.path)}
                  className="flex items-center gap-3 p-4 text-left bg-white border border-gray-200 rounded-lg cursor-pointer transition hover:border-indigo-400 hover:shadow-md"
                >
                  <span className="p-2 rounded-lg bg-indigo-50 text-indigo-600">{section.icon}</span>
                  <span className="flex-1 font-medium text-gray-800">{item.label}</span>
                  <ChevronRight size={18} className="text-gray-400" />
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>
    );
  };

  return (
    <div className='dashboard-container'>
      {/* Mobile Header with Hamburger */}
      {isMobile && (
        <div className="mobile-header">
          <button className="hamburger-btn" onClick={toggleSidebar}>
            <Menu size={24} />
          </button>
          <h2 className="mobile-title">Dashboard</h2>
        </div>
      )}

      {/* Overlay for mobile */}
      {isMobile && sidebarOpen && (
        <div className="sidebar-overlay" onClick={toggleSidebar}></div>
      )}

      {/* Sidebar */}
      <div className={`sidebar ${sidebarOpen ? 'sidebar-open' : ''}`}>
        {/* Mobile close button */}
        {isMobile && (
          <div className="mobile-sidebar-header">
            <h3>Menu</h3>
            <button className="close-btn" onClick={toggleSidebar}>
              <X size={24} />
            </button>
          </div>
        )}

        {/* User Profile Section */}
        <div className="user-profile">
          <div className="user-avatar">
            {user?.profilePic
              ? <img src={user.profilePic} alt="" className="w-full h-full rounded-full object-cover" />
              : user?.name?.charAt(0).toUpperCase() || <CircleX/>}
          </div>
          <div className="user-info">
            <h3>{user?.name || 'User'}</h3>
            <span className="user-role">
              {user?.role === 'landlord' ? 'Landlord' : user?.role === 'tenant' ? 'Tenant' : 'Sign in'}
            </span>
            <button
              type="button"
              onClick={() => {
                setSidebarOpen(false);
                setEditingProfile(true);
              }}
              className="block text-sm font-medium text-indigo-600 hover:underline cursor-pointer"
            >
              Edit profile
            </button>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="sidebar-nav">
          <div className="menu-section">
            <div className="section-title">
              {user?.role === 'landlord' ? 'Property Management' : 'Find Properties'}
            </div>
            {roleBasedMenuItems().map(renderMenuItem)}
          </div>

          {/* Bottom Items */}
          <div className="menu-section">
            <div className="menu-item logout-item" onClick={handleLogout}>
              <div className="menu-item-content">
                <span className="menu-icon"><LogOut size={20} /></span>
                <span className="menu-label">Logout</span>
              </div>
            </div>
          </div>
        </nav>
      </div>

      {/* Main Content Area */}
      <div className="main-content">
        {outlet || renderDefaultContent()}
      </div>

      {editingProfile && (
        <ProfileModal
          onClose={() => setEditingProfile(false)}
          onSaved={() => {
            setEditingProfile(false);
            setMessage({ type: 'success', title: 'Profile updated', text: 'Your changes have been saved.' });
          }}
        />
      )}

      {message && (
        <Modal title={message.title} onClose={() => setMessage(null)}>
          <div className="flex items-center gap-3 mb-6 text-gray-700">
            {message.type === 'success'
              ? <CircleCheck size={32} className="shrink-0 text-green-600" />
              : <CircleAlert size={32} className="shrink-0 text-red-600" />}
            <p className="min-w-0 break-words">{message.text}</p>
          </div>
          <button
            type="button"
            autoFocus
            onClick={() => setMessage(null)}
            className="w-full px-4 py-2.5 rounded-lg bg-indigo-600 text-white font-medium hover:bg-indigo-700 cursor-pointer"
          >
            OK
          </button>
        </Modal>
      )}
    </div>
  );
};
